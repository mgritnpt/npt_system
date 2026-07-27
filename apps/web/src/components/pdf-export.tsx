'use client';

import { useState } from 'react';
import { FileText, Download, Printer, Loader2 } from 'lucide-react';

interface PDFExportProps {
  requestNo: string;
  requesterName: string;
  requesterEmail: string;
  department: string;
  folderPath: string;
  permissionLevel: string;
  targets: { targetType: string; targetName: string }[];
  reason: string;
  status: string;
  createdAt: string;
}

export default function PDFExportButton({
  requestNo,
  requesterName,
  requesterEmail,
  department,
  folderPath,
  permissionLevel,
  targets,
  reason,
  status,
  createdAt,
}: PDFExportProps) {
  const [exporting, setExporting] = useState(false);

  const handleExportPDF = () => {
    setExporting(true);

    // Create print/PDF layout window
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('กรุณาอนุญาต Pop-up window ในเบราว์เซอร์เพื่อดาวน์โหลดไฟล์ PDF');
      setExporting(false);
      return;
    }

    const targetItemsHTML = targets
      .map(t => `<li style="margin-bottom: 4px;"><strong>[${t.targetType}]</strong> ${t.targetName}</li>`)
      .join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="th">
      <head>
        <meta charset="UTF-8">
        <title>ใบคำร้องขอสร้าง Folder Share - ${requestNo}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700&display=swap');
          body {
            font-family: 'Sarabun', 'Helvetica Neue', Arial, sans-serif;
            color: #1e293b;
            padding: 30px;
            max-width: 800px;
            margin: 0 auto;
            background: #fff;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 3px solid #0284c7;
            padding-bottom: 15px;
            margin-bottom: 25px;
          }
          .company-title {
            font-size: 20px;
            font-weight: 700;
            color: #0f172a;
          }
          .company-sub {
            font-size: 13px;
            color: #64748b;
          }
          .doc-title {
            font-size: 18px;
            font-weight: 700;
            color: #0284c7;
            text-align: center;
            margin-bottom: 25px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .section {
            margin-bottom: 20px;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 15px 20px;
          }
          .section-title {
            font-size: 14px;
            font-weight: 700;
            color: #0f172a;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 8px;
            margin-bottom: 12px;
          }
          .grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            font-size: 13px;
          }
          .label {
            color: #64748b;
            font-size: 12px;
            display: block;
          }
          .value {
            font-weight: 600;
            color: #0f172a;
          }
          .badge {
            display: inline-block;
            padding: 3px 10px;
            background: #dcfce7;
            color: #15803d;
            font-weight: 700;
            border-radius: 20px;
            font-size: 12px;
          }
          .footer {
            margin-top: 50px;
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            text-align: center;
            font-size: 12px;
          }
          .sign-line {
            margin-top: 40px;
            border-bottom: 1px dashed #94a3b8;
          }
          @media print {
            body { padding: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="company-title">NIPPON PAINT THAILAND</div>
            <div class="company-sub">บริษัท นิปปอนเพนต์ (ประเทศไทย) จำกัด - Enterprise Portal</div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 12px; color: #64748b;">เลขที่เอกสาร / Request No.</div>
            <div style="font-size: 16px; font-weight: 700; color: #0284c7;">${requestNo}</div>
          </div>
        </div>

        <div class="doc-title">ใบคำร้องขอตั้งค่าสิทธิ์ FOLDER / FILE SHARE (REQUEST DOCUMENT)</div>

        <div class="section">
          <div class="section-title">1. ข้อมูลผู้ยื่นคำร้อง (Requester Information)</div>
          <div class="grid">
            <div><span class="label">ชื่อ - นามสกุล</span><span class="value">${requesterName}</span></div>
            <div><span class="label">อีเมลองค์กร</span><span class="value">${requesterEmail}</span></div>
            <div><span class="label">แผนก (Department)</span><span class="value">${department || 'Information Technology'}</span></div>
            <div><span class="label">วันที่ยื่นเรื่อง</span><span class="value">${createdAt}</span></div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">2. รายละเอียดการขอสิทธิ์ (Folder & Permissions Payload)</div>
          <div class="grid">
            <div style="grid-column: span 2;">
              <span class="label">เส้นทาง Folder Path (UNC Path)</span>
              <span class="value" style="font-family: monospace; color: #0369a1;">${folderPath}</span>
            </div>
            <div>
              <span class="label">ระดับสิทธิ์ (Permission Level)</span>
              <span class="value">${permissionLevel}</span>
            </div>
            <div>
              <span class="label">สถานะคำร้อง (Status)</span>
              <span class="badge">${status}</span>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">3. รายชื่อผู้ได้รับสิทธิ์ (Target Users & AD Groups)</div>
          <ul style="padding-left: 20px; font-size: 13px; margin: 0;">
            ${targetItemsHTML}
          </ul>
        </div>

        <div class="section">
          <div class="section-title">4. วัตถุประสงค์ / เหตุผลในการยื่นเรื่อง</div>
          <div style="font-size: 13px; color: #334155;">${reason || 'จัดเก็บและบริหารจัดการเอกสารภายในแผนก'}</div>
        </div>

        <div class="footer">
          <div>
            <div>ลงนามผู้ยื่นคำร้อง (Requester)</div>
            <div class="sign-line"></div>
            <div style="margin-top: 5px;">( ${requesterName} )</div>
          </div>
          <div>
            <div>ลงนามผู้อนุมัติ (Approver)</div>
            <div class="sign-line"></div>
            <div style="margin-top: 5px;">( IT Manager / Department Head )</div>
          </div>
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    setExporting(false);
  };

  return (
    <button
      onClick={handleExportPDF}
      disabled={exporting}
      className="inline-flex items-center space-x-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium rounded-lg border border-slate-700 transition text-xs shadow"
    >
      {exporting ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
          <span>กำลังสร้างไฟล์ PDF...</span>
        </>
      ) : (
        <>
          <Printer className="w-4 h-4 text-cyan-400" />
          <span>Export เอกสารคำร้องเป็นไฟล์ PDF (.pdf)</span>
        </>
      )}
    </button>
  );
}
