import { Router } from 'express';
import { getDbPool } from '../db';

const router = Router();

// GET all users with org details and standard audit columns
router.get('/', async (req, res) => {
  try {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT 
        u.UserID as id,
        u.Username as username,
        u.EmployeeCode as employeeCode,
        u.FullName as fullName,
        u.Email as email,
        u.IsActive as isActive,
        u.LastLogin as lastLogin,
        u.CreatedDate as createdDate,
        u.UpdatedDate as updatedDate,
        u.RowPointer as rowPointer,
        u.PrimaryUnitID as primaryUnitId,
        o.UnitName as primaryUnitName,
        o.UnitType as primaryUnitType,
        u.PositionID as positionId,
        p.PositionName as positionName,
        p.JobLevel as jobLevel,
        u.ManagerID as managerId,
        m.FullName as managerName,
        u.RoleID as roleId,
        r.RoleName as roleName,
        r.RoleCode as roleCode
      FROM Users u
      LEFT JOIN OrgUnits o ON u.PrimaryUnitID = o.UnitID
      LEFT JOIN Positions p ON u.PositionID = p.PositionID
      LEFT JOIN Users m ON u.ManagerID = m.UserID
      LEFT JOIN Roles r ON u.RoleID = r.RoleID
      ORDER BY p.JobLevel DESC, u.UserID DESC
    `);
    res.json(result.recordset);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST create user
router.post('/', async (req, res) => {
  try {
    const { username, password, employeeCode, fullName, email, primaryUnitId, positionId, managerId, roleId, isActive } = req.body;

    const pool = await getDbPool();
    const result = await pool.request()
      .input('username', username)
      .input('password', password || 'admin')
      .input('employeeCode', employeeCode || null)
      .input('fullName', fullName)
      .input('email', email || null)
      .input('primaryUnitId', primaryUnitId || null)
      .input('positionId', positionId || null)
      .input('managerId', managerId || null)
      .input('roleId', roleId || 5)
      .input('isActive', isActive !== undefined ? (isActive ? 1 : 0) : 1)
      .query(`
        INSERT INTO Users (Username, PasswordHash, EmployeeCode, FullName, Email, PrimaryUnitID, PositionID, ManagerID, RoleID, IsActive)
        OUTPUT INSERTED.UserID, INSERTED.RowPointer
        VALUES (@username, @password, @employeeCode, @fullName, @email, @primaryUnitId, @positionId, @managerId, @roleId, @isActive)
      `);

    const newRecord = result.recordset[0];
    res.status(201).json({ id: newRecord.UserID, rowPointer: newRecord.RowPointer, message: 'User created successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update user
router.put('/:id', async (req, res) => {
  try {
    const userId = req.params.id;
    const { username, employeeCode, fullName, email, primaryUnitId, positionId, managerId, roleId, isActive } = req.body;

    const pool = await getDbPool();
    await pool.request()
      .input('userId', userId)
      .input('username', username)
      .input('employeeCode', employeeCode || null)
      .input('fullName', fullName)
      .input('email', email || null)
      .input('primaryUnitId', primaryUnitId || null)
      .input('positionId', positionId || null)
      .input('managerId', managerId || null)
      .input('roleId', roleId || 5)
      .input('isActive', isActive ? 1 : 0)
      .query(`
        UPDATE Users 
        SET Username = @username,
            EmployeeCode = @employeeCode,
            FullName = @fullName,
            Email = @email,
            PrimaryUnitID = @primaryUnitId,
            PositionID = @positionId,
            ManagerID = @managerId,
            RoleID = @roleId,
            IsActive = @isActive,
            UpdatedDate = GETDATE()
        WHERE UserID = @userId
      `);

    res.json({ message: 'User updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
