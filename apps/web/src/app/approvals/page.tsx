'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CheckSquare, Clock, CheckCircle2, XCircle, ExternalLink, ShieldCheck } from 'lucide-react';

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState([
    {
      id: 1,
      requestNo: 'REQ-202607-0002',
      requesterName: 'Jane Smith (HR)',
      moduleName: 'Folder / File Share Request',
      folderPath: '\\\\SERVER01\\Share\\HRDocs',
      targets: 'GRP-HR-ALL',
      permissionLevel: 'MODIFY',
      status: 'PENDING',
      createdAt: '2026-07-26 10:15',
    },
    {
      id: 2,
      requestNo: 'EPR-202607-0001',
      requesterName: 'Alex Wong (Finance)',
      moduleName: 'E-PR ใบขออนุมัติสั่งซื้อ',
      folderPath: 'Laptop DELL Latitude x 2 (70,000 THB)',
      targets: 'IT Equipment',
      permissionLevel: 'N/A',
      status: 'PENDING',
      createdAt: '2026-07-26 11:30',
    },
  ]);

  const handleAction = (id: number, action: 'APPROVED' | 'REJECTED') => {
    setApprovals(approvals.filter(a => a.id !== id));
    alert(`พิจารณาคำร้อง ${action} สำเร็จ!`);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="glass-panel p-6">
        <div className="flex items-center space-x-3">
          <div className="bg-amber-500/10 p-2.5 rounded-lg text-amber-400">
            <CheckSquare className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-100">รายการรออนุมัติของฉัน (My Pending Approvals)</h1>
            <p className="text-sm text-slate-400 mt-1">พิจารณาอนุมัติหรือปฏิเสธคำร้องขอสิทธิ์ Folder Share, ใบสั่งซื้อ E-PR และสวัสดิการพนักงาน</p>
          </div>
        </div>
      </div>

      <div className="glass-panel overflow-hidden border-amber-500/30">
        {approvals.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <p className="font-bold text-lg text-slate-200">ไม่มีรายการคำร้องค้างรออนุมัติในขณะนี้</p>
            <p className="text-xs">คุณได้ดำเนินการอนุมัติคำร้องทั้งหมดเรียบร้อยแล้ว</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-900/90 text-xs uppercase font-semibold text-slate-400 border-b border-slate-700/60">
                <tr>
                  <th className="px-6 py-4">Request No.</th>
                  <th className="px-6 py-4">ประเภทคำร้อง</th>
                  <th className="px-6 py-4">ผู้ยื่นคำร้อง</th>
                  <th className="px-6 py-4">รายละเอียด</th>
                  <th className="px-6 py-4 text-center">การอนุมัติ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {approvals.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-800/40 transition">
                    <td className="px-6 py-4 font-mono font-medium text-cyan-400">{req.requestNo}</td>
                    <td className="px-6 py-4 font-medium text-slate-200">{req.moduleName}</td>
                    <td className="px-6 py-4">{req.requesterName}</td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-300 max-w-xs truncate">{req.folderPath}</td>
                    <td className="px-6 py-4 text-center space-x-2">
                      <button
                        onClick={() => handleAction(req.id, 'APPROVED')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold shadow transition"
                      >
                        อนุมัติ (Approve)
                      </button>
                      <button
                        onClick={() => handleAction(req.id, 'REJECTED')}
                        className="px-3 py-1.5 bg-red-600/80 hover:bg-red-500 text-white rounded text-xs font-semibold transition"
                      >
                        ปฏิเสธ (Reject)
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
