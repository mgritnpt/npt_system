'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, User, Folder, Key, Calendar, CheckCircle2, ArrowLeft, Printer } from 'lucide-react';
import PowerShellAction from '@/components/powershell-action';
import PDFExportButton from '@/components/pdf-export';

export default function RequestDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();

  const [requestDetail] = useState({
    id: parseInt(params.id, 10),
    requestNo: 'REQ-2607-0001',
    requesterName: 'John Doe',
    requesterEmail: 'johndoe@nipponpaint.co.th',
    department: 'Finance & Accounting',
    targets: [
      { targetType: 'GROUP', targetName: 'GRP-FINANCE-READ' },
      { targetType: 'USER', targetName: 'John Doe (johndoe)' }
    ],
    folderPath: '\\\\SERVER01\\Share\\FinanceData',
    permissionLevel: 'READ',
    reason: 'จัดเก็บและแชร์เอกสารรายงานงบการเงินประจำเดือนภายในแผนกการเงิน บริษัท นิปปอนเพนต์ (ประเทศไทย) จำกัด',
    status: 'APPROVED',
    createdAt: '2026-07-26 09:30',
  });

  const mockScript = `# PowerShell Automated Script for File Share & Permission Provisioning
# Request No: ${requestDetail.requestNo}
# Organization: Nippon Paint Thailand

$ErrorActionPreference = "Stop"
$FolderPath = "${requestDetail.folderPath}"

if (-not (Test-Path -Path $FolderPath)) {
    New-Item -Path $FolderPath -ItemType Directory -Force | Out-Null
}

$ShareName = (Split-Path -Path $FolderPath -Leaf)
if (-not (Get-SmbShare -Name $ShareName -ErrorAction SilentlyContinue)) {
    New-SmbShare -Name $ShareName -Path $FolderPath -FullAccess "Administrators" | Out-Null
}

Grant-SmbShareAccess -Name $ShareName -AccountName "GRP-FINANCE-READ" -AccessRight Read -Force | Out-Null
icacls "$FolderPath" /grant "GRP-FINANCE-READ:(OI)(CI)R" /T /C

Write-Host "Nippon Paint Provisioning completed successfully for ${requestDetail.requestNo}" -ForegroundColor Green
`;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center space-x-2 text-xs text-slate-400 hover:text-slate-200 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับไปหน้ารายการ</span>
        </button>

        {/* PDF Export Action Button */}
        <PDFExportButton
          requestNo={requestDetail.requestNo}
          requesterName={requestDetail.requesterName}
          requesterEmail={requestDetail.requesterEmail}
          department={requestDetail.department}
          folderPath={requestDetail.folderPath}
          permissionLevel={requestDetail.permissionLevel}
          targets={requestDetail.targets}
          reason={requestDetail.reason}
          status={requestDetail.status}
          createdAt={requestDetail.createdAt}
        />
      </div>

      {/* Header Info */}
      <div className="glass-panel p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700/60 pb-4">
          <div>
            <div className="flex items-center space-x-3">
              <h1 className="text-xl font-bold text-slate-100">{requestDetail.requestNo}</h1>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center space-x-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{requestDetail.status}</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">ยื่นคำร้องโดย {requestDetail.requesterName} ({requestDetail.requesterEmail}) - {requestDetail.department}</p>
          </div>
          <div className="text-right text-xs text-slate-400 flex items-center space-x-1">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>ยื่นเรื่องเมื่อ {requestDetail.createdAt}</span>
          </div>
        </div>

        {/* Request Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <User className="w-4 h-4 text-cyan-400 mt-0.5" />
              <div>
                <span className="text-xs text-slate-400 block font-semibold uppercase">ผู้ได้รับสิทธิ์ทั้งหมด (Targets)</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {requestDetail.targets.map((t, idx) => (
                    <span key={idx} className="text-xs px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-cyan-300 font-medium">
                      [{t.targetType}] {t.targetName}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <Folder className="w-4 h-4 text-cyan-400 mt-0.5" />
              <div>
                <span className="text-xs text-slate-400 block font-semibold uppercase">Folder Path (UNC)</span>
                <span className="font-mono text-xs text-cyan-300 bg-slate-900 px-2 py-1 rounded border border-slate-800 inline-block mt-1">
                  {requestDetail.folderPath}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <Key className="w-4 h-4 text-cyan-400 mt-0.5" />
              <div>
                <span className="text-xs text-slate-400 block font-semibold uppercase">ระดับสิทธิ์ (Permission)</span>
                <span className="font-semibold text-slate-200">{requestDetail.permissionLevel}</span>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <ShieldCheck className="w-4 h-4 text-cyan-400 mt-0.5" />
              <div>
                <span className="text-xs text-slate-400 block font-semibold uppercase">เหตุผลในการขอสิทธิ์</span>
                <p className="text-xs text-slate-300 mt-0.5">{requestDetail.reason}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Phase 2: PowerShell Automation Engine Controls */}
      <PowerShellAction
        requestId={requestDetail.id}
        requestNo={requestDetail.requestNo}
        isApproved={requestDetail.status === 'APPROVED'}
        scriptContent={mockScript}
      />
    </div>
  );
}
