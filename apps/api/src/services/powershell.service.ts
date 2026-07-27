import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface RequestTargetPayload {
  targetType: 'USER' | 'GROUP';
  targetName: string;
}

export interface FolderSharePayload {
  requestNo: string;
  targets: RequestTargetPayload[];
  folderPath: string; // e.g. "\\SERVER01\Share\Dept"
  permissionLevel: 'READ' | 'MODIFY' | 'FULL_CONTROL';
}

export class PowerShellService {
  /**
   * Generates idempotent PowerShell Script for creating Folder, SMB Share, and applying NTFS Permissions to multiple Users/Groups
   */
  public generateFolderShareScript(payload: FolderSharePayload): string {
    const { requestNo, targets, folderPath, permissionLevel } = payload;

    let icaclsRight = '(OI)(CI)R';
    let smbRight = 'Read';

    if (permissionLevel === 'MODIFY') {
      icaclsRight = '(OI)(CI)M';
      smbRight = 'Change';
    } else if (permissionLevel === 'FULL_CONTROL') {
      icaclsRight = '(OI)(CI)F';
      smbRight = 'Full';
    }

    const targetListComments = targets.map(t => `#   - [${t.targetType}] ${t.targetName}`).join('\n');
    const targetCommands = targets.map(t => {
      return `
Write-Host "Processing Target [${t.targetType}]: ${t.targetName}..."
Grant-SmbShareAccess -Name $ShareName -AccountName "${t.targetName}" -AccessRight ${smbRight} -Force | Out-Null
icacls "$FolderPath" /grant "${t.targetName}:${icaclsRight}" /T /C
`;
    }).join('\n');

    const script = `# ============================================================================
# PowerShell Automated Script for File Share & Permission Provisioning
# Request No: ${requestNo}
# Generated Date: ${new Date().toISOString()}
# Path: ${folderPath}
# Permission Level: ${permissionLevel}
# Targets Assigned:
${targetListComments}
# ============================================================================

$ErrorActionPreference = "Stop"
$FolderPath = "${folderPath}"
$ShareName = (Split-Path -Path $FolderPath -Leaf)

Write-Host "[1/3] Checking and creating directory path: $FolderPath..."
if (-not (Test-Path -Path $FolderPath)) {
    New-Item -Path $FolderPath -ItemType Directory -Force | Out-Null
    Write-Host "Directory created successfully." -ForegroundColor Green
} else {
    Write-Host "Directory already exists." -ForegroundColor Yellow
}

Write-Host "[2/3] Configuring SMB Share '$ShareName'..."
$ExistingShare = Get-SmbShare -Name $ShareName -ErrorAction SilentlyContinue
if (-not $ExistingShare) {
    New-SmbShare -Name $ShareName -Path $FolderPath -FullAccess "Administrators" | Out-Null
    Write-Host "SMB Share created." -ForegroundColor Green
} else {
    Write-Host "SMB Share '$ShareName' already exists." -ForegroundColor Yellow
}

Write-Host "[3/3] Granting Permissions to all assigned Users and Groups..."
${targetCommands}

Write-Host "============================================================================" -ForegroundColor Cyan
Write-Host "Provisioning for Request ${requestNo} completed successfully!" -ForegroundColor Green
Write-Host "============================================================================" -ForegroundColor Cyan
`;

    return script;
  }

  public async executeScript(scriptContent: string): Promise<{ success: boolean; output: string; error?: string }> {
    try {
      const executable = process.platform === 'win32' ? 'powershell.exe' : 'pwsh';
      const base64Script = Buffer.from(scriptContent, 'utf16le').toString('base64');
      const command = `${executable} -NoProfile -NonInteractive -EncodedCommand ${base64Script}`;

      const { stdout, stderr } = await execAsync(command, { timeout: 60000 });

      return {
        success: true,
        output: stdout || 'Script executed with no output.',
        error: stderr ? stderr : undefined,
      };
    } catch (err: any) {
      return {
        success: false,
        output: err.stdout || '',
        error: err.stderr || err.message || 'Execution failed.',
      };
    }
  }
}
