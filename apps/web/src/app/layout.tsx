import type { Metadata } from 'next';
import { Prompt } from 'next/font/google';
import './globals.css';
import Sidebar from '@/components/sidebar';

const promptFont = Prompt({
  weight: ['300', '400', '500', '600', '700'],
  subsets: ['latin', 'thai'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Nippon Paint Thailand - Enterprise Portal & Approval Automation',
  description: 'Folder Share Request, E-PR, Welfare Benefits & PowerShell Automation Engine',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" className={promptFont.className}>
      <body className="bg-slate-950 text-slate-100 min-h-screen flex antialiased">
        {/* Left Navigation Sidebar (Nippon Paint Thailand Enterprise Style) */}
        <Sidebar />

        {/* Right Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 border-b border-slate-800 bg-slate-900/80 backdrop-blur px-6 flex items-center justify-between sticky top-0 z-30">
            <div className="flex items-center space-x-2 text-xs text-slate-400 font-medium">
              <span className="text-red-500 font-bold">Nippon Paint Thailand</span>
              <span>/</span>
              <span className="text-cyan-400">Enterprise Service Portal</span>
            </div>
            <div className="flex items-center space-x-3 text-xs">
              <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Active Directory & MSSQL Connected</span>
              </span>
            </div>
          </header>

          <main className="flex-1 p-6 overflow-y-auto">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
