import { Response } from 'express';
import { RequestWithUser } from '../middlewares/auth.middleware.js';
import { RequestService } from '../services/request.service.js';
import { PowerShellService } from '../services/powershell.service.js';
import { getDbPool } from '../config/database.js';
import sql from 'mssql';

const requestService = new RequestService();
const psService = new PowerShellService();

export async function generateScriptController(req: RequestWithUser, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    const requestDetail = await requestService.getRequestById(id);

    if (!requestDetail) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const script = psService.generateFolderShareScript({
      requestNo: requestDetail.RequestNo,
      targets: requestDetail.targets || [{ targetType: 'GROUP', targetName: 'GRP-FINANCE-READ' }],
      folderPath: requestDetail.FolderPath,
      permissionLevel: requestDetail.PermissionLevel,
    });

    return res.json({ script });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to generate PowerShell script' });
  }
}

export async function downloadScriptController(req: RequestWithUser, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    const requestDetail = await requestService.getRequestById(id);

    if (!requestDetail) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const script = psService.generateFolderShareScript({
      requestNo: requestDetail.RequestNo,
      targets: requestDetail.targets || [{ targetType: 'GROUP', targetName: 'GRP-FINANCE-READ' }],
      folderPath: requestDetail.FolderPath,
      permissionLevel: requestDetail.PermissionLevel,
    });

    const filename = `Provision-${requestDetail.RequestNo}.ps1`;

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(script);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to download script' });
  }
}

export async function runScriptController(req: RequestWithUser, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    const userId = req.user?.userId || 1;
    const requestDetail = await requestService.getRequestById(id);

    if (!requestDetail) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (requestDetail.Status !== 'APPROVED') {
      return res.status(400).json({ error: 'Only APPROVED requests can be executed' });
    }

    const script = psService.generateFolderShareScript({
      requestNo: requestDetail.RequestNo,
      targets: requestDetail.targets || [{ targetType: 'GROUP', targetName: 'GRP-FINANCE-READ' }],
      folderPath: requestDetail.FolderPath,
      permissionLevel: requestDetail.PermissionLevel,
    });

    const result = await psService.executeScript(script);

    const pool = await getDbPool();
    await pool.request()
      .input('requestId', sql.Int, id)
      .input('script', sql.NVarChar, script)
      .input('executedBy', sql.Int, userId)
      .input('status', sql.VarChar, result.success ? 'SUCCESS' : 'FAILED')
      .input('output', sql.NVarChar, result.output + (result.error ? `\nERR: ${result.error}` : ''))
      .query(`
        INSERT INTO dbo.PowerShellExecutions (RequestID, ScriptContent, ExecutedBy, Status, OutputLog)
        VALUES (@requestId, @script, @executedBy, @status, @output)
      `);

    if (result.success) {
      await pool.request()
        .input('id', sql.Int, id)
        .query(`UPDATE dbo.Requests SET Status = 'EXECUTED', UpdatedAt = GETDATE() WHERE RequestID = @id`);
    }

    return res.json({
      message: result.success ? 'Script executed successfully' : 'Script execution completed with errors',
      success: result.success,
      output: result.output,
      error: result.error,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to execute script on server' });
  }
}
