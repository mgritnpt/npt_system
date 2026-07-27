'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Shield, FileText, Settings, LogOut, PlusCircle, Lock } from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();

  if (pathname === '/login') return null;

  return (
    <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-cyan-500 to-blue-600 p-2 rounded-lg text-white shadow-lg shadow-cyan-500/20">
              <Shield className="w-6 h-6" />
            </div>
            <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              Enterprise Manager
            </span>
          </div>

          <nav className="flex items-center space-x-1">
            <Link
              href="/"
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                pathname === '/' ? 'bg-slate-800 text-cyan-400' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>รายการคำร้อง</span>
            </Link>

            <Link
              href="/requests/new"
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                pathname === '/requests/new' ? 'bg-cyan-600 text-white' : 'bg-cyan-600/90 hover:bg-cyan-500 text-white'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>ยื่นคำร้องใหม่</span>
            </Link>

            <Link
              href="/permissions"
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                pathname === '/permissions' ? 'bg-slate-800 text-indigo-400' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Lock className="w-4 h-4" />
              <span>จัดการสิทธิ์</span>
            </Link>

            <Link
              href="/settings"
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                pathname === '/settings' ? 'bg-slate-800 text-cyan-400' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>ตั้งค่าระบบ</span>
            </Link>

            <Link
              href="/login"
              className="flex items-center space-x-1 px-3 py-2 rounded-lg text-sm font-medium text-red-400 hover:bg-red-950/30 transition ml-4"
            >
              <LogOut className="w-4 h-4" />
              <span>ออกจากระบบ</span>
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
