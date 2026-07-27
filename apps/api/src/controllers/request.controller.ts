import { Response } from 'express';
import { RequestWithUser } from '../middlewares/auth.middleware.js';
import { RequestService } from '../services/request.service.js';
import { LDAPService } from '../services/ldap.service.js';

const requestService = new RequestService();
const ldapService = new LDAPService();

export async function createRequestController(req: RequestWithUser, res: Response) {
  try {
    const { targets, folderPath, permissionLevel, reason } = req.body;

    if (!targets || !Array.isArray(targets) || targets.length === 0 || !folderPath || !permissionLevel) {
      return res.status(400).json({ error: 'Missing required request fields (targets array, folderPath, permissionLevel)' });
    }

    const requesterId = req.user?.userId || 1;

    const result = await requestService.createFolderRequest({
      requesterId,
      targets, // [{ targetType: 'USER', targetName: '...' }, { targetType: 'GROUP', targetName: '...' }]
      folderPath,
      permissionLevel,
      reason,
    });

    return res.status(201).json({
      message: 'Request created successfully',
      requestId: result.requestId,
      requestNo: result.requestNo,
    });
  } catch (err: any) {
    console.error('Create request error:', err);
    return res.status(500).json({ error: 'Failed to create request' });
  }
}

export async function listRequestsController(req: RequestWithUser, res: Response) {
  try {
    const requests = await requestService.listRequests();
    return res.json(requests);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch requests' });
  }
}

export async function getRequestDetailController(req: RequestWithUser, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    const requestDetail = await requestService.getRequestById(id);

    if (!requestDetail) {
      return res.status(404).json({ error: 'Request not found' });
    }

    return res.json(requestDetail);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch request details' });
  }
}

export async function approveRequestController(req: RequestWithUser, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    const approverId = req.user?.userId || 1;
    const { comment } = req.body;

    await requestService.approveRequest(id, approverId, comment);
    return res.json({ message: 'Request approved successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to approve request' });
  }
}

export async function searchTargetController(req: RequestWithUser, res: Response) {
  try {
    const type = req.query.type as string; // 'USER' or 'GROUP'
    const query = (req.query.q as string) || '';

    if (!query || query.length < 2) {
      return res.json([]);
    }

    if (type === 'GROUP') {
      const groups = await ldapService.searchGroups(query);
      return res.json(groups);
    } else {
      const users = await ldapService.searchUsers(query);
      return res.json(users);
    }
  } catch (err: any) {
    return res.status(500).json({ error: 'Error querying LDAP targets' });
  }
}

// Fetch member list of a specific AD Group
export async function getGroupMembersController(req: RequestWithUser, res: Response) {
  try {
    const groupName = req.query.group as string;
    if (!groupName) {
      return res.status(400).json({ error: 'Group name required' });
    }

    const members = await ldapService.getGroupMembers(groupName);
    return res.json(members);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch group members' });
  }
}
