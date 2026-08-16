'use client';

import { useState, useEffect } from 'react';
import { Database, Server, Mail, Save, CheckCircle2, Hash, RefreshCw, Key, ShieldAlert, Loader2, AlertTriangle, Eye, EyeOff } from 'lucide-react';

export default function SettingsPage() {
  const [ldapConfig, setLdapConfig] = useState({
    server: '192.168.1.102',
    port: '389',
    baseDN: 'DC=npt,DC=local',
    rootDN: 'CN=Administrator,CN=Users,DC=npt,DC=local',
    bindPassword: '*Adm@npt',
    loginField: 'samaccountname',
    domain: 'npt.local',
  });

  const [showPassword, setShowPassword] = useState(false);

  const [dbConfig, setDbConfig] = useState({
    server: '172.12.21.11',
    port: '1433',
    database: 'NPT_App_Dev',
    user: 'NPT\\ittest',
    password: '••••••••••••',
    encrypt: 'false',
  });

  const [smtpConfig, setSmtpConfig] = useState({
    host: 'mail.nipponpaint.co.th',
    port: '25',
    user: '',
    pass: '',
    from: 'noreply-approval@nipponpaint.co.th',
    secure: false,
    notifyEnabled: true,
  });

  // Section 4: Running Number Key Master State
  const [numberingRules, setNumberingRules] = useState([
    {
      id: 1,
      tableName: 'Requests',
      columnName: 'RequestNo',
      prefix: 'REQ-{YYMM}-',
      keyLength: 4,
      currentNo: 0,
      resetPeriod: 'MONTH',
      description: 'รหัสคำร้องสร้าง Folder Share (ดึงปีเดือนอัตโนมัติ เช่น REQ-2607-0001)',
    },
    {
      id: 2,
      tableName: 'FolderShareRequests',
      columnName: 'RequestNo',
      prefix: 'REQ-PER-',
      keyLength: 6,
      currentNo: 0,
      resetPeriod: 'NEVER',
      description: 'รหัสคำร้องสิทธิ์สร้าง Folder แบบ Fixed Prefix (เช่น REQ-PER-000001)',
    },
  ]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch Settings & Running Rules on Mount from MS SQL Server (NPT_App_Dev)
  useEffect(() => {
    async function loadSettings() {
      setLoading(true);
      try {
        const token = localStorage.getItem('token') || '';
        const headers = { 'Authorization': token ? `Bearer ${token}` : '' };

        // Fetch AppSettings from dbo.AppSettings in MSSQL
        const settingsRes = await fetch('http://localhost:4000/api/settings', { headers });
        if (settingsRes.ok) {
          const settingsData = await settingsRes.json();
          if (Array.isArray(settingsData) && settingsData.length > 0) {
            const map: Record<string, string> = {};
            settingsData.forEach((s: any) => {
              map[s.ConfigKey] = s.ConfigValue;
            });

            if (map['LDAP_URL']) {
              const urlParts = map['LDAP_URL'].replace('ldap://', '').split(':');
              setLdapConfig(prev => ({
                ...prev,
                server: urlParts[0] || '192.168.1.102',
                port: urlParts[1] || '389',
              }));
            }
            if (map['LDAP_BASE_DN']) setLdapConfig(prev => ({ ...prev, baseDN: map['LDAP_BASE_DN'] }));
            if (map['LDAP_BIND_USER']) setLdapConfig(prev => ({ ...prev, rootDN: map['LDAP_BIND_USER'] }));
            if (map['LDAP_BIND_PASSWORD']) setLdapConfig(prev => ({ ...prev, bindPassword: map['LDAP_BIND_PASSWORD'] }));
            if (map['LDAP_LOGIN_FIELD']) setLdapConfig(prev => ({ ...prev, loginField: map['LDAP_LOGIN_FIELD'] }));
            if (map['LDAP_DOMAIN']) setLdapConfig(prev => ({ ...prev, domain: map['LDAP_DOMAIN'] }));

            if (map['DB_SERVER']) setDbConfig(prev => ({ ...prev, server: map['DB_SERVER'] }));
            if (map['DB_PORT']) setDbConfig(prev => ({ ...prev, port: map['DB_PORT'] }));
            if (map['DB_NAME']) setDbConfig(prev => ({ ...prev, database: map['DB_NAME'] }));
            if (map['DB_USER']) setDbConfig(prev => ({ ...prev, user: map['DB_USER'] }));

            if (map['SMTP_HOST']) setSmtpConfig(prev => ({ ...prev, host: map['SMTP_HOST'] }));
            if (map['SMTP_PORT']) setSmtpConfig(prev => ({ ...prev, port: map['SMTP_PORT'] }));
            if (map['SMTP_FROM']) setSmtpConfig(prev => ({ ...prev, from: map['SMTP_FROM'] }));
          }
        }

        // Fetch Numbering Rules from dbo.SystemNumberings
        const numberingsRes = await fetch('http://localhost:4000/api/admin/numberings', { headers });
        if (numberingsRes.ok) {
          const numberingsData = await numberingsRes.json();
          if (Array.isArray(numberingsData) && numberingsData.length > 0) {
            setNumberingRules(numberingsData.map((n: any, idx: number) => ({
              id: n.NumberingID || idx + 1,
              tableName: n.TableName,
              columnName: n.ColumnName,
              prefix: n.Prefix,
              keyLength: n.KeyLength,
              currentNo: n.CurrentNo,
              resetPeriod: n.ResetPeriod || 'MONTH',
              description: n.Description || '',
            })));
          }
        }
      } catch (err: any) {
        console.warn('Backend API connection warning, using existing defaults:', err.message);
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setErrorMsg('');

    try {
      const token = localStorage.getItem('token') || '';
      const headers = { 
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : '' 
      };

      const fullLdapUrl = `ldap://${ldapConfig.server}:${ldapConfig.port}`;

      // 1. Save AppSettings to MSSQL dbo.AppSettings
      const settingsPayload = [
        { category: 'LDAP', key: 'LDAP_URL', value: fullLdapUrl, description: 'LDAP Server URL' },
        { category: 'LDAP', key: 'LDAP_BASE_DN', value: ldapConfig.baseDN, description: 'Base DN' },
        { category: 'LDAP', key: 'LDAP_BIND_USER', value: ldapConfig.rootDN, description: 'RootDN for non-anonymous binds' },
        { category: 'LDAP', key: 'LDAP_BIND_PASSWORD', value: ldapConfig.bindPassword, description: 'RootDN Password for binds' },
        { category: 'LDAP', key: 'LDAP_LOGIN_FIELD', value: ldapConfig.loginField, description: 'Login Field' },
        { category: 'LDAP', key: 'LDAP_DOMAIN', value: ldapConfig.domain, description: 'Active Directory Domain Name' },
        { category: 'DATABASE', key: 'DB_SERVER', value: dbConfig.server, description: 'MSSQL DB Server' },
        { category: 'DATABASE', key: 'DB_PORT', value: dbConfig.port, description: 'MSSQL DB Port' },
        { category: 'DATABASE', key: 'DB_NAME', value: dbConfig.database, description: 'MSSQL Database Name' },
        { category: 'DATABASE', key: 'DB_USER', value: dbConfig.user, description: 'MSSQL User' },
        { category: 'SMTP', key: 'SMTP_HOST', value: smtpConfig.host, description: 'SMTP Server Host' },
        { category: 'SMTP', key: 'SMTP_PORT', value: smtpConfig.port, description: 'SMTP Server Port' },
        { category: 'SMTP', key: 'SMTP_FROM', value: smtpConfig.from, description: 'SMTP Sender Email' },
      ];

      for (const setting of settingsPayload) {
        await fetch('http://localhost:4000/api/settings', {
          method: 'POST',
          headers,
          body: JSON.stringify(setting),
        });
      }

      // 2. Save Numbering Rules to MSSQL
      for (const rule of numberingRules) {
        await fetch('http://localhost:4000/api/admin/numberings', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            tableName: rule.tableName,
            columnName: rule.columnName,
            prefix: rule.prefix,
            keyLength: rule.keyLength,
            resetPeriod: rule.resetPeriod,
            description: rule.description,
          }),
        });
      }

      setSaving(false);
      setSavedMsg('บันทึกการตั้งค่า LDAP (NPT Active Directory), MSSQL และ Master Settings ลงตาราง dbo.AppSettings สำเร็จ!');
      setTimeout(() => setSavedMsg(''), 4000);
    } catch (err: any) {
      setSaving(false);
      setErrorMsg(`เกิดข้อผิดพลาดในการบันทึกข้อมูลลงฐานข้อมูล: ${err.message}`);
    }
  };

  // Helper to generate live preview key string
  const generatePreviewKey = (prefix: string, keyLength: number, currentNo: number) => {
    const now = new Date();
    const YYYYMM = now.getFullYear().toString() + String(now.getMonth() + 1).padStart(2, '0');
    const YYMM = now.getFullYear().toString().slice(2) + String(now.getMonth() + 1).padStart(2, '0');
    const YYYY = now.getFullYear().toString();
    const YY = now.getFullYear().toString().slice(2);

    let parsed = prefix
      .replace('{YYYYMM}', YYYYMM)
      .replace('{YYMM}', YYMM)
      .replace('{YYYY}', YYYY)
      .replace('{YY}', YY);

    const paddedNo = String(currentNo + 1).padStart(keyLength, '0');
    return parsed + paddedNo;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="glass-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">ตั้งค่าระบบ (Admin System Settings)</h1>
          <p className="text-sm text-slate-400 mt-1">จัดการการเชื่อมต่อ LDAP / Active Directory Directory, MS SQL Server และ Running Key Master</p>
        </div>

        {loading && (
          <div className="flex items-center space-x-2 text-xs text-cyan-400 font-mono">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>กำลังโหลดการตั้งค่าจาก MSSQL (dbo.AppSettings)...</span>
          </div>
        )}
      </div>

      {savedMsg && (
        <div className="bg-emerald-950/50 border border-emerald-700 text-emerald-300 px-4 py-3 rounded-lg flex items-center space-x-2 text-sm animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span>{savedMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-950/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg flex items-center space-x-2 text-sm animate-in fade-in">
          <AlertTriangle className="w-5 h-5 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: LDAP Directory Config (Matches GLPI Directory Exactly) */}
        <div className="glass-panel p-6 space-y-4 border-cyan-500/30">
          <div className="flex items-center space-x-2 text-cyan-400 border-b border-slate-700/60 pb-3">
            <Server className="w-5 h-5" />
            <h2 className="font-semibold text-lg">1. ตั้งค่า LDAP directory (NPT Active Directory)</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Server (IP Address)</label>
              <input
                type="text"
                value={ldapConfig.server}
                onChange={(e) => setLdapConfig({ ...ldapConfig, server: e.target.value })}
                placeholder="192.168.1.102"
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 font-mono text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Port (default=389)</label>
              <input
                type="text"
                value={ldapConfig.port}
                onChange={(e) => setLdapConfig({ ...ldapConfig, port: e.target.value })}
                placeholder="389"
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 font-mono text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">BaseDN</label>
              <input
                type="text"
                value={ldapConfig.baseDN}
                onChange={(e) => setLdapConfig({ ...ldapConfig, baseDN: e.target.value })}
                placeholder="DC=npt,DC=local"
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 font-mono text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Domain Name</label>
              <input
                type="text"
                value={ldapConfig.domain}
                onChange={(e) => setLdapConfig({ ...ldapConfig, domain: e.target.value })}
                placeholder="npt.local"
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 font-mono text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Login field</label>
              <input
                type="text"
                value={ldapConfig.loginField}
                onChange={(e) => setLdapConfig({ ...ldapConfig, loginField: e.target.value })}
                placeholder="samaccountname"
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-cyan-300 font-mono text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">RootDN (for non anonymous binds)</label>
              <input
                type="text"
                value={ldapConfig.rootDN}
                onChange={(e) => setLdapConfig({ ...ldapConfig, rootDN: e.target.value })}
                placeholder="CN=Administrator,CN=Users,DC=npt,DC=local"
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-amber-300 font-mono text-xs"
                required
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">RootDN Password (รหัสผ่าน RootDN)</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={ldapConfig.bindPassword}
                  onChange={(e) => setLdapConfig({ ...ldapConfig, bindPassword: e.target.value })}
                  placeholder="*Adm@npt"
                  className="w-full px-3.5 py-2 pr-10 bg-slate-900 border border-slate-700 rounded-lg text-amber-200 font-mono text-xs"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: MSSQL Config */}
        <div className="glass-panel p-6 space-y-4 border-blue-500/30">
          <div className="flex items-center space-x-2 text-blue-400 border-b border-slate-700/60 pb-3">
            <Database className="w-5 h-5" />
            <h2 className="font-semibold text-lg">2. ตั้งค่า MS SQL Server (MSSQL Database)</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">DB Host / IP Address</label>
              <input
                type="text"
                value={dbConfig.server}
                onChange={(e) => setDbConfig({ ...dbConfig, server: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 font-mono text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Database Name</label>
              <input
                type="text"
                value={dbConfig.database}
                onChange={(e) => setDbConfig({ ...dbConfig, database: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 font-mono text-xs"
                required
              />
            </div>
          </div>
        </div>

        {/* Section 3: SMTP Config */}
        <div className="glass-panel p-6 space-y-4 border-emerald-500/30">
          <div className="flex items-center justify-between border-b border-slate-700/60 pb-3">
            <div className="flex items-center space-x-2 text-emerald-400">
              <Mail className="w-5 h-5" />
              <h2 className="font-semibold text-lg">3. ตั้งค่าระบบส่งอีเมลแจ้งเตือน (SMTP Port 25)</h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">SMTP Server Host</label>
              <input
                type="text"
                value={smtpConfig.host}
                onChange={(e) => setSmtpConfig({ ...smtpConfig, host: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Sender Email</label>
              <input
                type="email"
                value={smtpConfig.from}
                onChange={(e) => setSmtpConfig({ ...smtpConfig, from: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 font-mono text-xs"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Running Key Master Configuration Engine */}
        <div className="glass-panel p-6 space-y-4 border-amber-500/30">
          <div className="flex items-center justify-between border-b border-slate-700/60 pb-3">
            <div className="flex items-center space-x-2 text-amber-400">
              <Hash className="w-5 h-5" />
              <h2 className="font-semibold text-lg">4. ตั้งค่ารูปแบบ Running Key Master (Running Number Rules)</h2>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800 font-mono">
              sp_GetNextRunningNumber
            </span>
          </div>

          <p className="text-xs text-slate-400">
            กำหนด Prefix รูปแบบรหัสของแต่ละโมดูล รองรับตัวแปรดึงวันที่อัตโนมัติ: <code className="text-amber-300 font-mono">{'{YYYYMM}'}</code>, <code className="text-amber-300 font-mono">{'{YYMM}'}</code>, <code className="text-amber-300 font-mono">{'{YYYY}'}</code>, <code className="text-amber-300 font-mono">{'{YY}'}</code> หรือ Prefix คงที่ เช่น <code className="text-amber-300 font-mono">REQ-PER-</code>
          </p>

          <div className="space-y-4">
            {numberingRules.map((rule, idx) => (
              <div key={rule.id} className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-xs">
                  <div className="flex items-center space-x-2 font-mono font-bold text-amber-400">
                    <Key className="w-3.5 h-3.5" />
                    <span>{rule.tableName}.{rule.columnName}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-slate-400 text-[11px]">ตัวอย่างเลขถัดไปที่จะออก (Live Preview):</span>
                    <span className="font-mono text-xs font-bold text-emerald-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {generatePreviewKey(rule.prefix, rule.keyLength, rule.currentNo)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-400 mb-1 font-medium">รูปแบบ Prefix Pattern</label>
                    <input
                      type="text"
                      value={rule.prefix}
                      onChange={(e) => {
                        const updated = [...numberingRules];
                        updated[idx].prefix = e.target.value;
                        setNumberingRules(updated);
                      }}
                      placeholder="REQ-PER- หรือ REQ-{YYMM}-"
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded font-mono text-amber-300"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1 font-medium">ความยาวตัวเลข (Key Length)</label>
                    <input
                      type="number"
                      value={rule.keyLength}
                      onChange={(e) => {
                        const updated = [...numberingRules];
                        updated[idx].keyLength = parseInt(e.target.value, 10) || 4;
                        setNumberingRules(updated);
                      }}
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded font-mono text-slate-200 text-center"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1 font-medium">รอบการรีเซ็ตเลข (Reset Period)</label>
                    <select
                      value={rule.resetPeriod}
                      onChange={(e) => {
                        const updated = [...numberingRules];
                        updated[idx].resetPeriod = e.target.value;
                        setNumberingRules(updated);
                      }}
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded text-slate-200"
                    >
                      <option value="MONTH">รีเซ็ตทุกเดือน (MONTH)</option>
                      <option value="YEAR">รีเซ็ตทุกปี (YEAR)</option>
                      <option value="NEVER">ไม่รีเซ็ต รันรวด (NEVER)</option>
                    </select>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 italic">{rule.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-medium rounded-lg shadow-lg shadow-amber-900/30 transition flex items-center space-x-2 text-sm disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>กำลังบันทึกลง MSSQL...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>บันทึกการตั้งค่าทั้งหมดลงฐานข้อมูล (Save Settings)</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
