'use client';

import { useState } from 'react';
import { ShieldCheck, Users, Lock, CheckCircle2, Shield, Plus, Key } from 'lucide-react';

interface GroupItem {
  id: number;
  name: string;
  description: string;
}

interface PermissionItem {
  id: number;
  moduleCode: string;
  moduleName: string;
  code: string;
  name: string;
}

export default function PermissionsPage() {
  const [groups] = useState<GroupItem[]>([
    { id: 1, name: 'Administrators', description: 'ผู้ดูแลระบบทั้งหมด (Full System Access)' },
    { id: 2, name: 'Approvers', description: 'กลุ่มผู้อนุมัติคำร้องขอ (Manager / Department Heads)' },
    { id: 3, name: 'General Users', description: 'ผู้ใช้งานทั่วไป (สามารถยื่นเรื่องคำร้องได้)' },
  ]);

  const [permissions] = useState<PermissionItem[]>([
    { id: 1, moduleCode: 'FOLDER_SHARE', moduleName: 'ระบบร้องขอสร้าง Folder Share', code: 'FOLDER_SHARE:CREATE', name: 'สร้างและยื่นคำร้องขอ Folder Share' },
    { id: 2, moduleCode: 'FOLDER_SHARE', moduleName: 'ระบบร้องขอสร้าง Folder Share', code: 'FOLDER_SHARE:APPROVE', name: 'พิจารณาอนุมัติคำร้องขอ' },
    { id: 3, moduleCode: 'FOLDER_SHARE', moduleName: 'ระบบร้องขอสร้าง Folder Share', code: 'FOLDER_SHARE:EXECUTE', name: 'สั่งรัน PowerShell Script บน Server' },
    { id: 4, moduleCode: 'SYSTEM', moduleName: 'การตั้งค่าระบบ (Admin)', code: 'ADMIN:SETTINGS', name: 'จัดการการตั้งค่า DB, LDAP, SMTP และสิทธิ์ระบบ' },
  ]);

  // Granted mapping state: groupId_permId -> boolean
  const [grantedMatrix, setGrantedMatrix] = useState<Record<string, boolean>>({
    '1_1': true, '1_2': true, '1_3': true, '1_4': true, // Admins get all
    '2_1': true, '2_2': true, // Approvers get Create & Approve
    '3_1': true, // Users get Create
  });

  const [saveSuccess, setSaveSuccess] = useState(false);

  const togglePermission = (groupId: number, permId: number) => {
    const key = `${groupId}_${permId}`;
    setGrantedMatrix(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSave = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-tr from-indigo-500 to-purple-600 p-2.5 rounded-xl text-white shadow-lg shadow-indigo-500/20">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-100">ระบบบริหารจัดการสิทธิ์ (RBAC Permission Matrix)</h1>
            <p className="text-sm text-slate-400 mt-1">กำหนดสิทธิ์การใช้งานของแต่ละกลุ่มผู้ใช้ (Groups) เข้าถึงโมดูลและการทำงานต่างๆ ในระบบ</p>
          </div>
        </div>

        <button
          onClick={handleSave}
          className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-medium rounded-lg shadow-lg shadow-indigo-900/30 transition text-sm flex items-center space-x-2"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>บันทึกการเปลี่ยนแปลงสิทธิ์</span>
        </button>
      </div>

      {saveSuccess && (
        <div className="bg-emerald-950/50 border border-emerald-700 text-emerald-300 px-4 py-3 rounded-lg flex items-center space-x-2 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span>อัปเดตการกำหนดสิทธิ์ (Group Permissions Matrix) สำเร็จ!</span>
        </div>
      )}

      {/* Permission Matrix Table */}
      <div className="glass-panel overflow-hidden border-indigo-500/30">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-900/90 text-xs uppercase font-semibold text-slate-400 border-b border-slate-700/60">
              <tr>
                <th className="px-6 py-4 w-1/3">โมดูลและสิทธิ์การใช้งาน (Permissions)</th>
                {groups.map((group) => (
                  <th key={group.id} className="px-6 py-4 text-center">
                    <div className="flex flex-col items-center">
                      <span className="font-bold text-slate-200">{group.name}</span>
                      <span className="text-[10px] text-slate-400 normal-case mt-0.5">{group.description}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {permissions.map((perm) => (
                <tr key={perm.id} className="hover:bg-slate-800/40 transition">
                  <td className="px-6 py-4">
                    <div>
                      <span className="font-semibold text-slate-200">{perm.name}</span>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-indigo-300 border border-slate-800">
                          {perm.code}
                        </span>
                        <span className="text-xs text-slate-400">({perm.moduleName})</span>
                      </div>
                    </div>
                  </td>

                  {groups.map((group) => {
                    const isGranted = !!grantedMatrix[`${group.id}_${perm.id}`];
                    return (
                      <td key={group.id} className="px-6 py-4 text-center">
                        <label className="inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isGranted}
                            onChange={() => togglePermission(group.id, perm.id)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600 relative"></div>
                        </label>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
