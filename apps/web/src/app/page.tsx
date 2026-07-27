'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { Folder, Clock, CheckCircle2, XCircle, Terminal, ExternalLink, PlusCircle, Loader2 } from 'lucide-react';
import DataTablePagination from '@/components/data-table-pagination';

interface RequestItem {
  id: number;
  requestNo: string;
  requesterName: string;
  moduleName: string;
  folderPath: string;
  targetName: string;
  permissionLevel: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXECUTED';
  createdAt: string;
}

export default function DashboardPage() {
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    async function loadRequests() {
      setLoading(true);
      try {
        const token = localStorage.getItem('token') || '';
        const res = await fetch('http://localhost:4000/api/requests', {
          headers: { 'Authorization': token ? `Bearer ${token}` : '' }
        });

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setRequests(data.map((r: any) => ({
              id: r.RequestID,
              requestNo: r.RequestNo,
              requesterName: r.RequesterName || 'NPT Employee',
              moduleName: r.ModuleName || 'Folder / File Share Request',
              folderPath: r.FolderPath || '\\\\SERVER01\\Share\\Data',
              targetName: r.TargetName || 'GRP-IT-ADMINS',
              permissionLevel: r.PermissionLevel || 'MODIFY',
              status: r.Status || 'PENDING',
              createdAt: r.CreatedDate ? new Date(r.CreatedDate).toLocaleString('th-TH') : '2026-07-26 14:00',
            })));
          } else {
            // Default demo list
            setRequests([
              {
                id: 1,
                requestNo: 'REQ-2607-0001',
                requesterName: 'Kridsada W.',
                moduleName: 'Folder / File Share Request',
                folderPath: '\\\\SERVER01\\Share\\FinanceData',
                targetName: 'GRP-FINANCE-READ',
                permissionLevel: 'READ',
                status: 'APPROVED',
                createdAt: '2026-07-26 14:30',
              },
              {
                id: 2,
                requestNo: 'REQ-2607-0002',
                requesterName: 'IT Test User',
                moduleName: 'Folder / File Share Request',
                folderPath: '\\\\SERVER01\\Share\\ITDocs',
                targetName: 'GRP-IT-ADMINS',
                permissionLevel: 'MODIFY',
                status: 'PENDING',
                createdAt: '2026-07-26 14:35',
              },
            ]);
          }
        }
      } catch (err: any) {
        console.warn('Error loading requests:', err.message);
      } finally {
        setLoading(false);
      }
    }

    loadRequests();
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Clock className="w-3.5 h-3.5" />
            <span>PENDING</span>
          </span>
        );
      case 'APPROVED':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>APPROVED</span>
          </span>
        );
      case 'EXECUTED':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Terminal className="w-3.5 h-3.5" />
            <span>EXECUTED</span>
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
            <XCircle className="w-3.5 h-3.5" />
            <span>REJECTED</span>
          </span>
        );
      default:
        return null;
    }
  };

  const paginatedRequests = requests.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-6 border-cyan-500/30">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">รายการคำร้องขอในระบบ (Requests Dashboard)</h1>
          <p className="text-sm text-slate-400 mt-1">จัดการคำร้องขอสร้าง Folder Share, ตรวจสอบสถานะการอนุมัติ และรันสคริปต์อัตโนมัติ</p>
        </div>
        <Link
          href="/requests/new"
          className="inline-flex items-center justify-center space-x-2 px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium rounded-lg shadow-lg shadow-cyan-900/30 transition text-sm flex-shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>สร้างคำร้องขอใหม่</span>
        </Link>
      </div>

      {/* Requests Table with Pagination */}
      <div className="glass-panel overflow-hidden border-slate-800 rounded-xl shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-900/80 text-xs uppercase font-semibold text-slate-400 border-b border-slate-700/60">
              <tr>
                <th className="px-6 py-4">Request No.</th>
                <th className="px-6 py-4">ผู้ยื่นคำร้อง</th>
                <th className="px-6 py-4">Folder Path</th>
                <th className="px-6 py-4">ผู้ได้รับสิทธิ์</th>
                <th className="px-6 py-4">Permission</th>
                <th className="px-6 py-4">สถานะ</th>
                <th className="px-6 py-4 text-right">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400 text-sm">
                    <Loader2 className="w-6 h-6 animate-spin text-cyan-400 mx-auto mb-2" />
                    <span>กำลังโหลดคำร้องขอจาก MS SQL Server...</span>
                  </td>
                </tr>
              ) : paginatedRequests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400 text-sm">
                    ยังไม่มีรายการคำร้องขอในระบบ
                  </td>
                </tr>
              ) : (
                paginatedRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-800/40 transition">
                    <td className="px-6 py-4 font-mono font-medium text-cyan-400">{req.requestNo}</td>
                    <td className="px-6 py-4 font-medium text-slate-100">{req.requesterName}</td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-300 truncate max-w-xs">{req.folderPath}</td>
                    <td className="px-6 py-4 font-medium">{req.targetName}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
                        {req.permissionLevel}
                      </span>
                    </td>
                    <td className="px-6 py-4">{getStatusBadge(req.status)}</td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/requests/${req.id}`}
                        className="inline-flex items-center space-x-1 text-xs text-cyan-400 hover:text-cyan-300 hover:underline font-medium"
                      >
                        <span>รายละเอียด & รันสคริปต์</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <DataTablePagination
          currentPage={currentPage}
          totalItems={requests.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[10, 25, 50, 100]}
        />
      </div>
    </div>
  );
}
