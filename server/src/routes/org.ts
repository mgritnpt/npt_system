import { Router } from 'express';
import { getDbPool } from '../db';

const router = Router();

// GET Master Data for All Org Units & Positions
router.get('/master-data', async (req, res) => {
  try {
    const pool = await getDbPool();
    const [unitsRes, positionsRes, managersRes] = await Promise.all([
      pool.request().query('SELECT UnitID as id, ParentUnitID as parentId, UnitCode as code, UnitName as name, UnitType as type, PlantName as plantName, IsActive as isActive FROM OrgUnits WHERE IsActive = 1 ORDER BY UnitID ASC'),
      pool.request().query('SELECT PositionID as id, ParentPositionID as parentId, PositionCode as code, PositionName as name, JobLevel as level, Category as category, IsActive as isActive FROM Positions WHERE IsActive = 1 ORDER BY JobLevel DESC'),
      pool.request().query(`
        SELECT um.AssignmentID as id, um.UserID as userId, u.FullName as userName, um.UnitID as unitId, o.UnitName as unitName, um.RoleInUnit as roleInUnit, um.IsPrimary as isPrimary
        FROM UnitManagers um
        JOIN Users u ON um.UserID = u.UserID
        JOIN OrgUnits o ON um.UnitID = o.UnitID
      `),
    ]);

    res.json({
      units: unitsRes.recordset,
      positions: positionsRes.recordset,
      unitManagers: managersRes.recordset,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET Recursive Parent-Child Org Tree
router.get('/tree', async (req, res) => {
  try {
    const pool = await getDbPool();
    const [unitsRes, managersRes] = await Promise.all([
      pool.request().query('SELECT UnitID as id, ParentUnitID as parentId, UnitCode as code, UnitName as name, UnitType as type, PlantName as plantName FROM OrgUnits WHERE IsActive = 1'),
      pool.request().query(`
        SELECT um.UnitID as unitId, um.UserID as userId, u.FullName as userName, u.EmployeeCode as employeeCode, p.PositionName as positionName, um.RoleInUnit as roleInUnit
        FROM UnitManagers um
        JOIN Users u ON um.UserID = u.UserID
        LEFT JOIN Positions p ON u.PositionID = p.PositionID
      `),
    ]);

    const allUnits = unitsRes.recordset.map((u: any) => {
      const heads = managersRes.recordset.filter((m: any) => m.unitId === u.id);
      return { ...u, heads, children: [] };
    });

    const unitMap = new Map();
    allUnits.forEach((u: any) => unitMap.set(u.id, u));

    const rootUnits: any[] = [];
    allUnits.forEach((u: any) => {
      if (u.parentId && unitMap.has(u.parentId)) {
        unitMap.get(u.parentId).children.push(u);
      } else {
        rootUnits.push(u);
      }
    });

    res.json(rootUnits);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST Create Org Unit
router.post('/units', async (req, res) => {
  try {
    const { parentId, code, name, type, plantName, createdBy } = req.body;
    const pool = await getDbPool();

    const result = await pool.request()
      .input('parentId', parentId || null)
      .input('code', code)
      .input('name', name)
      .input('type', type)
      .input('plantName', plantName || null)
      .input('createdBy', createdBy || 'system')
      .query(`
        INSERT INTO OrgUnits (ParentUnitID, UnitCode, UnitName, UnitType, PlantName, CreatedBy, UpdatedBy)
        OUTPUT INSERTED.UnitID
        VALUES (@parentId, @code, @name, @type, @plantName, @createdBy, @createdBy)
      `);

    res.status(201).json({ id: result.recordset[0].UnitID, message: 'Org Unit created successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT Update Org Unit
router.put('/units/:id', async (req, res) => {
  try {
    const unitId = req.params.id;
    const { parentId, code, name, type, plantName, updatedBy } = req.body;
    const pool = await getDbPool();

    await pool.request()
      .input('unitId', unitId)
      .input('parentId', parentId || null)
      .input('code', code)
      .input('name', name)
      .input('type', type)
      .input('plantName', plantName || null)
      .input('updatedBy', updatedBy || 'system')
      .query(`
        UPDATE OrgUnits 
        SET ParentUnitID = @parentId, UnitCode = @code, UnitName = @name, UnitType = @type, PlantName = @plantName, UpdatedBy = @updatedBy, UpdatedDate = GETDATE()
        WHERE UnitID = @unitId
      `);

    res.json({ message: 'Org Unit updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE Org Unit
router.delete('/units/:id', async (req, res) => {
  try {
    const unitId = req.params.id;
    const pool = await getDbPool();

    await pool.request()
      .input('unitId', unitId)
      .query('UPDATE OrgUnits SET IsActive = 0, UpdatedDate = GETDATE() WHERE UnitID = @unitId');

    res.json({ message: 'Org Unit deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST Create or Insert Position
router.post('/positions', async (req, res) => {
  try {
    const { parentId, code, name, level, category, insertMode, targetPositionId, createdBy } = req.body;
    const pool = await getDbPool();

    let newLevel = level || 1;

    if (targetPositionId && insertMode) {
      const targetRes = await pool.request()
        .input('targetPositionId', targetPositionId)
        .query('SELECT JobLevel FROM Positions WHERE PositionID = @targetPositionId');

      if (targetRes.recordset.length > 0) {
        const targetLevel = targetRes.recordset[0].JobLevel;

        if (insertMode === 'ABOVE') {
          await pool.request()
            .input('targetLevel', targetLevel)
            .query('UPDATE Positions SET JobLevel = JobLevel + 1 WHERE JobLevel >= @targetLevel');
          newLevel = targetLevel;
        } else if (insertMode === 'BELOW') {
          newLevel = Math.max(1, targetLevel - 1);
          await pool.request()
            .input('newLevel', newLevel)
            .query('UPDATE Positions SET JobLevel = JobLevel + 1 WHERE JobLevel >= @newLevel');
        }
      }
    }

    const result = await pool.request()
      .input('parentId', parentId || null)
      .input('code', code)
      .input('name', name)
      .input('level', newLevel)
      .input('category', category || 'Management')
      .input('createdBy', createdBy || 'system')
      .query(`
        INSERT INTO Positions (ParentPositionID, PositionCode, PositionName, JobLevel, Category, CreatedBy, UpdatedBy)
        OUTPUT INSERTED.PositionID
        VALUES (@parentId, @code, @name, @level, @category, @createdBy, @createdBy)
      `);

    res.status(201).json({ id: result.recordset[0].PositionID, level: newLevel, message: 'Position inserted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT Reorder Position Rank
router.put('/positions/:id/reorder', async (req, res) => {
  try {
    const positionId = req.params.id;
    const { direction } = req.body;
    const pool = await getDbPool();

    const currentRes = await pool.request()
      .input('positionId', positionId)
      .query('SELECT PositionID, JobLevel FROM Positions WHERE PositionID = @positionId');

    if (currentRes.recordset.length === 0) return res.status(404).json({ error: 'Position not found' });
    const currentLevel = currentRes.recordset[0].JobLevel;

    if (direction === 'UP') {
      const aboveRes = await pool.request()
        .input('currentLevel', currentLevel)
        .query('SELECT TOP 1 PositionID, JobLevel FROM Positions WHERE JobLevel > @currentLevel ORDER BY JobLevel ASC');

      if (aboveRes.recordset.length > 0) {
        const abovePos = aboveRes.recordset[0];
        await pool.request().input('p1', positionId).input('l1', abovePos.JobLevel).query('UPDATE Positions SET JobLevel = @l1 WHERE PositionID = @p1');
        await pool.request().input('p2', abovePos.PositionID).input('l2', currentLevel).query('UPDATE Positions SET JobLevel = @l2 WHERE PositionID = @p2');
      }
    } else if (direction === 'DOWN') {
      const belowRes = await pool.request()
        .input('currentLevel', currentLevel)
        .query('SELECT TOP 1 PositionID, JobLevel FROM Positions WHERE JobLevel < @currentLevel ORDER BY JobLevel DESC');

      if (belowRes.recordset.length > 0) {
        const belowPos = belowRes.recordset[0];
        await pool.request().input('p1', positionId).input('l1', belowPos.JobLevel).query('UPDATE Positions SET JobLevel = @l1 WHERE PositionID = @p1');
        await pool.request().input('p2', belowPos.PositionID).input('l2', currentLevel).query('UPDATE Positions SET JobLevel = @l2 WHERE PositionID = @p2');
      }
    }

    res.json({ message: 'Position rank updated' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE Position
router.delete('/positions/:id', async (req, res) => {
  try {
    const positionId = req.params.id;
    const pool = await getDbPool();

    await pool.request()
      .input('positionId', positionId)
      .query('UPDATE Positions SET IsActive = 0, UpdatedDate = GETDATE() WHERE PositionID = @positionId');

    res.json({ message: 'Position deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET Multi-Unit Managers
router.get('/multi-managers', async (req, res) => {
  try {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT u.UserID as userId, u.FullName as fullName, u.EmployeeCode as employeeCode, p.PositionName as positionName,
             o.UnitID as unitId, o.UnitCode as unitCode, o.UnitName as unitName, o.UnitType as unitType,
             um.RoleInUnit as roleInUnit, um.IsPrimary as isPrimary
      FROM UnitManagers um
      JOIN Users u ON um.UserID = u.UserID
      JOIN OrgUnits o ON um.UnitID = o.UnitID
      LEFT JOIN Positions p ON u.PositionID = p.PositionID
      WHERE um.UserID IN (
        SELECT UserID FROM UnitManagers GROUP BY UserID HAVING COUNT(UnitID) > 1
      )
      ORDER BY u.UserID, um.IsPrimary DESC
    `);

    res.json(result.recordset);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST Assign Unit Manager
router.post('/unit-managers', async (req, res) => {
  try {
    const { userId, unitId, roleInUnit, isPrimary, createdBy } = req.body;
    const pool = await getDbPool();

    const result = await pool.request()
      .input('userId', userId)
      .input('unitId', unitId)
      .input('roleInUnit', roleInUnit || 'HEAD')
      .input('isPrimary', isPrimary ? 1 : 0)
      .input('createdBy', createdBy || 'system')
      .query(`
        INSERT INTO UnitManagers (UserID, UnitID, RoleInUnit, IsPrimary, CreatedBy, UpdatedBy)
        OUTPUT INSERTED.AssignmentID
        VALUES (@userId, @unitId, @roleInUnit, @isPrimary, @createdBy, @createdBy)
      `);

    res.status(201).json({ id: result.recordset[0].AssignmentID, message: 'Unit Manager assigned successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET Robust Dynamic Approval Chain Algorithm (Checks Direct Manager, Unit Managers & Parent Org Hierarchy!)
router.get('/approval-chain/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const pool = await getDbPool();

    // 1. Fetch Requester User Info
    const userRes = await pool.request()
      .input('userId', userId)
      .query(`
        SELECT u.UserID as id, u.FullName as fullName, u.EmployeeCode as employeeCode,
               u.PrimaryUnitID as primaryUnitId, o.UnitName as unitName, o.ParentUnitID as parentUnitId,
               u.ManagerID as directManagerId,
               p.PositionID as positionId, p.PositionName as positionName, ISNULL(p.JobLevel, 1) as jobLevel
        FROM Users u
        LEFT JOIN OrgUnits o ON u.PrimaryUnitID = o.UnitID
        LEFT JOIN Positions p ON u.PositionID = p.PositionID
        WHERE u.UserID = @userId
      `);

    if (userRes.recordset.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const requester = userRes.recordset[0];
    const approvalChain: any[] = [];
    const visitedUserIds = new Set<number>([requester.id]);

    // Helper: Add approver if not already added
    const addApprover = (u: any, sourceUnitName: string, sourceType: string) => {
      if (u && u.id && !visitedUserIds.has(u.id)) {
        visitedUserIds.add(u.id);
        approvalChain.push({
          id: u.id,
          fullName: u.fullName,
          employeeCode: u.employeeCode || '-',
          positionName: u.positionName || 'Manager',
          jobLevel: u.jobLevel || 1,
          roleInUnit: sourceType,
          unitName: sourceUnitName,
          unitType: u.unitType || 'ORGANIZATION'
        });
      }
    };

    // 2. Trace Direct Manager Chain (if Direct Manager specified on User)
    let currentMgrId = requester.directManagerId;
    while (currentMgrId) {
      const mgrRes = await pool.request()
        .input('mgrId', currentMgrId)
        .query(`
          SELECT u.UserID as id, u.FullName as fullName, u.EmployeeCode as employeeCode,
                 u.ManagerID as nextManagerId, u.PrimaryUnitID as primaryUnitId, o.UnitName as unitName,
                 p.PositionName as positionName, ISNULL(p.JobLevel, 1) as jobLevel
          FROM Users u
          LEFT JOIN OrgUnits o ON u.PrimaryUnitID = o.UnitID
          LEFT JOIN Positions p ON u.PositionID = p.PositionID
          WHERE u.UserID = @mgrId
        `);

      if (mgrRes.recordset.length === 0) break;
      const mgr = mgrRes.recordset[0];
      addApprover(mgr, mgr.unitName || requester.unitName, 'DIRECT_MANAGER');
      currentMgrId = mgr.nextManagerId;
    }

    // 3. Trace Parent-Child Org Hierarchy Upward (Current Unit -> Parent Unit -> ... -> Company)
    let currentUnitId = requester.primaryUnitId;
    while (currentUnitId) {
      const unitRes = await pool.request()
        .input('unitId', currentUnitId)
        .query('SELECT UnitID as id, ParentUnitID as parentId, UnitName as name, UnitType as type FROM OrgUnits WHERE UnitID = @unitId');

      if (unitRes.recordset.length === 0) break;
      const currentUnit = unitRes.recordset[0];

      // A) Find explicit Unit Managers assigned in UnitManagers table
      const unitMgrsRes = await pool.request()
        .input('unitId', currentUnitId)
        .query(`
          SELECT um.UserID as id, u.FullName as fullName, u.EmployeeCode as employeeCode,
                 p.PositionName as positionName, ISNULL(p.JobLevel, 1) as jobLevel, um.RoleInUnit as roleInUnit
          FROM UnitManagers um
          JOIN Users u ON um.UserID = u.UserID
          LEFT JOIN Positions p ON u.PositionID = p.PositionID
          WHERE um.UnitID = @unitId
          ORDER BY ISNULL(p.JobLevel, 1) DESC
        `);

      for (let um of unitMgrsRes.recordset) {
        addApprover(um, currentUnit.name, um.roleInUnit || 'UNIT_HEAD');
      }

      // B) Find users directly assigned to this unit with higher JobLevel than requester
      const higherUsersRes = await pool.request()
        .input('unitId', currentUnitId)
        .input('requesterLevel', requester.jobLevel)
        .query(`
          SELECT u.UserID as id, u.FullName as fullName, u.EmployeeCode as employeeCode,
                 p.PositionName as positionName, ISNULL(p.JobLevel, 1) as jobLevel
          FROM Users u
          LEFT JOIN Positions p ON u.PositionID = p.PositionID
          WHERE u.PrimaryUnitID = @unitId AND ISNULL(p.JobLevel, 1) > @requesterLevel
          ORDER BY ISNULL(p.JobLevel, 1) ASC
        `);

      for (let hu of higherUsersRes.recordset) {
        addApprover(hu, currentUnit.name, 'HIGHER_POSITION');
      }

      currentUnitId = currentUnit.parentId;
    }

    // Sort Approval Chain strictly by Job Level ASC (Lowest Superior Level -> Highest Executive Level)
    approvalChain.sort((a, b) => a.jobLevel - b.jobLevel);

    res.json({
      requester,
      approvalChain,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
