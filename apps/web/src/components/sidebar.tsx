'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  FolderCheck, 
  ShoppingCart, 
  Gift, 
  CheckSquare, 
  ShieldAlert, 
  Lock, 
  Settings, 
  LogOut, 
  ChevronDown, 
  ChevronRight,
  Shield,
  Sliders,
  Users,
  Building
} from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();
  const [requestsOpen, setRequestsOpen] = useState(true);
  const [adminOpen, setAdminOpen] = useState(true);

  // Dynamic user profile state
  const [currentUser, setCurrentUser] = useState({
    displayName: 'Kridsada W. (Lab Admin)',
    email: 'kridsada.wo@npt.local',
    username: 'kridsada.wo',
    department: 'Information Technology (IT)',
  });

  useEffect(() => {
    try {
      const storedUserStr = localStorage.getItem('user');
      if (storedUserStr) {
        const user = JSON.parse(storedUserStr);
        if (user && user.displayName) {
          setCurrentUser({
            displayName: user.displayName,
            email: user.email || `${user.username}@npt.local`,
            username: user.username || 'kridsada.wo',
            department: user.department || 'IT Department',
          });
        }
      }
    } catch (err) {
      console.warn('Could not load user from localStorage');
    }
  }, [pathname]);

  if (pathname === '/login') return null;

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col min-h-screen flex-shrink-0 z-40">
      {/* Brand Header: Nippon Paint Thailand */}
      <div className="p-4 border-b border-slate-800 flex items-center space-x-3 bg-slate-900/90">
        <div className="bg-gradient-to-tr from-red-600 via-rose-500 to-amber-500 p-2 rounded-xl text-white shadow-lg shadow-red-500/20 flex-shrink-0">
          <Shield className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-bold text-sm bg-gradient-to-r from-white via-slate-200 to-slate-300 bg-clip-text text-transparent tracking-tight leading-tight">
            Nippon Paint
          </h1>
          <p className="text-[10px] text-cyan-400 font-mono tracking-wider">Enterprise Portal v2.0</p>
        </div>
      </div>

      {/* Categorized Navigation List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-6">
        {/* Category 1: Overview */}
        <div>
          <p className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
            Overview
          </p>
          <Link
            href="/"
            className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition ${
              pathname === '/'
                ? 'bg-cyan-600/20 text-cyan-400 border border-cyan-500/30'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 text-cyan-400" />
            <span>ภาพรวมคำร้อง (Dashboard)</span>
          </Link>
        </div>

        {/* Category 2: Request Services (ระบบบริการคำร้องขอ) */}
        <div>
          <button
            type="button"
            onClick={() => setRequestsOpen(!requestsOpen)}
            className="w-full flex items-center justify-between px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 hover:text-slate-300"
          >
            <span>บริการยื่นคำร้อง (Services)</span>
            {requestsOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>

          {requestsOpen && (
            <div className="space-y-1 pl-1">
              <Link
                href="/requests/new"
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition ${
                  pathname === '/requests/new'
                    ? 'bg-cyan-600/20 text-cyan-400 border border-cyan-500/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <FolderCheck className="w-4 h-4 text-cyan-400" />
                <span>ขอสร้าง Folder / File Share</span>
              </Link>

              <Link
                href="/requests/e-pr"
                className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition ${
                  pathname === '/requests/e-pr'
                    ? 'bg-cyan-600/20 text-cyan-400 border border-cyan-500/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <ShoppingCart className="w-4 h-4 text-emerald-400" />
                  <span>ขออนุมัติสั่งซื้อ (E-PR)</span>
                </div>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 font-mono">
                  NEW
                </span>
              </Link>

              <Link
                href="/requests/benefits"
                className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition ${
                  pathname === '/requests/benefits'
                    ? 'bg-cyan-600/20 text-cyan-400 border border-cyan-500/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Gift className="w-4 h-4 text-purple-400" />
                  <span>ขอเบิกสวัสดิการพนักงาน</span>
                </div>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800 font-mono">
                  NEW
                </span>
              </Link>
            </div>
          )}
        </div>

        {/* Category 3: Approvals (การอนุมัติ) */}
        <div>
          <p className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
            Approvals
          </p>
          <Link
            href="/approvals"
            className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition ${
              pathname === '/approvals'
                ? 'bg-amber-600/20 text-amber-400 border border-amber-500/30'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <div className="flex items-center space-x-3">
              <CheckSquare className="w-4 h-4 text-amber-400" />
              <span>รายการรออนุมัติของฉัน</span>
            </div>
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-bold border border-amber-500/30">
              2
            </span>
          </Link>
        </div>

        {/* Category 4: Administration */}
        <div>
          <button
            type="button"
            onClick={() => setAdminOpen(!adminOpen)}
            className="w-full flex items-center justify-between px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 hover:text-slate-300"
          >
            <span>ผู้ดูแลระบบ (Administration)</span>
            {adminOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>

          {adminOpen && (
            <div className="space-y-1 pl-1">
              <Link
                href="/admin/org"
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition ${
                  pathname === '/admin/org'
                    ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <Building className="w-4 h-4 text-purple-400" />
                <span>โครงสร้างองค์กร & แผนก (Org Chart)</span>
              </Link>

              <Link
                href="/admin/users"
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition ${
                  pathname === '/admin/users'
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <Users className="w-4 h-4 text-blue-400" />
                <span>ผู้ใช้งาน & AD Verification</span>
              </Link>

              <Link
                href="/permissions"
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition ${
                  pathname === '/permissions'
                    ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <Lock className="w-4 h-4 text-indigo-400" />
                <span>จัดการสิทธิ์ (Permissions)</span>
              </Link>

              <Link
                href="/admin/udf"
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition ${
                  pathname === '/admin/udf'
                    ? 'bg-teal-600/20 text-teal-400 border border-teal-500/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <Sliders className="w-4 h-4 text-teal-400" />
                <span>จัดการ UDF & Master Data</span>
              </Link>

              <Link
                href="/admin/logs"
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition ${
                  pathname === '/admin/logs'
                    ? 'bg-amber-600/20 text-amber-400 border border-amber-500/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span>Security & Audit Logs</span>
              </Link>

              <Link
                href="/settings"
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition ${
                  pathname === '/settings'
                    ? 'bg-cyan-600/20 text-cyan-400 border border-cyan-500/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <Settings className="w-4 h-4 text-cyan-400" />
                <span>ตั้งค่าระบบ (Settings)</span>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* User Profile Badge Footer (Dynamic User Info) */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/60">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-full bg-cyan-600 flex items-center justify-center text-white font-bold text-xs uppercase">
              {currentUser.username.slice(0, 2)}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-200 truncate max-w-[110px]" title={currentUser.displayName}>
                {currentUser.displayName}
              </p>
              <p className="text-[10px] text-slate-400 font-mono truncate max-w-[110px]" title={currentUser.email}>
                {currentUser.email}
              </p>
            </div>
          </div>
          <Link href="/login" title="Log Out" className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded transition">
            <LogOut className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </aside>
  );
}
