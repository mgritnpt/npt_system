import { getDbPool } from '../config/database.js';
import sql from 'mssql';

export interface RequestTargetInput {
  targetType: 'USER' | 'GROUP';
  targetName: string;
  targetDN?: string;
}

export interface CreateFolderRequestInput {
  requesterId: number;
  targets: RequestTargetInput[];
  folderPath: string;
  permissionLevel: 'READ' | 'MODIFY' | 'FULL_CONTROL';
  reason?: string;
  overrideApproverId?: number;
}

export class RequestService {
  public async createFolderRequest(input: CreateFolderRequestInput): Promise<{ requestId: number; requestNo: string }> {
    const pool = await getDbPool();
    const transaction = new sql.Transaction(pool);

    await transaction.begin();

    try {
      // 1. Generate RequestNo via MSSQL Stored Procedure sp_GetNextRunningNumber
      const spRes = await transaction.request()
        .input('TableName', sql.VarChar, 'Requests')
        .input('ColumnName', sql.VarChar, 'RequestNo')
        .input('RequestedBy', sql.NVarChar, 'SystemUser')
        .output('FormattedNo', sql.VarChar)
        .execute('dbo.sp_GetNextRunningNumber');

      let requestNo = spRes.output.FormattedNo || spRes.recordset[0]?.NextRunningNumber;
      if (!requestNo) {
        const countRes = await transaction.request().query<{ count: number }>('SELECT COUNT(*) as count FROM dbo.Requests');
        const count = (countRes.recordset[0]?.count || 0) + 1;
        const datePrefix = new Date().toISOString().slice(0, 7).replace('-', '');
        requestNo = `REQ-${datePrefix}-${String(count).padStart(4, '0')}`;
      }

      // 2. Ensure Modules seed exists
      let moduleRes = await transaction.request()
        .input('code', sql.VarChar, 'FOLDER_SHARE')
        .query<{ ModuleID: number }>(`SELECT ModuleID FROM dbo.Modules WHERE ModuleCode = @code`);
      
      let moduleId = moduleRes.recordset[0]?.ModuleID;
      if (!moduleId) {
        const newModRes = await transaction.request()
          .input('code', sql.VarChar, 'FOLDER_SHARE')
          .input('name', sql.NVarChar, 'Folder / File Share Request')
          .query<{ ModuleID: number }>(`
            INSERT INTO dbo.Modules (ModuleCode, ModuleName, CreatedBy, UpdatedBy)
            OUTPUT INSERTED.ModuleID
            VALUES (@code, @name, 'SYSTEM', 'SYSTEM')
          `);
        moduleId = newModRes.recordset[0].ModuleID;
      }

      // 3. Ensure Requester exists in Users table
      let requesterId = input.requesterId;
      const userCheck = await transaction.request()
        .input('uid', sql.Int, requesterId)
        .query(`SELECT UserID FROM dbo.Users WHERE UserID = @uid`);
      
      if (userCheck.recordset.length === 0) {
        const newUserRes = await transaction.request()
          .input('username', sql.NVarChar, 'admin')
          .input('email', sql.NVarChar, 'admin@nipponpaint.co.th')
          .input('displayName', sql.NVarChar, 'System Administrator')
          .query<{ UserID: number }>(`
            INSERT INTO dbo.Users (Username, Email, DisplayName, CreatedBy, UpdatedBy)
            OUTPUT INSERTED.UserID
            VALUES (@username, @email, @displayName, 'SYSTEM', 'SYSTEM')
          `);
        requesterId = newUserRes.recordset[0].UserID;
      }

      // 4. Insert Master Request
      const insertReqRes = await transaction.request()
        .input('requestNo', sql.VarChar, requestNo)
        .input('moduleId', sql.Int, moduleId)
        .input('requesterId', sql.Int, requesterId)
        .input('status', sql.VarChar, 'PENDING')
        .input('reason', sql.NVarChar, input.reason || '')
        .query<{ RequestID: number }>(`
          INSERT INTO dbo.Requests (RequestNo, ModuleID, RequesterID, Status, CurrentStepOrder, Reason, CreatedBy, UpdatedBy)
          OUTPUT INSERTED.RequestID
          VALUES (@requestNo, @moduleId, @requesterId, @status, 1, @reason, 'SYSTEM', 'SYSTEM')
        `);

      const requestId = insertReqRes.recordset[0].RequestID;

      // 5. Insert FolderShareRequests Detail
      const insertFolderReqRes = await transaction.request()
        .input('requestId', sql.Int, requestId)
        .input('folderPath', sql.NVarChar, input.folderPath)
        .input('permissionLevel', sql.VarChar, input.permissionLevel)
        .query<{ FolderReqID: number }>(`
          INSERT INTO dbo.FolderShareRequests (RequestID, FolderPath, PermissionLevel, CreatedBy, UpdatedBy)
          OUTPUT INSERTED.FolderReqID
          VALUES (@requestId, @folderPath, @permissionLevel, 'SYSTEM', 'SYSTEM')
        `);

      const folderReqId = insertFolderReqRes.recordset[0].FolderReqID;

      // 6. Insert Multi Targets into FolderRequestTargets
      for (const target of input.targets) {
        await transaction.request()
          .input('folderReqId', sql.Int, folderReqId)
          .input('targetType', sql.VarChar, target.targetType)
          .input('targetName', sql.NVarChar, target.targetName)
          .input('targetDN', sql.NVarChar, target.targetDN || '')
          .query(`
            INSERT INTO dbo.FolderRequestTargets (FolderReqID, TargetType, TargetName, TargetDN, CreatedBy, UpdatedBy)
            VALUES (@folderReqId, @targetType, @targetName, @targetDN, 'SYSTEM', 'SYSTEM')
          `);
      }

      // 7. Auto-detect Requester's Line Manager from Department Group or use Override Approver
      let lineManagerId = input.overrideApproverId;

      if (!lineManagerId) {
        const mgrRes = await transaction.request()
          .input('uid', sql.Int, requesterId)
          .query(`
            SELECT TOP 1 g.ManagerID
            FROM dbo.UserGroups ug
            JOIN dbo.Groups g ON ug.GroupID = g.GroupID
            WHERE ug.UserID = @uid AND g.ManagerID IS NOT NULL
          `);

        if (mgrRes.recordset.length > 0 && mgrRes.recordset[0].ManagerID) {
          lineManagerId = mgrRes.recordset[0].ManagerID;
        } else {
          lineManagerId = requesterId; // Fallback to requester
        }
      }

      // Create Initial Approval Step in RequestApprovals
      await transaction.request()
        .input('requestId', sql.Int, requestId)
        .input('stepOrder', sql.Int, 1)
        .input('approverId', sql.Int, lineManagerId)
        .query(`
          INSERT INTO dbo.RequestApprovals (RequestID, StepOrder, ApproverID, Status, CreatedBy, UpdatedBy)
          VALUES (@requestId, @stepOrder, @approverId, 'PENDING', 'SYSTEM', 'SYSTEM')
        `);

      await transaction.commit();
      return { requestId, requestNo };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  public async getRequestById(requestId: number) {
    const pool = await getDbPool();
    const result = await pool.request()
      .input('id', sql.Int, requestId)
      .query(`
        SELECT r.RequestID, r.RequestNo, r.Status, r.Reason, r.CreatedDate,
               m.ModuleName, u.DisplayName as RequesterName, u.Email as RequesterEmail,
               f.FolderReqID, f.FolderPath, f.PermissionLevel
        FROM dbo.Requests r
        JOIN dbo.Modules m ON r.ModuleID = m.ModuleID
        JOIN dbo.Users u ON r.RequesterID = u.UserID
        LEFT JOIN dbo.FolderShareRequests f ON r.RequestID = f.RequestID
        WHERE r.RequestID = @id
      `);

    const requestDetail = result.recordset[0];
    if (requestDetail && requestDetail.FolderReqID) {
      const targetsRes = await pool.request()
        .input('folderReqId', sql.Int, requestDetail.FolderReqID)
        .query(`
          SELECT TargetType, TargetName, TargetDN FROM dbo.FolderRequestTargets WHERE FolderReqID = @folderReqId
        `);
      requestDetail.targets = targetsRes.recordset;
    }

    return requestDetail || null;
  }

  public async listRequests() {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT r.RequestID, r.RequestNo, r.Status, r.CreatedDate,
             u.DisplayName as RequesterName, m.ModuleName,
             f.FolderPath, f.PermissionLevel
      FROM dbo.Requests r
      JOIN dbo.Users u ON r.RequesterID = u.UserID
      JOIN dbo.Modules m ON r.ModuleID = m.ModuleID
      LEFT JOIN dbo.FolderShareRequests f ON r.RequestID = f.RequestID
      ORDER BY r.CreatedDate DESC
    `);

    return result.recordset;
  }

  public async approveRequest(requestId: number, approverId: number, comment?: string) {
    const pool = await getDbPool();
    await pool.request()
      .input('requestId', sql.Int, requestId)
      .input('approverId', sql.Int, approverId)
      .input('comment', sql.NVarChar, comment || 'Approved')
      .query(`
        UPDATE dbo.RequestApprovals
        SET Status = 'APPROVED', Comment = @comment, ActionDate = GETDATE(), UpdatedDate = GETDATE()
        WHERE RequestID = @requestId AND Status = 'PENDING'
      `);

    await pool.request()
      .input('requestId', sql.Int, requestId)
      .query(`
        UPDATE dbo.Requests
        SET Status = 'APPROVED', UpdatedDate = GETDATE()
        WHERE RequestID = @requestId
      `);

    return { success: true };
  }
}
