import { Router } from 'express';
import { getDbPool } from '../db';

const router = Router();

// GET all delegations
router.get('/', async (req, res) => {
  try {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT 
        d.DelegationID as id,
        d.FromUserID as fromUserId,
        fu.FullName as fromUserName,
        d.ToUserID as toUserId,
        tu.FullName as toUserName,
        d.StartDate as startDate,
        d.EndDate as endDate,
        d.Reason as reason,
        d.IsActive as isActive,
        d.CreatedDate as createdDate,
        d.CreatedBy as createdBy,
        d.UpdatedDate as updatedDate,
        d.UpdatedBy as updatedBy,
        d.RowPointer as rowPointer
      FROM Delegations d
      JOIN Users fu ON d.FromUserID = fu.UserID
      JOIN Users tu ON d.ToUserID = tu.UserID
      ORDER BY d.DelegationID DESC
    `);
    res.json(result.recordset);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST create delegation
router.post('/', async (req, res) => {
  try {
    const { fromUserId, toUserId, startDate, endDate, reason, createdBy } = req.body;
    const pool = await getDbPool();

    const result = await pool.request()
      .input('fromUserId', fromUserId)
      .input('toUserId', toUserId)
      .input('startDate', startDate)
      .input('endDate', endDate)
      .input('reason', reason || null)
      .input('createdBy', createdBy || 'system')
      .query(`
        INSERT INTO Delegations (FromUserID, ToUserID, StartDate, EndDate, Reason, CreatedBy, UpdatedBy)
        OUTPUT INSERTED.DelegationID, INSERTED.RowPointer
        VALUES (@fromUserId, @toUserId, @startDate, @endDate, @reason, @createdBy, @createdBy)
      `);

    const newRecord = result.recordset[0];
    res.status(201).json({ id: newRecord.DelegationID, rowPointer: newRecord.RowPointer, message: 'Delegation created successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE toggle delegation status
router.delete('/:id', async (req, res) => {
  try {
    const delegationId = req.params.id;
    const pool = await getDbPool();
    await pool.request()
      .input('delegationId', delegationId)
      .query('UPDATE Delegations SET IsActive = CASE WHEN IsActive = 1 THEN 0 ELSE 1 END, UpdatedDate = GETDATE() WHERE DelegationID = @delegationId');

    res.json({ message: 'Delegation status updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
