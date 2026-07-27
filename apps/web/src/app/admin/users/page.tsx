'use client';

import { useState, useEffect } from 'react';
import { Users, UserCheck, RefreshCw, Mail, Building, Briefcase, CheckCircle2, ShieldCheck, Search, Filter, Loader2, AlertTriangle, Edit, X, Save, Plus } from 'lucide-react';
import DataTablePagination from '@/components/data-table-pagination';

interface UserMaster {
  UserID: number;
  Username: string;
  DisplayName: string;
  Email: string;
  Department: string;
  Title: string;
  IsActive?: boolean;
  LastLogin?: string;
  CreatedDate?: string;
}

interface UdfOption {
  UDFValue: string;
  UDFText: string;
  ColumnName: string;
}

export default function UserMasterPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncSuccessMsg, setSyncSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [users, setUsers] = useState<UserMaster[]>([]);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // System UDF Master Dropdown Lists from dbo.SystemUDFs
  const [departmentOptions, setDepartmentOptions] = useState<string[]>([
    'Information Technology (IT)',
    'Finance & Accounting',
    'Human Resources (HR)',
    'Operations & Logistics',
    'Sales & Marketing',
    'Production & Manufacturing',
  ]);

  const [titleOptions, setTitleOptions] = useState<string[]>([
    'Enterprise Infrastructure Specialist',
    'IT Test Specialist',
    'Domain Administrator',
    'Financial Analyst',
    'HR Officer',
    'Operations Specialist',
    'Staff Member',
  ]);

  // Modal State for Editing User Profile
  const [editingUser, setEditingUser] = useState<UserMaster | null>(null);
  const [savingUser, setSavingUser] = useState(false);

  // Custom Input Toggle if user selects "+ ระบุแผนกใหม่"
  const [isCustomDept, setIsCustomDept] = useState(false);
  const [customDeptInput, setCustomDeptInput] = useState('');

  const [isCustomTitle, setIsCustomTitle] = useState(false);
  const [customTitleInput, setCustomTitleInput] = useState('');

  // Fetch users & SystemUDFs Dropdown Master Options
  async function loadData() {
    setLoading(true);
    try {
      const token = localStorage.getItem('token') || '';
      const headers = { 'Authorization': token ? `Bearer ${token}` : '' };

      // 1. Fetch Users Master
      const usersRes = await fetch('http://localhost:4000/api/admin/users', { headers });
      if (usersRes.ok) {
        const data = await usersRes.json();
        if (Array.isArray(data)) {
          setUsers(data.map((u: any) => ({
            UserID: u.UserID,
            Username: u.Username,
            DisplayName: u.DisplayName || u.Username,
            Email: u.Email || `${u.Username}@npt.local`,
            Department: u.Department || 'Information Technology (IT)',
            Title: u.Title || 'Staff',
            IsActive: u.IsActive !== false,
            LastLogin: u.LastLogin ? new Date(u.LastLogin).toLocaleString('th-TH') : '2026-07-26 14:00',
          })));
        }
      }

      // 2. Fetch System UDF Master Options for Users table
      const udfsRes = await fetch('http://localhost:4000/api/settings/udfs?table=Users', { headers });
      if (udfsRes.ok) {
        const udfsData: UdfOption[] = await udfsRes.json();
        if (Array.isArray(udfsData) && udfsData.length > 0) {
          const depts = udfsData.filter(u => u.ColumnName === 'Department').map(u => u.UDFValue);
          const titles = udfsData.filter(u => u.ColumnName === 'Title').map(u => u.UDFValue);

          if (depts.length > 0) {
            setDepartmentOptions(prev => Array.from(new Set([...prev, ...depts])));
          }
          if (titles.length > 0) {
            setTitleOptions(prev => Array.from(new Set([...prev, ...titles])));
          }
        }
      }
    } catch (err: any) {
      console.warn('Could not load data from API:', err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenEditModal = (user: UserMaster) => {
    setEditingUser(user);
    setIsCustomDept(false);
    setCustomDeptInput('');
    setIsCustomTitle(false);
    setCustomTitleInput('');

    if (user.Department && !departmentOptions.includes(user.Department)) {
      setDepartmentOptions(prev => [...prev, user.Department]);
    }
    if (user.Title && !titleOptions.includes(user.Title)) {
      setTitleOptions(prev => [...prev, user.Title]);
    }
  };

  const handleSyncAD = async () => {
    setSyncing(true);
    setSyncSuccessMsg('');
    setErrorMsg('');

    try {
      const token = localStorage.getItem('token') || '';
      const res = await fetch('http://localhost:4000/api/admin/users/sync', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '' 
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to sync Active Directory users');
      }

      setSyncSuccessMsg(`ซิงค์ข้อมูลผู้ใช้และสร้าง SystemUDFs Dropdown Options จาก Active Directory เรียบร้อย! (${data.message})`);
      await loadData();
      setTimeout(() => setSyncSuccessMsg(''), 4000);
    } catch (err: any) {
      setErrorMsg(`เกิดข้อผิดพลาดในการซิงค์ AD Users: ${err.message}`);
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    setSavingUser(true);
    setErrorMsg('');

    const finalDept = isCustomDept ? customDeptInput.trim() : editingUser.Department;
    const finalTitle = isCustomTitle ? customTitleInput.trim() : editingUser.Title;

    try {
      const token = localStorage.getItem('token') || '';
      const res = await fetch(`http://localhost:4000/api/admin/users/${editingUser.UserID}/edit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          displayName: editingUser.DisplayName,
          email: editingUser.Email,
          department: finalDept,
          title: finalTitle,
          isActive: editingUser.IsActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update user profile');

      setSyncSuccessMsg(`อัปเดตโปรไฟล์และบันทึกค่าลง SystemUDFs Master Data สำเร็จ!`);
      setEditingUser(null);
      await loadData();
      setTimeout(() => setSyncSuccessMsg(''), 4000);
    } catch (err: any) {
      setErrorMsg(`เกิดข้อผิดพลาดในการบันทึกโปรไฟล์: ${err.message}`);
    } finally {
      setSavingUser(false);
    }
  };

  const filteredUsers = users.filter(u =>
    u.DisplayName.toLowerCase().includes(query.toLowerCase()) ||
    u.Username.toLowerCase().includes(query.toLowerCase()) ||
    u.Department.toLowerCase().includes(query.toLowerCase()) ||
    u.Email.toLowerCase().includes(query.toLowerCase())
  );

  // Paginated user slices
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-tr from-blue-500 to-cyan-600 p-2.5 rounded-xl text-white shadow-lg shadow-blue-500/20">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-100">การจัดการข้อมูลผู้ใช้งาน (Users Master & SystemUDFs Dropdown)</h1>
            <p className="text-sm text-slate-400 mt-1">จัดการโปรไฟล์ผู้ใช้ เลือกแผนกและตำแหน่งผ่าน SystemUDFs Dropdown List ที่ดึงจาก AD & MSSQL Master Data</p>
          </div>
        </div>

        <button
          onClick={handleSyncAD}
          disabled={syncing}
          className="px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium rounded-lg shadow-lg shadow-cyan-900/30 transition text-sm flex items-center space-x-2 disabled:opacity-50"
        >
          {syncing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>กำลังซิงค์ AD & SystemUDFs...</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4" />
              <span>ซิงค์ข้อมูลจาก Active Directory (npt.local)</span>
            </>
          )}
        </button>
      </div>

      {syncSuccessMsg && (
        <div className="bg-emerald-950/50 border border-emerald-700 text-emerald-300 px-4 py-3 rounded-lg flex items-center space-x-2 text-sm animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span>{syncSuccessMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-950/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg flex items-center space-x-2 text-sm animate-in fade-in">
          <AlertTriangle className="w-5 h-5 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Search Input Filter */}
      <div className="glass-panel p-4 flex items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCurrentPage(1); // Reset to page 1 on search
            }}
            placeholder="ค้นหาชื่อผู้ใช้, sAMAccountName, แผนก, ตำแหน่ง หรืออีเมล..."
            className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-sm"
          />
        </div>
        <div className="text-xs text-slate-400 font-medium">
          ผู้ใช้งานใน MS SQL Server: <span className="text-cyan-400 font-bold font-mono">{filteredUsers.length}</span> รายการ
        </div>
      </div>

      {/* Users Master Table with Glassmorphism */}
      <div className="glass-panel overflow-hidden border-cyan-500/30 rounded-xl shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-900/90 text-xs uppercase font-semibold text-slate-400 border-b border-slate-700/60">
              <tr>
                <th className="px-6 py-4">sAMAccountName</th>
                <th className="px-6 py-4">ชื่อ - นามสกุล</th>
                <th className="px-6 py-4">อีเมล (Email)</th>
                <th className="px-6 py-4">แผนก (SystemUDF Dept)</th>
                <th className="px-6 py-4">ตำแหน่ง (SystemUDF Title)</th>
                <th className="px-6 py-4 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 text-sm">
                    <Loader2 className="w-6 h-6 animate-spin text-cyan-400 mx-auto mb-2" />
                    <span>กำลังโหลดข้อมูลผู้ใช้งานจาก MS SQL Server...</span>
                  </td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 text-sm">
                    ไม่พบข้อมูลผู้ใช้งานที่ค้นหา
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user) => (
                  <tr key={user.UserID} className="hover:bg-slate-800/40 transition">
                    <td className="px-6 py-4 font-mono font-semibold text-cyan-400 text-xs">
                      npt.local\{user.Username}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-100">{user.DisplayName}</td>
                    <td className="px-6 py-4 text-xs font-mono text-slate-300">
                      <div className="flex items-center space-x-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{user.Email}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-slate-800/80 text-slate-200 border border-slate-700/80">
                        <Building className="w-3 h-3 text-cyan-400 mr-1" />
                        {user.Department}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-slate-800/80 text-slate-200 border border-slate-700/80">
                        <Briefcase className="w-3 h-3 text-emerald-400 mr-1" />
                        {user.Title}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => handleOpenEditModal(user)}
                        className="px-3 py-1 bg-cyan-950/60 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-300 hover:text-white rounded text-xs transition flex items-center space-x-1 mx-auto"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>แก้ไขโปรไฟล์</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Data Table Pagination Controls */}
        <DataTablePagination
          currentPage={currentPage}
          totalItems={filteredUsers.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[10, 25, 50, 100]}
        />
      </div>

      {/* Edit User Profile Modal (SystemUDF Dropdown Selector) */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-lg p-6 space-y-4 border-cyan-500/40 animate-in fade-in zoom-in-95 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <div className="flex items-center space-x-2 text-cyan-400">
                <Edit className="w-5 h-5" />
                <h3 className="font-bold text-lg">แก้ไขโปรไฟล์ผู้ใช้งาน: npt.local\{editingUser.Username}</h3>
              </div>
              <button
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-white p-1 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">ชื่อ - นามสกุล (Display Name)</label>
                <input
                  type="text"
                  value={editingUser.DisplayName}
                  onChange={(e) => setEditingUser({ ...editingUser, DisplayName: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">อีเมลผู้ใช้งาน (Email Address)</label>
                <input
                  type="email"
                  value={editingUser.Email}
                  onChange={(e) => setEditingUser({ ...editingUser, Email: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 font-mono"
                  required
                />
              </div>

              {/* Department SystemUDF Dropdown List */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-semibold text-slate-300">แผนก (SystemUDF Department Dropdown)</label>
                  <button
                    type="button"
                    onClick={() => setIsCustomDept(!isCustomDept)}
                    className="text-[11px] text-cyan-400 hover:underline flex items-center space-x-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{isCustomDept ? 'เลือกจาก UDF Master List' : '+ เพิ่มแผนกใหม่'}</span>
                  </button>
                </div>

                {isCustomDept ? (
                  <input
                    type="text"
                    value={customDeptInput}
                    onChange={(e) => setCustomDeptInput(e.target.value)}
                    placeholder="พิมพ์ชื่อแผนกใหม่..."
                    className="w-full px-3.5 py-2 bg-slate-900 border border-cyan-500 rounded-lg text-cyan-300 font-medium"
                    required
                  />
                ) : (
                  <select
                    value={editingUser.Department}
                    onChange={(e) => setEditingUser({ ...editingUser, Department: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100"
                  >
                    {departmentOptions.map((dept, idx) => (
                      <option key={idx} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Title SystemUDF Dropdown List */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-semibold text-slate-300">ตำแหน่ง (SystemUDF Title Dropdown)</label>
                  <button
                    type="button"
                    onClick={() => setIsCustomTitle(!isCustomTitle)}
                    className="text-[11px] text-emerald-400 hover:underline flex items-center space-x-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{isCustomTitle ? 'เลือกจาก UDF Master List' : '+ เพิ่มตำแหน่งใหม่'}</span>
                  </button>
                </div>

                {isCustomTitle ? (
                  <input
                    type="text"
                    value={customTitleInput}
                    onChange={(e) => setCustomTitleInput(e.target.value)}
                    placeholder="พิมพ์ชื่อตำแหน่งใหม่..."
                    className="w-full px-3.5 py-2 bg-slate-900 border border-emerald-500 rounded-lg text-emerald-300 font-medium"
                    required
                  />
                ) : (
                  <select
                    value={editingUser.Title}
                    onChange={(e) => setEditingUser({ ...editingUser, Title: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100"
                  >
                    {titleOptions.map((t, idx) => (
                      <option key={idx} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="isActiveCheck"
                  checked={editingUser.IsActive !== false}
                  onChange={(e) => setEditingUser({ ...editingUser, IsActive: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-cyan-600 focus:ring-cyan-500"
                />
                <label htmlFor="isActiveCheck" className="text-xs text-slate-300">เปิดใช้งานบัญชีผู้ใช้นี้ (Active Account)</label>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-medium text-xs"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={savingUser}
                  className="px-5 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-lg font-medium text-xs flex items-center space-x-1.5 shadow-lg shadow-cyan-900/30 disabled:opacity-50"
                >
                  {savingUser ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>กำลังบันทึกลง SystemUDFs...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>บันทึกโปรไฟล์ & ซิงค์ UDF Master</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
