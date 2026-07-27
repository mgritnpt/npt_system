'use client';

import { useState, useEffect } from 'react';
import { Search, User, Users, Check, Loader2, X, Eye, Info } from 'lucide-react';

export interface SelectedTarget {
  targetType: 'USER' | 'GROUP';
  targetName: string;
  targetDN?: string;
}

interface UserGroupPickerProps {
  selectedTargets: SelectedTarget[];
  onChange: (targets: SelectedTarget[]) => void;
}

export default function UserGroupPicker({ selectedTargets, onChange }: UserGroupPickerProps) {
  const [activeTab, setActiveTab] = useState<'USER' | 'GROUP'>('GROUP');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Modal State for inspecting AD Group Members
  const [inspectingGroup, setInspectingGroup] = useState<string | null>(null);
  const [groupMembers, setGroupMembers] = useState<any[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  useEffect(() => {
    if (!query || query.length < 1) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('token') || '';
        const res = await fetch(`http://localhost:4000/api/targets/search?type=${activeTab}&q=${encodeURIComponent(query)}`, {
          headers: { 'Authorization': token ? `Bearer ${token}` : '' }
        });

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setResults(data.map((item: any) => ({
              name: activeTab === 'USER' ? `${item.displayName} (${item.sAMAccountName})` : item.cn,
              description: activeTab === 'USER' ? item.department || item.mail : item.description || `AD Group ${item.cn}`,
              dn: item.dn || '',
            })));
          } else {
            // Fallback display for quick lab selection
            setResults([
              activeTab === 'USER'
                ? { name: `${query} (${query})`, description: 'AD Domain User', dn: `CN=${query},OU=Users,DC=npt,DC=local` }
                : { name: query, description: `AD Group ${query}`, dn: `CN=${query},OU=Groups,DC=npt,DC=local` }
            ]);
          }
          setIsOpen(true);
        }
      } catch (err) {
        console.error('LDAP Search error:', err);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, activeTab]);

  const addTarget = (targetName: string, targetDN?: string) => {
    const exists = selectedTargets.some(t => t.targetType === activeTab && t.targetName === targetName);
    if (!exists) {
      onChange([...selectedTargets, { targetType: activeTab, targetName, targetDN }]);
    }
    setQuery('');
    setIsOpen(false);
  };

  const removeTarget = (index: number) => {
    const updated = [...selectedTargets];
    updated.splice(index, 1);
    onChange(updated);
  };

  // Inspect Group Members via Live LDAP API
  const inspectMembers = async (groupName: string) => {
    setInspectingGroup(groupName);
    setLoadingMembers(true);
    try {
      const token = localStorage.getItem('token') || '';
      const res = await fetch(`http://localhost:4000/api/targets/group-members?group=${encodeURIComponent(groupName)}`, {
        headers: { 'Authorization': token ? `Bearer ${token}` : '' }
      });

      if (res.ok) {
        const data = await res.json();
        setGroupMembers(data);
      }
    } catch (err) {
      console.error('Error fetching members:', err);
    } finally {
      setLoadingMembers(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Selected Chips Display */}
      {selectedTargets.length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 bg-slate-900/80 border border-slate-800 rounded-lg">
          {selectedTargets.map((item, idx) => (
            <div
              key={idx}
              className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${
                item.targetType === 'USER'
                  ? 'bg-cyan-950/60 border-cyan-700/60 text-cyan-300'
                  : 'bg-indigo-950/60 border-indigo-700/60 text-indigo-300'
              }`}
            >
              {item.targetType === 'USER' ? <User className="w-3.5 h-3.5 text-cyan-400" /> : <Users className="w-3.5 h-3.5 text-indigo-400" />}
              <span>[{item.targetType}] {item.targetName}</span>

              {item.targetType === 'GROUP' && (
                <button
                  type="button"
                  onClick={() => inspectMembers(item.targetName)}
                  title="ดูรายชื่อสมาชิกในกลุ่ม AD Group นี้"
                  className="p-0.5 hover:bg-indigo-800/50 rounded text-indigo-300 hover:text-white transition ml-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => removeTarget(idx)}
                className="p-0.5 hover:bg-slate-700 rounded-full transition ml-1 text-slate-400 hover:text-red-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Multi-Select Input Field & Tab Switch */}
      <div className="space-y-2">
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => setActiveTab('GROUP')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition ${
              activeTab === 'GROUP'
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800'
            }`}
          >
            + เพิ่ม Group (กลุ่ม AD)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('USER')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition ${
              activeTab === 'USER'
                ? 'bg-cyan-600 border-cyan-500 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800'
            }`}
          >
            + เพิ่ม User (รายบุคคล)
          </button>
        </div>

        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            {activeTab === 'USER' ? <User className="w-4 h-4" /> : <Users className="w-4 h-4" />}
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsOpen(true)}
            placeholder={activeTab === 'USER' ? 'พิมพ์ค้นหาชื่อผู้ใช้ AD (User) เช่น it.test, kridsada...' : 'พิมพ์ค้นหาชื่อกลุ่ม AD (Group) เช่น GRP-FINANCE...'}
            className="w-full pl-10 pr-10 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-sm"
          />
          {loading && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
            </div>
          )}
        </div>

        {isOpen && results.length > 0 && (
          <div className="absolute z-20 w-full mt-1 bg-slate-800 border border-slate-700 rounded-lg shadow-2xl max-h-60 overflow-y-auto">
            {results.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => addTarget(item.name, item.dn)}
                className="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-700/80 flex items-center justify-between transition border-b border-slate-700/40 last:border-0"
              >
                <div>
                  <p className="font-medium text-slate-200">{item.name}</p>
                  {item.description && <p className="text-xs text-slate-400">{item.description}</p>}
                </div>
                <span className="text-xs px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                  + เลือก
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* AD Group Members Inspection Modal */}
      {inspectingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-lg p-6 space-y-4 border-indigo-500/40 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <div className="flex items-center space-x-2 text-indigo-400">
                <Users className="w-5 h-5" />
                <h3 className="font-bold text-lg">สมาชิกในกลุ่ม AD Group: {inspectingGroup}</h3>
              </div>
              <button
                onClick={() => setInspectingGroup(null)}
                className="text-slate-400 hover:text-white p-1 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingMembers ? (
              <div className="py-8 flex justify-center items-center space-x-2 text-slate-400 text-sm">
                <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
                <span>กำลังดึงข้อมูลสมาชิกจาก Active Directory LDAP (192.168.1.102)...</span>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-400">ผู้ใช้ทุกคนในกลุ่มนี้จะได้รับสิทธิ์ Folder Share โดยอัตโนมัติ ตาม Active Directory Group Policy:</p>
                <div className="divide-y divide-slate-800 max-h-60 overflow-y-auto bg-slate-900 rounded-lg p-2 border border-slate-800">
                  {groupMembers.map((member, idx) => (
                    <div key={idx} className="py-2 px-3 text-sm flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-slate-200">{member.displayName}</p>
                        <p className="text-xs text-slate-400">{member.mail || member.sAMAccountName}</p>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                        {member.department || 'Active'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setInspectingGroup(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm rounded-lg font-medium"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
