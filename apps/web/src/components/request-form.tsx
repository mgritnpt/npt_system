'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Folder, Send, CheckCircle2, AlertTriangle, ShieldCheck, User, Users, X, Info, Loader2 } from 'lucide-react';
import UserGroupPicker, { SelectedTarget } from './user-group-picker';

export default function RequestForm() {
  const router = useRouter();

  // Multi-Select Targets State (Both Users & Groups)
  const [selectedTargets, setSelectedTargets] = useState<SelectedTarget[]>([
    { targetType: 'GROUP', targetName: 'GRP-FINANCE-READ' },
    { targetType: 'USER', targetName: 'John Doe (johndoe)' }
  ]);

  const [folderPath, setFolderPath] = useState('\\\\SERVER01\\Share\\DepartmentData');
  const [permissionLevel, setPermissionLevel] = useState<'READ' | 'MODIFY' | 'FULL_CONTROL'>('READ');
  const [reason, setReason] = useState('ใช้สำหรับจัดเก็บและแชร์เอกสารภายในแผนก');
  
  // Summary Confirmation Modal state
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedTargets.length === 0) {
      alert('กรุณาเลือกผู้รับสิทธิ์อย่างน้อย 1 รายการ (User หรือ AD Group)');
      return;
    }
    if (!folderPath) {
      alert('กรุณากรอกเส้นทาง Folder Path');
      return;
    }
    setShowConfirmModal(true);
  };

  const handleFinalSubmit = async () => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      const token = localStorage.getItem('token') || '';
      const response = await fetch('http://localhost:4000/api/requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          folderPath,
          permissionLevel,
          reason,
          targets: selectedTargets,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to save request to database');
      }

      setSubmitting(false);
      setShowConfirmModal(false);
      setSuccessMsg(`บันทึกคำร้องลงฐานข้อมูล MS SQL Server สำเร็จ! (เลขที่ใบคำร้อง: ${data.requestNo})`);

      setTimeout(() => {
        router.push('/');
      }, 2000);
    } catch (err: any) {
      setSubmitting(false);
      setErrorMsg(`เกิดข้อผิดพลาดในการบันทึกคำร้องลงฐานข้อมูล: ${err.message}`);
    }
  };

  return (
    <>
      <form onSubmit={handleOpenConfirm} className="glass-panel p-8 space-y-6 max-w-3xl mx-auto">
        <div className="flex items-center space-x-3 border-b border-slate-700/60 pb-4">
          <div className="bg-cyan-500/10 p-2.5 rounded-lg text-cyan-400">
            <Folder className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100">ยื่นคำร้องขอสร้าง Folder / File Share</h2>
            <p className="text-xs text-slate-400">กำหนดสิทธิ์การเข้าถึง Folder Share สำหรับ Users และ AD Groups หลายรายการพร้อมกันใน 1 Path</p>
          </div>
        </div>

        {successMsg && (
          <div className="bg-emerald-950/50 border border-emerald-700 text-emerald-300 px-4 py-3 rounded-lg flex items-center space-x-2 text-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="bg-red-950/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg flex items-center space-x-2 text-sm">
            <AlertTriangle className="w-5 h-5 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Multi-Select User & AD Group Picker */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            เลือกผู้ได้รับสิทธิ์ (ระบุได้ทั้ง Users และ AD Groups พร้อมกันหลายรายการ)
          </label>
          <UserGroupPicker
            selectedTargets={selectedTargets}
            onChange={(targets) => setSelectedTargets(targets)}
          />
        </div>

        {/* Folder Path Input */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            เส้นทาง Folder Path (UNC Path)
          </label>
          <input
            type="text"
            value={folderPath}
            onChange={(e) => setFolderPath(e.target.value)}
            placeholder="\\SERVER01\Share\DepartmentData"
            className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-sm font-mono"
            required
          />
        </div>

        {/* Permission Level Radio */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            ระดับสิทธิ์การใช้งาน (Permission Level)
          </label>
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'READ', label: 'Read Only', desc: 'อ่าน/ดาวน์โหลดไฟล์อย่างเดียว' },
              { id: 'MODIFY', label: 'Modify', desc: 'อ่าน สร้าง แก้ไข และลบไฟล์ได้' },
              { id: 'FULL_CONTROL', label: 'Full Control', desc: 'สิทธิ์สมบูรณ์และจัดการ Permission' },
            ].map((perm) => (
              <label
                key={perm.id}
                className={`p-3 rounded-lg border cursor-pointer transition flex flex-col justify-between ${
                  permissionLevel === perm.id
                    ? 'bg-cyan-950/40 border-cyan-500 text-cyan-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800'
                }`}
              >
                <input
                  type="radio"
                  name="permLevel"
                  value={perm.id}
                  checked={permissionLevel === perm.id}
                  onChange={() => setPermissionLevel(perm.id as any)}
                  className="sr-only"
                />
                <span className="font-semibold text-sm text-slate-100">{perm.label}</span>
                <span className="text-xs text-slate-400 mt-1">{perm.desc}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Reason TextArea */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            วัตถุประสงค์ / เหตุผลในการขอสิทธิ์
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="เช่น ใช้สำหรับจัดเก็บเอกสารภายในแผนกการเงิน..."
            className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-sm"
          />
        </div>

        {/* Submit Button */}
        <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-700/60">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-medium text-sm transition"
          >
            ยกเลิก
          </button>

          <button
            type="submit"
            className="px-6 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-lg font-medium text-sm shadow-lg shadow-cyan-900/30 transition flex items-center space-x-2"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>ตรวจสอบสรุปข้อมูลก่อนยื่นคำร้อง</span>
          </button>
        </div>
      </form>

      {/* PRE-APPROVAL SUMMARY & CONFIRMATION MODAL (หน้าสรุปยืนยันข้อมูล ก่อนส่งไป Approved) */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="glass-panel w-full max-w-2xl p-6 space-y-6 border-cyan-500/50 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <div className="flex items-center space-x-2 text-cyan-400">
                <ShieldCheck className="w-6 h-6" />
                <h3 className="font-bold text-xl text-slate-100">สรุปยืนยันข้อมูลคำร้อง (Request Summary Confirmation)</h3>
              </div>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm bg-slate-900/90 p-4 rounded-xl border border-slate-800">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="text-xs font-semibold text-slate-400 uppercase block">Folder Path</span>
                  <span className="font-mono text-cyan-300 text-xs bg-slate-950 px-2 py-1 rounded inline-block mt-1 border border-slate-800">
                    {folderPath}
                  </span>
                </div>

                <div>
                  <span className="text-xs font-semibold text-slate-400 uppercase block">ระดับสิทธิ์ (Permission)</span>
                  <span className="font-semibold text-slate-100">{permissionLevel}</span>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase block mb-2">
                  ผู้รับสิทธิ์ที่เลือกไว้ทั้งหมด ({selectedTargets.length} รายการ)
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedTargets.map((item, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-medium border ${
                        item.targetType === 'USER'
                          ? 'bg-cyan-950 border-cyan-700 text-cyan-300'
                          : 'bg-indigo-950 border-indigo-700 text-indigo-300'
                      }`}
                    >
                      {item.targetType === 'USER' ? <User className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
                      <span>[{item.targetType}] {item.targetName}</span>
                    </span>
                  ))}
                </div>
              </div>

              {reason && (
                <div>
                  <span className="text-xs font-semibold text-slate-400 uppercase block">วัตถุประสงค์ / เหตุผล</span>
                  <p className="text-slate-300 text-xs mt-1">{reason}</p>
                </div>
              )}
            </div>

            <div className="bg-amber-950/40 border border-amber-800/50 rounded-lg p-3 text-xs text-amber-300 flex items-start space-x-2">
              <Info className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <span>
                เมื่อกดปุ่ม "ยืนยันและส่งเข้าสู่ระบบอนุมัติ" ระบบจะบันทึกคำร้องลงฐานข้อมูล MS SQL Server และส่งอีเมลแจ้งเตือนไปยังผู้อนุมัติโดยอัตโนมัติ
              </span>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm rounded-lg font-medium transition"
              >
                ย้อนกลับไปแก้ไข
              </button>

              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={submitting}
                className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-sm font-medium rounded-lg shadow-lg shadow-emerald-900/30 transition flex items-center space-x-2 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>กำลังบันทึกข้อมูลลง MSSQL...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>ยืนยันและส่งเข้าสู่ระบบอนุมัติ (Submit to Approved)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
