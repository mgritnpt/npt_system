import { Response, NextFunction } from 'express';
import { RequestWithUser } from './auth.middleware.js';

export function requirePermission(requiredPermission: string) {
  return (req: RequestWithUser, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const userPermissions = req.user.permissions || [];
    
    // Check if user has explicit permission or wildcard admin permission
    const hasPermission = userPermissions.includes(requiredPermission) || userPermissions.includes('ADMIN:SETTINGS') || userPermissions.includes('*');

    if (!hasPermission) {
      return res.status(403).json({ 
        error: 'Forbidden: Insufficient Permissions', 
        requiredPermission 
      });
    }

    next();
  };
}
