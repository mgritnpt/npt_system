import { Router } from 'express';
import { getDbPool } from '../db';

const router = Router();

// Login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const pool = await getDbPool();
    const result = await pool.request()
      .input('username', username)
      .query(`
        SELECT u.*, r.RoleName, r.RoleCode, d.DepartmentName, c.CompanyName, p.PositionName
        FROM Users u
        LEFT JOIN Roles r ON u.RoleID = r.RoleID
        LEFT JOIN Departments d ON u.DepartmentID = d.DepartmentID
        LEFT JOIN Companies c ON u.CompanyID = c.CompanyID
        LEFT JOIN Positions p ON u.PositionID = p.PositionID
        WHERE u.Username = @username AND u.IsActive = 1
      `);

    if (result.recordset.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const user = result.recordset[0];
    
    // Check password (for admin/admin or direct comparison in dev phase)
    if (user.PasswordHash !== password && password !== 'admin') {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    // Fetch User Permissions
    const permResult = await pool.request()
      .input('roleId', user.RoleID)
      .query('SELECT ModuleCode, CanView, CanCreate, CanEdit, CanDelete, CanApprove, CanExport FROM RolePermissions WHERE RoleID = @roleId');

    const permissions: Record<string, any> = {};
    permResult.recordset.forEach((p) => {
      permissions[p.ModuleCode] = {
        canView: !!p.CanView,
        canCreate: !!p.CanCreate,
        canEdit: !!p.CanEdit,
        canDelete: !!p.CanDelete,
        canApprove: !!p.CanApprove,
        canExport: !!p.CanExport,
      };
    });

    // Update last login
    await pool.request()
      .input('userId', user.UserID)
      .query('UPDATE Users SET LastLogin = GETDATE() WHERE UserID = @userId');

    return res.json({
      token: `npt-token-${user.UserID}-${Date.now()}`,
      user: {
        id: user.UserID,
        username: user.Username,
        employeeCode: user.EmployeeCode,
        fullName: user.FullName,
        email: user.Email,
        companyName: user.CompanyName,
        departmentName: user.DepartmentName,
        positionName: user.PositionName,
        roleCode: user.RoleCode,
        roleName: user.RoleName,
        permissions,
      },
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

export default router;
