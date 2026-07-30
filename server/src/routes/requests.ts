import { Router } from 'express';
import { getDbPool, mssql } from '../db';

const router = Router();

// ============================================================================
// REQUEST SUBMISSION & MANAGEMENT ENDPOINTS
// ============================================================================

// POST Submit New Request (Calls sp_GenerateRunningNo, saves values, snapshots approval chain)
router.post('/', async (req, res) => {
  try {
    const { categoryId, requesterId, subject, fieldValues, createdBy } = req.body;
    const pool = await getDbPool();

    // 1. Fetch Requester details & Primary Unit
    const userRes = await pool.request()
      .input('requesterId', requesterId)
      .query(`
        SELECT u.UserID as id, u.FullName as fullName, u.PrimaryUnitID as unitId,
               p.PositionName as positionName, p.JobLevel as jobLevel
        FROM Users u
        LEFT JOIN Positions p ON u.PositionID = p.PositionID
        WHERE u.UserID = @requesterId
      `);

    if (userRes.recordset.length === 0) {
      return res.status(404).json({ error: 'Requester user not found' });
    }

    const requester = userRes.recordset[0];
    const unitId = requester.unitId || 1;

    // 2. Generate Running Number using sp_GenerateRunningNo
    const reqExec = pool.request();
    reqExec.input('ModuleCode', 'REQUEST');
    reqExec.output('GeneratedNo', mssql.NVarChar(50));
    const runRes = await reqExec.execute('sp_GenerateRunningNo');
    const requestNo = runRes.output.GeneratedNo || runRes.recordset[0]?.GeneratedRunningNo || `REQ-${Date.now()}`;

    // 3. Insert RequestHeader Record
    const headerRes = await pool.request()
      .input('requestNo', requestNo)
      .input('categoryId', categoryId)
      .input('requesterId', requesterId)
      .input('unitId', unitId)
      .input('subject', subject)
      .input('createdBy', createdBy || requester.fullName || 'system')
      .query(`
        INSERT INTO RequestHeaders (RequestNo, CategoryID, RequesterID, UnitID, Subject, Status, CurrentStepNo, CreatedBy, UpdatedBy)
        OUTPUT INSERTED.RequestID
        VALUES (@requestNo, @categoryId, @requesterId, @unitId, @subject, 'PENDING_APPROVAL', 1, @createdBy, @createdBy)
      `);

    const requestId = headerRes.recordset[0].RequestID;

    // 4. Save RequestValues for Each Custom Field
    if (fieldValues && typeof fieldValues === 'object') {
      for (const fieldIdStr of Object.keys(fieldValues)) {
        const fieldId = parseInt(fieldIdStr);
        let fieldValue = fieldValues[fieldIdStr];
        if (typeof fieldValue === 'object') fieldValue = JSON.stringify(fieldValue);

        await pool.request()
          .input('requestId', requestId)
          .input('fieldId', fieldId)
          .input('fieldValue', fieldValue != null ? String(fieldValue) : '')
          .input('createdBy', createdBy || 'system')
          .query(`
            INSERT INTO RequestValues (RequestID, FieldID, FieldValue, CreatedBy, UpdatedBy)
            VALUES (@requestId, @fieldId, @fieldValue, @createdBy, @createdBy)
          `);
      }
    }

    // 5. Trace Org Hierarchy & Snapshot Approval Chain into RequestApprovalSnapshots
    const visitedUserIds = new Set<number>([requester.id]);
    const approvalChain: any[] = [];

    // Check Direct Manager or Parent Org Hierarchy
    let currentUnitId = unitId;
    while (currentUnitId) {
      const unitRes = await pool.request()
        .input('unitId', currentUnitId)
        .query('SELECT UnitID as id, ParentUnitID as parentId, UnitName as name FROM OrgUnits WHERE UnitID = @unitId');

      if (unitRes.recordset.length === 0) break;
      const currentUnit = unitRes.recordset[0];

      // Higher position users in unit
      const higherUsersRes = await pool.request()
        .input('unitId', currentUnitId)
        .input('requesterLevel', requester.jobLevel || 1)
        .query(`
          SELECT u.UserID as id, u.FullName as fullName, p.PositionName as positionName, ISNULL(p.JobLevel, 1) as jobLevel
          FROM Users u
          LEFT JOIN Positions p ON u.PositionID = p.PositionID
          WHERE u.PrimaryUnitID = @unitId AND ISNULL(p.JobLevel, 1) > @requesterLevel
          ORDER BY ISNULL(p.JobLevel, 1) ASC
        `);

      for (let hu of higherUsersRes.recordset) {
        if (!visitedUserIds.has(hu.id)) {
          visitedUserIds.add(hu.id);
          approvalChain.push({
            approverId: hu.id,
            positionName: hu.positionName,
            unitName: currentUnit.name,
            jobLevel: hu.jobLevel
          });
        }
      }

      currentUnitId = currentUnit.parentId;
    }

    approvalChain.sort((a, b) => a.jobLevel - b.jobLevel);

    // Save Snapshots into DB
    let stepNo = 1;
    for (let app of approvalChain) {
      await pool.request()
        .input('requestId', requestId)
        .input('stepNo', stepNo++)
        .input('approverId', app.approverId)
        .input('positionName', app.positionName)
        .input('unitName', app.unitName)
        .input('createdBy', createdBy || 'system')
        .query(`
          INSERT INTO RequestApprovalSnapshots (RequestID, StepNo, ApproverID, ApproverPositionName, ApproverUnitName, ApprovalStatus, CreatedBy, UpdatedBy)
          VALUES (@requestId, @stepNo, @approverId, @positionName, @unitName, 'PENDING', @createdBy, @createdBy)
        `);
    }

    res.status(201).json({
      requestId,
      requestNo,
      message: `Request ${requestNo} submitted successfully!`,
      approvalStepsCount: approvalChain.length
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET My Submitted Requests
router.get('/my/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const pool = await getDbPool();

    const result = await pool.request()
      .input('userId', userId)
      .query(`
        SELECT r.RequestID as id, r.RequestNo as requestNo, r.Subject as subject, r.Status as status,
               c.CategoryName as categoryName, c.IconName as iconName, r.CreatedDate as createdDate
        FROM RequestHeaders r
        JOIN FormCategories c ON r.CategoryID = c.CategoryID
        WHERE r.RequesterID = @userId
        ORDER BY r.RequestID DESC
      `);

    res.json(result.recordset);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET Request Details by ID (Header + Dynamic Field Values + Approval Snapshot)
router.get('/:id', async (req, res) => {
  try {
    const requestId = req.params.id;
    const pool = await getDbPool();

    // 1. Fetch Header
    const headerRes = await pool.request()
      .input('requestId', requestId)
      .query(`
        SELECT r.RequestID as id, r.RequestNo as requestNo, r.Subject as subject, r.Status as status, r.CreatedDate as createdDate,
               c.CategoryName as categoryName, u.FullName as requesterName, o.UnitName as unitName
        FROM RequestHeaders r
        JOIN FormCategories c ON r.CategoryID = c.CategoryID
        JOIN Users u ON r.RequesterID = u.UserID
        JOIN OrgUnits o ON r.UnitID = o.UnitID
        WHERE r.RequestID = @requestId
      `);

    if (headerRes.recordset.length === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const header = headerRes.recordset[0];

    // 2. Fetch Values
    const valuesRes = await pool.request()
      .input('requestId', requestId)
      .query(`
        SELECT f.FieldLabel as label, f.FieldType as type, rv.FieldValue as value
        FROM RequestValues rv
        JOIN FormFields f ON rv.FieldID = f.FieldID
        WHERE rv.RequestID = @requestId
        ORDER BY f.SortOrder ASC
      `);

    // 3. Fetch Snapshots
    const snapshotsRes = await pool.request()
      .input('requestId', requestId)
      .query(`
        SELECT s.StepNo as stepNo, u.FullName as approverName, s.ApproverPositionName as positionName,
               s.ApproverUnitName as unitName, s.ApprovalStatus as status, s.Comment as comment, s.ActionDate as actionDate
        FROM RequestApprovalSnapshots s
        JOIN Users u ON s.ApproverID = u.UserID
        WHERE s.RequestID = @requestId
        ORDER BY s.StepNo ASC
      `);

    res.json({
      header,
      values: valuesRes.recordset,
      approvalSnapshots: snapshotsRes.recordset
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
