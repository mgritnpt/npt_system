'use client';

import { useState } from 'react';
import { Download, Play, Terminal, CheckCircle2, AlertCircle, Loader2, Code2 } from 'lucide-react';

interface PowerShellActionProps {
  requestId: number;
  requestNo: string;
  isApproved: boolean;
  scriptContent: string;
}

export default function PowerShellAction({ requestId, requestNo, isApproved, scriptContent }: PowerShellActionProps) {
  const [loading, setLoading] = useState(false);
  const [outputLog, setOutputLog] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [showScript, setShowScript] = useState(false);

  // Download PowerShell Script
  const handleDownload = () => {
    const element = document.createElement('a');
    const file = new Blob([scriptContent], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    element.download = `Provision-${requestNo}.ps1`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Execute Script directly via Backend API
  const handleRunScript = async () => {
    setLoading(true);
    setStatus('idle');
    setOutputLog(null);

    try {
      // API call to execute script
      const res = await fetch(`http://localhost:4000/api/requests/${requestId}/script/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
        },
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setStatus('success');
        setOutputLog(data.output || 'สคริปต์ทำงานเสร็จสมบูรณ์');
      } else {
        setStatus('error');
        setOutputLog(data.error || data.message || 'เกิดข้อผิดพลาดในการรันสคริปต์');
      }
    } catch (err: any) {
      setStatus('error');
      setOutputLog('ไม่สามารถเชื่อมต่อกับ Server เพื่อรัน PowerShell Script ได้');
    } finally {
      setLoading(false);
    }
  };

  if (!isApproved) {
    return (
      <div className="bg-amber-950/30 border border-amber-800/50 rounded-xl p-4 text-amber-300 text-sm flex items-center space-x-3">
        <AlertCircle className="w-5 h-5 flex-shrink-0" />
        <span>คำร้องนี้ยังไม่ได้รับการอนุมัติ (Status ต้องเป็น APPROVED จึงจะรันสคริปต์ได้)</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="glass-panel p-6 border-cyan-500/30">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2 text-cyan-400">
            <Terminal className="w-5 h-5" />
            <h3 className="font-semibold text-lg">PowerShell Provisioning Automation</h3>
          </div>
          <button
            onClick={() => setShowScript(!showScript)}
            className="text-xs text-slate-400 hover:text-slate-200 flex items-center space-x-1 underline"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>{showScript ? 'ซ่อนสคริปต์' : 'ดูโค้ด PowerShell Script'}</span>
          </button>
        </div>

        {showScript && (
          <div className="mb-4 bg-slate-950 rounded-lg p-3 text-xs font-mono text-cyan-300 overflow-x-auto border border-slate-800 max-h-48">
            <pre>{scriptContent}</pre>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Button 1: Download Script */}
          <button
            onClick={handleDownload}
            className="flex items-center justify-center space-x-2 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium rounded-lg border border-slate-700 transition"
          >
            <Download className="w-4 h-4 text-cyan-400" />
            <span>1. Download ไฟล์ PowerShell (.ps1)</span>
          </button>

          {/* Button 2: Run Script directly */}
          <button
            onClick={handleRunScript}
            disabled={loading}
            className="flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-medium rounded-lg shadow-lg shadow-emerald-900/30 transition disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>กำลังรันสคริปต์บน Server...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>2. สั่ง Run Script ตรงผ่านหน้าเว็บ</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Execution Console Logs Output */}
      {outputLog && (
        <div className={`p-4 rounded-xl border font-mono text-xs ${
          status === 'success' ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300' : 'bg-red-950/40 border-red-800 text-red-300'
        }`}>
          <div className="flex items-center space-x-2 mb-2 font-sans font-semibold">
            {status === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-red-400" />}
            <span>ผลการสั่งรันสคริปต์ (Console Logs Output):</span>
          </div>
          <pre className="whitespace-pre-wrap overflow-x-auto bg-slate-950/60 p-3 rounded border border-slate-800">
            {outputLog}
          </pre>
        </div>
      )}
    </div>
  );
}
