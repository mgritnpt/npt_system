'use client';

import { useState } from 'react';
import { Sliders, Plus, Layers, Database, CheckCircle2, ListFilter, Type, FileText } from 'lucide-react';
import DataTablePagination from '@/components/data-table-pagination';

export default function UDFManagementPage() {
  const [activeTab, setActiveTab] = useState<'UDF_FIELDS' | 'SDF_DROPDOWNS'>('UDF_FIELDS');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Tab 1 State: Custom User Defined Fields (UDF)
  const [customFields, setCustomFields] = useState([
    {
      id: 1,
      moduleCode: 'FOLDER_SHARE',
      tableName: 'FolderShareRequests',
      fieldCode: 'COST_CENTER',
      fieldLabel: 'รหัสศูนย์ต้นทุน (Cost Center)',
      fieldType: 'TEXT',
      isRequired: true,
      displayOrder: 1,
    },
    {
      id: 2,
      moduleCode: 'FOLDER_SHARE',
      tableName: 'FolderShareRequests',
      fieldCode: 'URGENCY',
      fieldLabel: 'ระดับความเร่งด่วนในการขอสิทธิ์',
      fieldType: 'DROPDOWN',
      isRequired: false,
      displayOrder: 2,
    },
    {
      id: 3,
      moduleCode: 'E_PR',
      tableName: 'EPRHeader',
      fieldCode: 'PROJECT_CODE',
      fieldLabel: 'รหัสโครงการ (Project Code)',
      fieldType: 'TEXT',
      isRequired: true,
      displayOrder: 1,
    },
  ]);

  // Tab 2 State: System Defined Fields Dropdown Master Options (SDF)
  const [dropdownOptions, setDropdownOptions] = useState([
    { id: 1, tableName: 'Users', columnName: 'Department', value: 'Information Technology (IT)', text: 'Information Technology (IT)', order: 1 },
    { id: 2, tableName: 'Users', columnName: 'Department', value: 'Finance & Accounting', text: 'Finance & Accounting', order: 2 },
    { id: 3, tableName: 'Users', columnName: 'Title', value: 'Enterprise Infrastructure Specialist', text: 'Enterprise Infrastructure Specialist', order: 1 },
    { id: 4, tableName: 'FolderShareRequests', columnName: 'PermissionLevel', value: 'READ', text: 'Read Only (อ่านอย่างเดียว)', order: 1 },
    { id: 5, tableName: 'FolderShareRequests', columnName: 'PermissionLevel', value: 'MODIFY', text: 'Modify (สร้าง แก้ไข และลบไฟล์)', order: 2 },
    { id: 6, tableName: 'FolderShareRequests', columnName: 'PermissionLevel', value: 'FULL_CONTROL', text: 'Full Control (สิทธิ์สมบูรณ์)', order: 3 },
  ]);

  // Modal / Add state
  const [newField, setNewField] = useState({
    moduleCode: 'FOLDER_SHARE',
    tableName: 'FolderShareRequests',
    fieldCode: '',
    fieldLabel: '',
    fieldType: 'TEXT',
    isRequired: false,
  });

  const [newOption, setNewOption] = useState({
    tableName: 'FolderShareRequests',
    columnName: 'PermissionLevel',
    value: '',
    text: '',
    order: 1,
  });

  const [savedMsg, setSavedMsg] = useState('');

  const handleAddCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newField.fieldCode || !newField.fieldLabel) {
      alert('กรุณากรอก Field Code และ Field Label');
      return;
    }

    setCustomFields([
      ...customFields,
      {
        id: Date.now(),
        ...newField,
        displayOrder: customFields.length + 1,
      },
    ]);

    setNewField({
      moduleCode: 'FOLDER_SHARE',
      tableName: 'FolderShareRequests',
      fieldCode: '',
      fieldLabel: '',
      fieldType: 'TEXT',
      isRequired: false,
    });

    setSavedMsg('เพิ่ม User Defined Field (UDF) ไดนามิกสำเร็จ!');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const handleAddDropdownOption = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOption.value || !newOption.text) {
      alert('กรุณากรอก UDF Value และ UDF Text');
      return;
    }

    setDropdownOptions([
      ...dropdownOptions,
      {
        id: Date.now(),
        ...newOption,
      },
    ]);

    setNewOption({
      tableName: 'FolderShareRequests',
      columnName: 'PermissionLevel',
      value: '',
      text: '',
      order: dropdownOptions.length + 1,
    });

    setSavedMsg('เพิ่ม System Defined Dropdown Option (SDF) สำเร็จ!');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const paginatedCustomFields = customFields.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const paginatedDropdownOptions = dropdownOptions.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-tr from-cyan-500 to-teal-600 p-2.5 rounded-xl text-white shadow-lg shadow-cyan-500/20">
            <Sliders className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-100">การจัดการ System & User Defined Fields (SDF / UDF Engine)</h1>
            <p className="text-sm text-slate-400 mt-1">จัดการตัวเลือกใน Dropdown (System Defined) และสร้างคอลัมน์กำหนดเองแบบ Dynamic (User Defined) โดยไม่ต้องแก้ SQL Schema</p>
          </div>
        </div>
      </div>

      {savedMsg && (
        <div className="bg-emerald-950/50 border border-emerald-700 text-emerald-300 px-4 py-3 rounded-lg flex items-center space-x-2 text-sm animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* Tab Selector */}
      <div className="flex items-center space-x-3 border-b border-slate-800 pb-2">
        <button
          onClick={() => { setActiveTab('UDF_FIELDS'); setCurrentPage(1); }}
          className={`px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center space-x-2 border transition ${
            activeTab === 'UDF_FIELDS'
              ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>1. User Defined Fields (สร้างคอลัมน์ไดนามิก)</span>
        </button>

        <button
          onClick={() => { setActiveTab('SDF_DROPDOWNS'); setCurrentPage(1); }}
          className={`px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center space-x-2 border transition ${
            activeTab === 'SDF_DROPDOWNS'
              ? 'bg-teal-600/20 border-teal-500 text-teal-300'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
          }`}
        >
          <ListFilter className="w-4 h-4" />
          <span>2. System Defined Fields (จัดการตัวเลือก Dropdown Master)</span>
        </button>
      </div>

      {/* TAB 1: User Defined Fields (Dynamic UDF Columns) */}
      {activeTab === 'UDF_FIELDS' && (
        <div className="space-y-6">
          <form onSubmit={handleAddCustomField} className="glass-panel p-6 border-cyan-500/30 space-y-4">
            <h2 className="text-base font-semibold text-slate-200 flex items-center space-x-2 border-b border-slate-700/60 pb-3">
              <Plus className="w-4 h-4 text-cyan-400" />
              <span>สร้าง User Defined Field (UDF Column) ใหม่สำหรับแบบฟอร์ม</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">โมดูลที่ต้องการเพิ่ม</label>
                <select
                  value={newField.moduleCode}
                  onChange={(e) => setNewField({ ...newField, moduleCode: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-slate-200"
                >
                  <option value="FOLDER_SHARE">FOLDER_SHARE (สร้าง Folder Share)</option>
                  <option value="E_PR">E_PR (ขอเปิดใบอนุมัติซื้อ)</option>
                  <option value="BENEFITS">BENEFITS (ขอเบิกสวัสดิการ)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Field Code (รหัสอ้างอิงภาษาอังกฤษ)</label>
                <input
                  type="text"
                  value={newField.fieldCode}
                  onChange={(e) => setNewField({ ...newField, fieldCode: e.target.value.toUpperCase() })}
                  placeholder="เช่น COST_CENTER, URGENCY"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-cyan-300 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Field Label (ชื่อฟิลด์แสดงบน UI)</label>
                <input
                  type="text"
                  value={newField.fieldLabel}
                  onChange={(e) => setNewField({ ...newField, fieldLabel: e.target.value })}
                  placeholder="เช่น รหัสศูนย์ต้นทุน (Cost Center)"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-slate-200"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">ประเภทข้อมูล (Field Type)</label>
                <select
                  value={newField.fieldType}
                  onChange={(e) => setNewField({ ...newField, fieldType: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-slate-200"
                >
                  <option value="TEXT">ข้อความ (TEXT)</option>
                  <option value="NUMBER">ตัวเลข (NUMBER)</option>
                  <option value="DROPDOWN">รายการเลือก (DROPDOWN)</option>
                  <option value="DATE">วันที่ (DATE)</option>
                </select>
              </div>

              <div className="flex items-center space-x-2 pt-6">
                <label className="flex items-center space-x-2 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newField.isRequired}
                    onChange={(e) => setNewField({ ...newField, isRequired: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-900 text-cyan-500 focus:ring-cyan-500"
                  />
                  <span>บังคับกรอก (Required)</span>
                </label>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-medium rounded-lg transition text-xs flex items-center justify-center space-x-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>เพิ่มฟิลด์ UDF ใหม่</span>
                </button>
              </div>
            </div>
          </form>

          {/* Existing UDF Table */}
          <div className="glass-panel overflow-hidden border-slate-800 rounded-xl shadow-2xl">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/90 uppercase font-semibold text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-6 py-3">โมดูล</th>
                  <th className="px-6 py-3">Field Code</th>
                  <th className="px-6 py-3">ชื่อฟิลด์ (Field Label)</th>
                  <th className="px-6 py-3">ประเภทข้อมูล</th>
                  <th className="px-6 py-3">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {paginatedCustomFields.map((field) => (
                  <tr key={field.id} className="hover:bg-slate-800/40 transition">
                    <td className="px-6 py-3 font-semibold text-cyan-400">{field.moduleCode}</td>
                    <td className="px-6 py-3 font-mono text-slate-200">{field.fieldCode}</td>
                    <td className="px-6 py-3 font-medium text-slate-100">{field.fieldLabel}</td>
                    <td className="px-6 py-3">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                        {field.fieldType}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      {field.isRequired ? (
                        <span className="text-amber-400 font-semibold">Required</span>
                      ) : (
                        <span className="text-slate-500">Optional</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <DataTablePagination
              currentPage={currentPage}
              totalItems={customFields.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[10, 25, 50, 100]}
            />
          </div>
        </div>
      )}

      {/* TAB 2: System Defined Fields Dropdown Master Data (SDF) */}
      {activeTab === 'SDF_DROPDOWNS' && (
        <div className="space-y-6">
          <form onSubmit={handleAddDropdownOption} className="glass-panel p-6 border-teal-500/30 space-y-4">
            <h2 className="text-base font-semibold text-slate-200 flex items-center space-x-2 border-b border-slate-700/60 pb-3">
              <Plus className="w-4 h-4 text-teal-400" />
              <span>เพิ่มตัวเลือกตัวแปรใน Dropdown (System Defined Field Option)</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">ตารางอ้างอิง (Table)</label>
                <input
                  type="text"
                  value={newOption.tableName}
                  onChange={(e) => setNewOption({ ...newOption, tableName: e.target.value })}
                  placeholder="FolderShareRequests"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-slate-200"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">คอลัมน์อ้างอิง (Column)</label>
                <input
                  type="text"
                  value={newOption.columnName}
                  onChange={(e) => setNewOption({ ...newOption, columnName: e.target.value })}
                  placeholder="PermissionLevel"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-slate-200"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">UDF Key Value (บันทึกใน DB)</label>
                <input
                  type="text"
                  value={newOption.value}
                  onChange={(e) => setNewOption({ ...newOption, value: e.target.value })}
                  placeholder="เช่น READ, FULL_CONTROL"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-teal-300 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">UDF Text (คำอธิบายใน Dropdown UI)</label>
                <input
                  type="text"
                  value={newOption.text}
                  onChange={(e) => setNewOption({ ...newOption, text: e.target.value })}
                  placeholder="เช่น Read Only (อ่านอย่างเดียว)"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-slate-200"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white font-medium rounded-lg transition text-xs flex items-center space-x-1"
              >
                <Plus className="w-4 h-4" />
                <span>บันทึกตัวเลือก Dropdown ใหม่</span>
              </button>
            </div>
          </form>

          {/* Existing SDF Dropdowns Table */}
          <div className="glass-panel overflow-hidden border-slate-800 rounded-xl shadow-2xl">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/90 uppercase font-semibold text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-6 py-3">Table Name</th>
                  <th className="px-6 py-3">Column Name</th>
                  <th className="px-6 py-3">UDF Value (Key)</th>
                  <th className="px-6 py-3">UDF Text (Display Text)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {paginatedDropdownOptions.map((opt) => (
                  <tr key={opt.id} className="hover:bg-slate-800/40 transition">
                    <td className="px-6 py-3 font-semibold text-teal-400">{opt.tableName}</td>
                    <td className="px-6 py-3 font-mono text-slate-300">{opt.columnName}</td>
                    <td className="px-6 py-3 font-mono font-bold text-cyan-300">{opt.value}</td>
                    <td className="px-6 py-3 text-slate-200">{opt.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <DataTablePagination
              currentPage={currentPage}
              totalItems={dropdownOptions.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[10, 25, 50, 100]}
            />
          </div>
        </div>
      )}
    </div>
  );
}
