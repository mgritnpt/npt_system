'use client';

import { useState } from 'react';
import { ShieldAlert, Terminal, Mail, Search, Clock, CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import DataTablePagination from '@/components/data-table-pagination';

interface AuditLogItem {
  id: number;
  user: string;
  action: string;
  module: string;
  detail: string;
  ip: string;
  timestamp: string;
  status: 'SUCCESS' | 'WARNING' | 'FAILED';
}

export default function AuditLogsPage() {
  const [activeTab, setActiveTab] = useState<'AUDIT' | 'POWERSHELL' | 'EMAIL'>('AUDIT');
  const [query, setQuery] = useState('');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [auditLogs] = useState<AuditLogItem[]>([
    {
      id: 1,
      user: 'kridsada.wo@npt.local',
      action: 'LDAP_LOGIN_SUCCESS',
      module: 'AUTH',
      detail: 'User kridsada.wo logged in successfully via LDAP. Dept: Information Technology (IT)',
      ip: '192.168.1.102',
      timestamp: '2026-07-26 14:15:23',
      status: 'SUCCESS',
    },
    {
      id: 2,
      user: 'it.test@npt.local',
      action: 'SUBMIT_REQUEST',
      module: 'FOLDER_SHARE',
      detail: 'Submitted Request REQ-2607-0001 for path \\\\SERVER01\\Share\\FinanceData. Auto-detected Manager: Kridsada W.',
      ip: '192.168.1.49',
      timestamp: '2026-07-26 14:30:15',
      status: 'SUCCESS',
    },
    {
      id: 3,
      user: 'administrator@npt.local',
      action: 'EXECUTE_POWERSHELL_SCRIPT',
      module: 'AUTOMATION',
      detail: 'Executed script for REQ-2607-0001. Result: SMB Share created, icacls granted successfully.',
      ip: '192.168.1.102',
      timestamp: '2026-07-26 14:35:00',
      status: 'SUCCESS',
    },
    {
      id: 4,
      user: 'kridsada.wo@npt.local',
      action: 'UPDATE_SETTINGS',
      module: 'SYSTEM',
      detail: 'Updated LDAP directory settings: Host 192.168.1.102, Port 389, BaseDN DC=npt,DC=local',
      ip: '192.168.1.49',
      timestamp: '2026-07-26 14:12:10',
      status: 'SUCCESS',
    },
    {
      id: 5,
      user: 'kridsada.wo@npt.local',
      action: 'AD_USERS_SYNC',
      module: 'ADMIN',
      detail: 'Synced 4 users and SystemUDFs dropdown options from Active Directory 192.168.1.102',
      ip: '192.168.1.49',
      timestamp: '2026-07-26 14:38:15',
      status: 'SUCCESS',
    },
  ]);

  const [psLogs] = useState([
    { id: 1, reqNo: 'REQ-2607-0001', executedBy: 'kridsada.wo', status: 'SUCCESS', date: '2026-07-26 14:35', output: '[1/3] Path created. [2/3] SMB Share configured. [3/3] icacls granted.' },
    { id: 2, reqNo: 'REQ-2607-0002', executedBy: 'administrator', status: 'SUCCESS', date: '2026-07-26 14:20', output: '[1/3] Path exists. [2/3] SMB Share configured. [3/3] icacls granted.' },
  ]);

  const [emailLogs] = useState([
    { id: 1, recipient: 'kridsada.wo@npt.local', subject: '[Approval Needed] Request REQ-2607-0001 from IT Test User', status: 'SENT', date: '2026-07-26 14:30' },
    { id: 2, recipient: 'it.test@npt.local', subject: '[Approved] Your Folder Share Request REQ-2607-0001 has been approved', status: 'SENT', date: '2026-07-26 14:35' },
  ]);

  const filteredAuditLogs = auditLogs.filter(l =>
    l.user.toLowerCase().includes(query.toLowerCase()) ||
    l.action.toLowerCase().includes(query.toLowerCase()) ||
    l.module.toLowerCase().includes(query.toLowerCase()) ||
    l.detail.toLowerCase().includes(query.toLowerCase())
  );

  const paginatedAuditLogs = filteredAuditLogs.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-tr from-amber-500 to-orange-600 p-2.5 rounded-xl text-white shadow-lg shadow-amber-500/20">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-100">ระบบการจัดการ Audit & System Security Logs (Enterprise Log Center)</h1>
            <p className="text-sm text-slate-400 mt-1">ติดตามประวัติการเข้าใช้งาน การทำธุรกรรมในระบบ ผลการรันสคริปต์ และประวัติการส่งอีเมลแจ้งเตือน</p>
          </div>
        </div>
      </div>

      {/* Tab Selector */}
      <div className="flex items-center space-x-3 border-b border-slate-800 pb-2">
        <button
          onClick={() => { setActiveTab('AUDIT'); setCurrentPage(1); }}
          className={`px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center space-x-2 border transition ${
            activeTab === 'AUDIT'
              ? 'bg-amber-600/20 border-amber-500 text-amber-300'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>1. Security & Action Audit Logs</span>
        </button>

        <button
          onClick={() => { setActiveTab('POWERSHELL'); setCurrentPage(1); }}
          className={`px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center space-x-2 border transition ${
            activeTab === 'POWERSHELL'
              ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
          }`}
        >
          <Terminal className="w-4 h-4" />
          <span>2. PowerShell Automation Execution Logs</span>
        </button>

        <button
          onClick={() => { setActiveTab('EMAIL'); setCurrentPage(1); }}
          className={`px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center space-x-2 border transition ${
            activeTab === 'EMAIL'
              ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
          }`}
        >
          <Mail className="w-4 h-4" />
          <span>3. SMTP Email Notification Logs (Port 25)</span>
        </button>
      </div>

      {/* TAB 1: Audit Logs */}
      {activeTab === 'AUDIT' && (
        <div className="space-y-4">
          <div className="glass-panel p-4 flex items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setCurrentPage(1); }}
                placeholder="ค้นหา Log ตาม User, Action, Module หรือข้อความบันทึก..."
                className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm"
              />
            </div>
          </div>

          <div className="glass-panel overflow-hidden border-amber-500/30 rounded-xl shadow-2xl">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/90 uppercase font-semibold text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-6 py-3">Timestamp</th>
                  <th className="px-6 py-3">ผู้ใช้งาน (User)</th>
                  <th className="px-6 py-3">Module</th>
                  <th className="px-6 py-3">Action Event</th>
                  <th className="px-6 py-3">รายละเอียด (Detail Logs)</th>
                  <th className="px-6 py-3">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono">
                {paginatedAuditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40 font-sans transition">
                    <td className="px-6 py-3 text-slate-400 font-mono text-[11px]">{log.timestamp}</td>
                    <td className="px-6 py-3 font-semibold text-slate-200">{log.user}</td>
                    <td className="px-6 py-3">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 border border-slate-700 font-mono text-[10px]">
                        {log.module}
                      </span>
                    </td>
                    <td className="px-6 py-3 font-mono text-cyan-400 font-semibold">{log.action}</td>
                    <td className="px-6 py-3 text-slate-300 max-w-md truncate">{log.detail}</td>
                    <td className="px-6 py-3 text-slate-400 font-mono">{log.ip}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <DataTablePagination
              currentPage={currentPage}
              totalItems={filteredAuditLogs.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[10, 25, 50, 100]}
            />
          </div>
        </div>
      )}

      {/* TAB 2: PowerShell Execution Logs */}
      {activeTab === 'POWERSHELL' && (
        <div className="glass-panel overflow-hidden border-cyan-500/30 rounded-xl shadow-2xl">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/90 uppercase font-semibold text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-6 py-3">Request No.</th>
                <th className="px-6 py-3">ผู้สั่งรัน Script</th>
                <th className="px-6 py-3">ผลลัพธ์ (Status)</th>
                <th className="px-6 py-3">Console Output Log</th>
                <th className="px-6 py-3">วันที่สั่งรัน</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 font-mono">
              {psLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40 transition">
                  <td className="px-6 py-3 text-cyan-400 font-bold">{log.reqNo}</td>
                  <td className="px-6 py-3 font-sans text-slate-200">{log.executedBy}</td>
                  <td className="px-6 py-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px]">
                      {log.status}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-slate-300 font-mono max-w-md truncate">{log.output}</td>
                  <td className="px-6 py-3 text-slate-400">{log.date}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <DataTablePagination
            currentPage={currentPage}
            totalItems={psLogs.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      )}

      {/* TAB 3: Email Notification Logs */}
      {activeTab === 'EMAIL' && (
        <div className="glass-panel overflow-hidden border-emerald-500/30 rounded-xl shadow-2xl">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/90 uppercase font-semibold text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-6 py-3">วันที่ส่ง</th>
                <th className="px-6 py-3">ผู้รับ (Recipient Email)</th>
                <th className="px-6 py-3">หัวข้ออีเมล (Subject)</th>
                <th className="px-6 py-3">สถานะส่งอีเมล</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {emailLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40 transition">
                  <td className="px-6 py-3 font-mono text-slate-400">{log.date}</td>
                  <td className="px-6 py-3 font-mono text-slate-200">{log.recipient}</td>
                  <td className="px-6 py-3 font-medium text-slate-100">{log.subject}</td>
                  <td className="px-6 py-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px]">
                      {log.status} (Port 25)
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <DataTablePagination
            currentPage={currentPage}
            totalItems={emailLogs.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      )}
    </div>
  );
}
