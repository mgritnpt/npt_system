import { Router } from 'express';
import { loginController } from '../controllers/auth.controller.js';
import { 
  createRequestController, 
  listRequestsController, 
  getRequestDetailController, 
  approveRequestController, 
  searchTargetController,
  getGroupMembersController
} from '../controllers/request.controller.js';
import { 
  generateScriptController, 
  downloadScriptController, 
  runScriptController 
} from '../controllers/automation.controller.js';
import { 
  getSettingsController, 
  updateSettingController,
  getUdfOptionsController,
  updateUdfOptionController,
  getCustomFieldDefinitionsController,
  createCustomFieldDefinitionController,
  getNumberingRulesController,
  updateNumberingRuleController
} from '../controllers/settings.controller.js';
import {
  getPermissionMatrixController,
  updateGroupPermissionController
} from '../controllers/permission.controller.js';
import {
  getUsersMasterController,
  editUserProfileController,
  syncADUsersController
} from '../controllers/user.controller.js';
import {
  getGroupsController,
  saveGroupController,
  getGroupMembersController as getGroupMembersAdminController,
  addGroupMemberController
} from '../controllers/group.controller.js';
import { authenticateToken } from '../middlewares/auth.middleware.js';
import { requirePermission } from '../middlewares/rbac.middleware.js';

const router = Router();

// Public Routes
router.post('/auth/login', loginController);

// Settings & User Master Setup Routes
router.get('/settings', getSettingsController as any);
router.post('/settings', updateSettingController as any);
router.get('/admin/numberings', getNumberingRulesController as any);
router.post('/admin/numberings', updateNumberingRuleController as any);
router.get('/settings/udfs', getUdfOptionsController as any);

// User Master & AD Sync Routes
router.get('/admin/users', getUsersMasterController as any);
router.post('/admin/users/:id/edit', editUserProfileController as any);
router.post('/admin/users/sync', syncADUsersController as any);

// Group & Org Structure Routes (GLPI Department & Roles)
router.get('/admin/groups', getGroupsController as any);
router.post('/admin/groups', saveGroupController as any);
router.get('/admin/groups/:id/members', getGroupMembersAdminController as any);
router.post('/admin/groups/:id/members', addGroupMemberController as any);

// Authenticated Routes
router.use(authenticateToken as any);

// Request Form & Search Routes
router.get('/targets/search', searchTargetController);
router.get('/targets/group-members', getGroupMembersController);
router.post('/requests', requirePermission('FOLDER_SHARE:CREATE') as any, createRequestController);
router.get('/requests', listRequestsController);
router.get('/requests/:id', getRequestDetailController);
router.post('/requests/:id/approve', requirePermission('FOLDER_SHARE:APPROVE') as any, approveRequestController);

// PowerShell Automation Routes (Phase 2)
router.get('/requests/:id/script', generateScriptController);
router.get('/requests/:id/script/download', downloadScriptController);
router.post('/requests/:id/script/run', requirePermission('FOLDER_SHARE:APPROVE') as any, runScriptController);

// System UDF Dropdown & Permission Matrix Routes
router.post('/admin/udf/options', requirePermission('ADMIN:SETTINGS') as any, updateUdfOptionController);
router.get('/admin/udf/definitions', getCustomFieldDefinitionsController);
router.post('/admin/udf/definitions', requirePermission('ADMIN:SETTINGS') as any, createCustomFieldDefinitionController);

// Permission Management Module Routes (RBAC Manager)
router.get('/admin/permissions/matrix', requirePermission('ADMIN:SETTINGS') as any, getPermissionMatrixController);
router.post('/admin/permissions/grant', requirePermission('ADMIN:SETTINGS') as any, updateGroupPermissionController);

export default router;
