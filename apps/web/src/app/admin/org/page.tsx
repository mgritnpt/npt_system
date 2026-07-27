'use client';

import { useState, useEffect } from 'react';
import { Building, Users, ShieldCheck, UserCheck, Plus, Edit, UserPlus, CheckCircle2, AlertTriangle, Loader2, Crown, UserCheck2, Shield } from 'lucide-react';

interface GroupItem {
  GroupID: number;
  GroupCode: string;
  GroupName: string;
  GroupType: string;
  ParentGroupID?: number;
  ManagerID?: number;
  ManagerName?: string;
  ManagerEmail?: string;
  DelegateID?: number;
  DelegateName?: string;
  DelegateEmail?: string;
  Description?: string;
  MemberCount: number;
}

interface MemberItem {
  GroupID: number;
  UserID: number;
  Username: string;
  DisplayName: string;
  Email: string;
  Department: string;
  Title: string;
  GroupRole: 'USER' | 'MANAGER' | 'DELEGATE';
  IsPrimary: boolean;
}

interface UserOption {
  UserID: number;
  Username: string;
  DisplayName: string;
  Email: string;
}

export default function OrgStructurePage() {
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [userOptions, setUserOptions] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingGroup, setSavingGroup] = useState(false);
  const [msg, setMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Selected Group State for Member Management
  const [selectedGroup, setSelectedGroup] = useState<GroupItem | null>(null);
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  // Edit Group Modal State
  const [editingGroup, setEditingGroup] = useState<GroupItem | null>(null);

  // Add Member Modal State
  const [addingMember, setAddingMember] = useState(false);
  const [newMemberUserId, setNewMemberUserId] = useState<number | ''>('');
  const [newMemberRole, setNewMemberRole] = useState<'USER' | 'MANAGER' | 'DELEGATE'>('USER');

  async function loadData() {
    setLoading(true);
    try {
      const token = localStorage.getItem('token') || '';
      const headers = { 'Authorization': token ? `Bearer ${token}` : '' };

      // 1. Fetch Groups
      const groupsRes = await fetch('http://localhost:4000/api/admin/groups', { headers });
      if (groupsRes.ok) {
        const groupsData = await groupsRes.json();
        setGroups(groupsData);
        if (!selectedGroup && groupsData.length > 0) {
          handleSelectGroup(groupsData[0]);
        }
      }

      // 2. Fetch User Options for assigning Manager/Delegate
      const usersRes = await fetch('http://localhost:4000/api/admin/users', { headers });
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUserOptions(usersData);
      }
    } catch (err: any) {
      console.warn('Error loading org structure data:', err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectGroup = async (group: GroupItem) => {
    setSelectedGroup(group);
    setLoadingMembers(true);
    try {
      const token = localStorage.getItem('token') || '';
      const res = await fetch(`http://localhost:4000/api/admin/groups/${group.GroupID}/members`, {
        headers: { 'Authorization': token ? `Bearer ${token}` : '' }
      });
      if (res.ok) {
        const membersData = await res.json();
        setMembers(membersData);
      }
    } catch (err: any) {
      console.warn('Error fetching group members:', err.message);
    } finally {
      setLoadingMembers(false);
    }
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGroup) return;

    setSavingGroup(true);
    setErrorMsg('');

    try {
      const token = localStorage.getItem('token') || '';
      const res = await fetch('http://localhost:4000/api/admin/groups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          groupId: editingGroup.GroupID,
          groupCode: editingGroup.GroupCode,
          groupName: editingGroup.GroupName,
          groupType: editingGroup.GroupType || 'DEPARTMENT',
          managerId: editingGroup.ManagerID,
          delegateId: editingGroup.DelegateID,
          description: editingGroup.Description,
        }),
      });

      if (!res.ok) throw new Error('Failed to save department group');

      setMsg(`บันทึกข้อมูลแผนก ${editingGroup.GroupName} และตั้งค่า Line Manager สำเร็จ!`);
      setEditingGroup(null);
      await loadData();
      setTimeout(() => setMsg(''), 4000);
    } catch (err: any) {
      setErrorMsg(`เกิดข้อผิดพลาดในการบันทึกกลุ่ม: ${err.message}`);
    } flex: {
      setSavingGroup(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup || !newMemberUserId) return;

    setSavingGroup(true);
    setErrorMsg('');

    try {
      const token = localStorage.getItem('token') || '';
      const res = await fetch(`http://localhost:4000/api/admin/groups/${selectedGroup.GroupID}/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          userId: Number(newMemberUserId),
          groupRole: newMemberRole,
          isPrimary: true,
        }),
      });

      if (!res.ok) throw new Error('Failed to add member to group');

      setMsg(`เพิ่มสมาชิกเข้าแผนก ${selectedGroup.GroupName} ในบทบาท ${newMemberRole} สำเร็จ!`);
      setAddingMember(false);
      setNewMemberUserId('');
      await handleSelectGroup(selectedGroup);
      await loadData();
      setTimeout(() => setMsg(''), 4000);
    } catch (err: any) {
      setErrorMsg(`เกิดข้อผิดพลาด: ${err.message}`);
    } finally {
      setSavingGroup(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-indigo-500/30">
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-tr from-indigo-600 to-purple-600 p-2.5 rounded-xl text-white shadow-lg shadow-indigo-500/20">
            <Building className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-100">โครงสร้างองค์กร & แผนก (Org Chart & Group Roles)</h1>
            <p className="text-sm text-slate-400 mt-1">บริหารจัดการแผนก กำหนดบทบาท User, Manager (ผู้อนุมัติหลัก) และ Delegate (ผู้รักษาการแทน) สำหรับสายงานอนุมัติอัตโนมัติ</p>
          </div>
        </div>

        <button
          onClick={() => setEditingGroup({ GroupID: 0, GroupCode: 'GRP-NEW', GroupName: 'แผนกใหม่', GroupType: 'DEPARTMENT', MemberCount: 0 })}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow-lg transition flex items-center space-x-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>+ เพิ่มแผนกใหม่ (Create Dept)</span>
        </button>
      </div>

      {msg && (
        <div className="bg-emerald-950/50 border border-emerald-700 text-emerald-300 px-4 py-3 rounded-lg flex items-center space-x-2 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span>{msg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-950/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg flex items-center space-x-2 text-sm">
          <AlertTriangle className="w-5 h-5 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Grid: Left Dept List / Right Group Members Panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Department List */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
            รายการแผนกในองค์กร ({groups.length})
          </h2>

          <div className="space-y-2">
            {groups.map((g) => (
              <div
                key={g.GroupID}
                onClick={() => handleSelectGroup(g)}
                className={`p-4 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                  selectedGroup?.GroupID === g.GroupID
                    ? 'bg-indigo-950/60 border-indigo-500 text-slate-100 shadow-lg shadow-indigo-950/50'
                    : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs font-bold text-cyan-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {g.GroupCode}
                    </span>
                    <h3 className="font-bold text-sm text-slate-100">{g.GroupName}</h3>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingGroup(g);
                    }}
                    title="แก้ไขข้อมูลแผนกและตั้งค่า Manager"
                    className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-1 text-xs text-slate-400 border-t border-slate-800/80 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-500">Line Manager (หัวหน้า):</span>
                    <span className="font-semibold text-amber-400 flex items-center space-x-1">
                      <Crown className="w-3 h-3 text-amber-400 mr-1" />
                      {g.ManagerName || 'ยังไม่กำหนด'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-500">Delegate (ผู้รักษาการ):</span>
                    <span className="text-cyan-300 font-medium">
                      {g.DelegateName || 'ยังไม่กำหนด'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Group Members & Roles Management */}
        <div className="md:col-span-2 space-y-4">
          {selectedGroup ? (
            <div className="glass-panel p-6 space-y-4 border-indigo-500/30">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                      {selectedGroup.GroupCode}
                    </span>
                    <h2 className="text-lg font-bold text-slate-100">{selectedGroup.GroupName}</h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{selectedGroup.Description || 'กลุ่มแผนกสำหรับกำหนดสิทธิ์และสายงานอนุมัติอัตโนมัติ'}</p>
                </div>

                <button
                  onClick={() => setAddingMember(true)}
                  className="px-3.5 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-lg transition flex items-center space-x-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>+ เพิ่มผู้ใช้เข้าแผนกนี้</span>
                </button>
              </div>

              {/* Members List Table */}
              {loadingMembers ? (
                <div className="py-12 text-center text-slate-400 text-xs flex justify-center items-center space-x-2">
                  <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                  <span>กำลังโหลดข้อมูลสมาชิกในแผนก...</span>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                    <span>สมาชิกทั้งหมดในแผนก: <strong className="text-cyan-400">{members.length}</strong> คน</span>
                    <span className="text-[11px] text-slate-500 italic">Group Role: MANAGER (ผู้อนุมัติหลัก) | DELEGATE (ผู้รักษาการ) | USER (ผู้ใช้)</span>
                  </div>

                  <div className="divide-y divide-slate-800 bg-slate-900/90 rounded-xl border border-slate-800 overflow-hidden">
                    {members.map((m, idx) => (
                      <div key={m.UserID || idx} className="p-3.5 flex items-center justify-between hover:bg-slate-800/40 transition">
                        <div className="flex items-center space-x-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                            m.GroupRole === 'MANAGER'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                              : m.GroupRole === 'DELEGATE'
                              ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                              : 'bg-slate-800 text-slate-300'
                          }`}>
                            {m.GroupRole === 'MANAGER' ? <Crown className="w-4 h-4 text-amber-400" /> : <UserCheck2 className="w-4 h-4" />}
                          </div>

                          <div>
                            <div className="flex items-center space-x-2">
                              <p className="font-semibold text-sm text-slate-100">{m.DisplayName}</p>
                              <span className="text-xs font-mono text-slate-400">({m.Username})</span>
                            </div>
                            <p className="text-xs text-slate-400">{m.Email} | {m.Title || 'Staff'}</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <span className={`text-xs px-2.5 py-1 rounded-full font-bold border ${
                            m.GroupRole === 'MANAGER'
                              ? 'bg-amber-950 text-amber-300 border-amber-700'
                              : m.GroupRole === 'DELEGATE'
                              ? 'bg-cyan-950 text-cyan-300 border-cyan-700'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}>
                            {m.GroupRole === 'MANAGER' ? 'MANAGER (หัวหน้า)' : m.GroupRole === 'DELEGATE' ? 'DELEGATE (ผู้รักษาการ)' : 'USER (พนักงาน)'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="glass-panel p-12 text-center text-slate-500 text-sm">
              กรุณาเลือกแผนกทางด้านซ้ายเพื่อดูและบริหารสมาชิก
            </div>
          )}
        </div>
      </div>

      {/* Edit Group Modal */}
      {editingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-lg p-6 space-y-4 border-indigo-500/40 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <div className="flex items-center space-x-2 text-indigo-400">
                <Building className="w-5 h-5" />
                <h3 className="font-bold text-lg">ตั้งค่าแผนก & ผู้อนุมัติ: {editingGroup.GroupName}</h3>
              </div>
              <button onClick={() => setEditingGroup(null)} className="text-slate-400 hover:text-white p-1">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveGroup} className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">รหัสแผนก (Group Code)</label>
                  <input
                    type="text"
                    value={editingGroup.GroupCode}
                    onChange={(e) => setEditingGroup({ ...editingGroup, GroupCode: e.target.value })}
                    placeholder="GRP-IT"
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-cyan-300 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">ชื่อแผนก (Group Name)</label>
                  <input
                    type="text"
                    value={editingGroup.GroupName}
                    onChange={(e) => setEditingGroup({ ...editingGroup, GroupName: e.target.value })}
                    placeholder="Information Technology"
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100"
                    required
                  />
                </div>
              </div>

              {/* Manager Selection */}
              <div>
                <label className="block text-xs font-semibold text-amber-300 mb-1">Line Manager (ผู้อนุมัติหลักของแผนก)</label>
                <select
                  value={editingGroup.ManagerID || ''}
                  onChange={(e) => setEditingGroup({ ...editingGroup, ManagerID: Number(e.target.value) || undefined })}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-amber-700/60 rounded-lg text-amber-200 font-medium"
                >
                  <option value="">-- กรุณาเลือก Line Manager --</option>
                  {userOptions.map((u) => (
                    <option key={u.UserID} value={u.UserID}>
                      {u.DisplayName} ({u.Email})
                    </option>
                  ))}
                </select>
              </div>

              {/* Delegate Selection */}
              <div>
                <label className="block text-xs font-semibold text-cyan-300 mb-1">Delegate (ผู้รักษาการอนุมัติแทน)</label>
                <select
                  value={editingGroup.DelegateID || ''}
                  onChange={(e) => setEditingGroup({ ...editingGroup, DelegateID: Number(e.target.value) || undefined })}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-cyan-700/60 rounded-lg text-cyan-200 font-medium"
                >
                  <option value="">-- กรุณาเลือก Delegate (ถ้ามี) --</option>
                  {userOptions.map((u) => (
                    <option key={u.UserID} value={u.UserID}>
                      {u.DisplayName} ({u.Email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">คำอธิบายแผนก (Description)</label>
                <textarea
                  value={editingGroup.Description || ''}
                  onChange={(e) => setEditingGroup({ ...editingGroup, Description: e.target.value })}
                  rows={2}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingGroup(null)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-medium text-xs"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={savingGroup}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium text-xs shadow-lg shadow-indigo-900/30 disabled:opacity-50"
                >
                  {savingGroup ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่าแผนก'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {addingMember && selectedGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-md p-6 space-y-4 border-cyan-500/40 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <div className="flex items-center space-x-2 text-cyan-400">
                <UserPlus className="w-5 h-5" />
                <h3 className="font-bold text-lg">เพิ่มสมาชิกเข้าแผนก {selectedGroup.GroupName}</h3>
              </div>
              <button onClick={() => setAddingMember(false)} className="text-slate-400 hover:text-white p-1">
                ✕
              </button>
            </div>

            <form onSubmit={handleAddMember} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">เลือกผู้ใช้งาน</label>
                <select
                  value={newMemberUserId}
                  onChange={(e) => setNewMemberUserId(Number(e.target.value) || '')}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100"
                  required
                >
                  <option value="">-- เลือกผู้ใช้งานจากระบบ --</option>
                  {userOptions.map((u) => (
                    <option key={u.UserID} value={u.UserID}>
                      {u.DisplayName} ({u.Username})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">กำหนดบทบาทในกลุ่ม (Group Role)</label>
                <select
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value as any)}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 font-medium"
                >
                  <option value="USER">USER (พนักงานทั่วไปในแผนก)</option>
                  <option value="MANAGER">MANAGER (หัวหน้าแผนก / ผู้อนุมัติหลัก)</option>
                  <option value="DELEGATE">DELEGATE (ผู้รักษาการแทน / ผู้อนุมัติสำรอง)</option>
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setAddingMember(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-medium text-xs"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={savingGroup}
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-medium text-xs shadow-lg shadow-cyan-900/30 disabled:opacity-50"
                >
                  {savingGroup ? 'กำลังเพิ่ม...' : 'เพิ่มเข้าแผนก'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
