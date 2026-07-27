import sql from 'mssql';

const config = {
  user: 'sa',
  password: '*Adm@npt',
  server: 'localhost',
  port: 1433,
  database: 'EnterpriseReqDB',
  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
};

async function seedExactLDAP() {
  try {
    const pool = await sql.connect(config);
    console.log('🔌 Saving Exact GLPI Working LDAP settings into AppSettings table...');

    const settingsPayload = [
      { category: 'LDAP', key: 'LDAP_URL', value: 'ldap://192.168.1.102:389', desc: 'Domain Controller IP & Port' },
      { category: 'LDAP', key: 'LDAP_BASE_DN', value: 'DC=npt,DC=local', desc: 'Base DN' },
      { category: 'LDAP', key: 'LDAP_BIND_USER', value: 'CN=Administrator,CN=Users,DC=npt,DC=local', desc: 'RootDN for non-anonymous bind' },
      { category: 'LDAP', key: 'LDAP_BIND_PASSWORD', value: '*Adm@npt', desc: 'RootDN Password' },
      { category: 'LDAP', key: 'LDAP_LOGIN_FIELD', value: 'samaccountname', desc: 'Login Field' },
      { category: 'LDAP', key: 'LDAP_DOMAIN', value: 'npt.local', desc: 'Domain Name' },
    ];

    for (const item of settingsPayload) {
      await pool.request()
        .input('category', sql.VarChar, item.category)
        .input('key', sql.VarChar, item.key)
        .input('value', sql.NVarChar, item.value)
        .input('desc', sql.NVarChar, item.desc)
        .query(`
          MERGE dbo.AppSettings AS target
          USING (SELECT @key AS ConfigKey) AS source
          ON (target.ConfigKey = source.ConfigKey)
          WHEN MATCHED THEN
            UPDATE SET ConfigValue = @value, Category = @category, Description = @desc, UpdatedBy = 'SYSTEM', UpdatedDate = GETDATE()
          WHEN NOT MATCHED THEN
            INSERT (Category, ConfigKey, ConfigValue, Description, CreatedBy, UpdatedBy)
            VALUES (@category, @key, @value, @desc, 'SYSTEM', 'SYSTEM');
        `);
    }

    console.log('🎉 Successfully saved Exact GLPI LDAP settings (RootDN: CN=Administrator,CN=Users,DC=npt,DC=local) into MSSQL!');
    process.exit(0);
  } catch (err: any) {
    console.error('❌ Error saving exact LDAP settings:', err);
    process.exit(1);
  }
}

seedExactLDAP();
