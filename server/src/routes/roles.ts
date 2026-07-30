import { Router } from 'express';
import { getDbPool } from '../db';

const router = Router();

// GET all roles with permissions matrix
router.get('/', async (req, res) => {
  try {
    const pool = await getDbPool();
    const rolesRes = await pool.request().query('SELECT RoleID as id, RoleCode as code, RoleName as name, Description as description, IsSystem as isSystem, IsActive as isActive FROM Roles');
    
    const roles = rolesRes.recordset;

    for (let role of roles) {
      const permsRes = await pool.request()
        .input('roleId', role.id)
        .query('SELECT ModuleCode, CanView, CanCreate, CanEdit, CanDelete, CanApprove, CanExport FROM RolePermissions WHERE RoleID = @roleId');

      role.permissions = {};
      permsRes.recordset.forEach((p) => {
        role.permissions[p.ModuleCode] = {
          canView: !!p.CanView,
          canCreate: !!p.CanCreate,
          canEdit: !!p.CanEdit,
          canDelete: !!p.CanDelete,
          canApprove: !!p.CanApprove,
          canExport: !!p.CanExport,
        };
      });
    }

    res.json(roles);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST create new Role
router.post('/', async (req, res) => {
  try {
    const { code, name, description, permissions } = req.body;
    const pool = await getDbPool();

    const roleRes = await pool.request()
      .input('code', code)
      .input('name', name)
      .input('description', description || '')
      .query(`
        INSERT INTO Roles (RoleCode, RoleName, Description)
        OUTPUT INSERTED.RoleID
        VALUES (@code, @name, @description)
      `);

    const roleId = roleRes.recordset[0].RoleID;

    if (permissions) {
      for (const [moduleCode, perm] of Object.entries<any>(permissions)) {
        await pool.request()
          .input('roleId', roleId)
          .input('moduleCode', moduleCode)
          .input('canView', perm.canView ? 1 : 0)
          .input('canCreate', perm.canCreate ? 1 : 0)
          .input('canEdit', perm.canEdit ? 1 : 0)
          .input('canDelete', perm.canDelete ? 1 : 0)
          .input('canApprove', perm.canApprove ? 1 : 0)
          .input('canExport', perm.canExport ? 1 : 0)
          .query(`
            INSERT INTO RolePermissions (RoleID, ModuleCode, CanView, CanCreate, CanEdit, CanDelete, CanApprove, CanExport)
            VALUES (@roleId, @moduleCode, @canView, @canCreate, @canEdit, @canDelete, @canApprove, @canExport)
          `);
      }
    }

    res.status(201).json({ id: roleId, message: 'Role created successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update role permissions matrix
router.put('/:id/permissions', async (req, res) => {
  try {
    const roleId = req.params.id;
    const { permissions } = req.body;
    const pool = await getDbPool();

    // Delete existing permissions
    await pool.request()
      .input('roleId', roleId)
      .query('DELETE FROM RolePermissions WHERE RoleID = @roleId');

    // Insert updated permissions
    for (const [moduleCode, perm] of Object.entries<any>(permissions)) {
      await pool.request()
        .input('roleId', roleId)
        .input('moduleCode', moduleCode)
        .input('canView', perm.canView ? 1 : 0)
        .input('canCreate', perm.canCreate ? 1 : 0)
        .input('canEdit', perm.canEdit ? 1 : 0)
        .input('canDelete', perm.canDelete ? 1 : 0)
        .input('canApprove', perm.canApprove ? 1 : 0)
        .input('canExport', perm.canExport ? 1 : 0)
        .query(`
          INSERT INTO RolePermissions (RoleID, ModuleCode, CanView, CanCreate, CanEdit, CanDelete, CanApprove, CanExport)
          VALUES (@roleId, @moduleCode, @canView, @canCreate, @canEdit, @canDelete, @canApprove, @canExport)
        `);
    }

    res.json({ message: 'Permissions updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
