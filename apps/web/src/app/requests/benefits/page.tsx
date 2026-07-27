'use client';

import { useState } from 'react';
import { Gift, Send, HeartPulse, Stethoscope, GraduationCap, DollarSign } from 'lucide-react';

export default function BenefitsPage() {
  const [benefitType, setBenefitType] = useState('MEDICAL');
  const [amount, setAmount] = useState('2500');
  const [reason, setReason] = useState('ขอเบิกค่ารักษาพยาบาลผู้ป่วยนอก (OPD) ประจำไตรมาส');

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="glass-panel p-8 space-y-6">
        <div className="flex items-center space-x-3 border-b border-slate-700/60 pb-4">
          <div className="bg-purple-500/10 p-2.5 rounded-lg text-purple-400">
            <Gift className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-100">ระบบขอเบิกสวัสดิการพนักงาน (Employee Benefits Claim)</h1>
            <p className="text-xs text-slate-400">ยื่นเรื่องเบิกค่ารักษาพยาบาล ค่าเล่าเรียนบุตร สวัสดิการออกกำลังกาย และทุนการศึกษา</p>
          </div>
        </div>

        <div className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              ประเภทสวัสดิการที่ต้องการขอเบิก (Benefit Category)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'MEDICAL', label: 'ค่ารักษาพยาบาล', icon: Stethoscope, color: 'text-rose-400' },
                { id: 'EDUCATION', label: 'ค่าเล่าเรียนบุตร/การศึกษา', icon: GraduationCap, color: 'text-amber-400' },
                { id: 'FITNESS', label: 'ฟิตเนส/ออกกำลังกาย', icon: HeartPulse, color: 'text-emerald-400' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setBenefitType(item.id)}
                  className={`p-3 rounded-lg border font-medium transition flex flex-col items-center space-y-2 ${
                    benefitType === item.id
                      ? 'bg-purple-950/40 border-purple-500 text-purple-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  <item.icon className={`w-6 h-6 ${item.color}`} />
                  <span className="text-xs">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              จำนวนเงินที่ต้องการขอเบิก (บาท)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 font-mono text-base font-bold text-cyan-400"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              รายละเอียด / หมายเหตุ
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs"
            />
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-700/60">
            <button
              onClick={() => alert('ยื่นคำร้องเบิกสวัสดิการเรียบร้อยแล้ว (Request No: BEN-202607-0001)')}
              className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium rounded-lg shadow-lg shadow-purple-900/30 transition flex items-center space-x-2 text-sm"
            >
              <Send className="w-4 h-4" />
              <span>ยื่นคำร้องเบิกสวัสดิการ (Submit Claim)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
