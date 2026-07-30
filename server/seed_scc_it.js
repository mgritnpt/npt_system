const mssql = require('mssql');
require('dotenv').config();

const dbConfig = {
  server: process.env.DB_SERVER || 'localhost',
  port: parseInt(process.env.DB_PORT || '1433'),
  database: process.env.DB_NAME || 'NPTSystemDB',
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD || '*Adm@npt',
  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
};

async function seedSCCITData() {
  console.log('🌱 Seeding Shared Service Center (SCC IT) Organization Data...');
  try {
    const pool = await mssql.connect(dbConfig);

    // 1. Ensure NPT & SCC Business Unit
    let nptRes = await pool.request().query("SELECT UnitID FROM OrgUnits WHERE UnitCode = 'NPT'");
    let nptId = nptRes.recordset[0]?.UnitID;

    if (!nptId) {
      const insNpt = await pool.request().query("INSERT INTO OrgUnits (UnitCode, UnitName, UnitType) OUTPUT INSERTED.UnitID VALUES ('NPT', 'Nippon Paint (Thailand) Co., Ltd.', 'COMPANY')");
      nptId = insNpt.recordset[0].UnitID;
    }

    let sccRes = await pool.request().query("SELECT UnitID FROM OrgUnits WHERE UnitCode = 'NPT-SCC'");
    let sccId = sccRes.recordset[0]?.UnitID;

    if (!sccId) {
      const insScc = await pool.request().query(`INSERT INTO OrgUnits (ParentUnitID, UnitCode, UnitName, UnitType) OUTPUT INSERTED.UnitID VALUES (${nptId}, 'NPT-SCC', 'Shared Service Center (NPT-SCC)', 'BUSINESS_UNIT')`);
      sccId = insScc.recordset[0].UnitID;
    }

    // 2. Department: Information Technology (SCC IT)
    let itDeptRes = await pool.request().query("SELECT UnitID FROM OrgUnits WHERE UnitCode = 'SCC-IT-DEPT'");
    let itDeptId = itDeptRes.recordset[0]?.UnitID;

    if (!itDeptId) {
      const insIt = await pool.request().query(`INSERT INTO OrgUnits (ParentUnitID, UnitCode, UnitName, UnitType) OUTPUT INSERTED.UnitID VALUES (${sccId}, 'SCC-IT-DEPT', 'Information Technology Department (SCC IT)', 'DEPARTMENT')`);
      itDeptId = insIt.recordset[0].UnitID;
    }

    // 3. Sections: PPD Plant IT & BPK Plant IT
    let ppdSectionRes = await pool.request().query("SELECT UnitID FROM OrgUnits WHERE UnitCode = 'SCC-IT-PPD'");
    let ppdSectionId = ppdSectionRes.recordset[0]?.UnitID;

    if (!ppdSectionId) {
      const insPpd = await pool.request().query(`INSERT INTO OrgUnits (ParentUnitID, UnitCode, UnitName, UnitType, PlantName) OUTPUT INSERTED.UnitID VALUES (${itDeptId}, 'SCC-IT-PPD', 'IT Support PPD Plant Section', 'SECTION', 'PPD Plant')`);
      ppdSectionId = insPpd.recordset[0].UnitID;
    }

    let bpkSectionRes = await pool.request().query("SELECT UnitID FROM OrgUnits WHERE UnitCode = 'SCC-IT-BPK'");
    let bpkSectionId = bpkSectionRes.recordset[0]?.UnitID;

    if (!bpkSectionId) {
      const insBpk = await pool.request().query(`INSERT INTO OrgUnits (ParentUnitID, UnitCode, UnitName, UnitType, PlantName) OUTPUT INSERTED.UnitID VALUES (${itDeptId}, 'SCC-IT-BPK', 'IT Support BPK Plant Section', 'SECTION', 'BPK Plant')`);
      bpkSectionId = insBpk.recordset[0].UnitID;
    }

    // 4. Ensure Positions: AGM, Manager, Deputy Mgr, Asst Mgr, Jr Asst Mgr, Special, Specialist, Officer
    const positionDefs = [
      { code: 'AGM', name: 'Assistant General Manager (AGM)', level: 7, category: 'Management' },
      { code: 'MGR', name: 'Manager', level: 6, category: 'Management' },
      { code: 'DEPT_MGR', name: 'Deputy Manager', level: 5, category: 'Management' },
      { code: 'ASST_MGR', name: 'Assistant Manager', level: 4, category: 'Management' },
      { code: 'JR_ASST_MGR', name: 'Junior Assistant Manager', level: 4, category: 'Management' },
      { code: 'SPECIAL', name: 'Special / Senior Specialist', level: 3, category: 'Professional' },
      { code: 'SPECIALIST', name: 'Specialist', level: 2, category: 'Professional' },
      { code: 'OFFICER', name: 'Officer / Staff', level: 1, category: 'Operational' },
    ];

    const posMap = {};
    for (const p of positionDefs) {
      let pRes = await pool.request().query(`SELECT PositionID FROM Positions WHERE PositionCode = '${p.code}'`);
      if (pRes.recordset.length > 0) {
        posMap[p.code] = pRes.recordset[0].PositionID;
      } else {
        let insP = await pool.request().query(`INSERT INTO Positions (PositionCode, PositionName, JobLevel, Category) OUTPUT INSERTED.PositionID VALUES ('${p.code}', '${p.name}', ${p.level}, '${p.category}')`);
        posMap[p.code] = insP.recordset[0].PositionID;
      }
    }

    // 5. Seed Users & Hierarchy (SCC IT Personnel)
    const sccUsers = [
      { username: 'jaroenchai', empCode: 'EMP-030', name: 'Jaroenchai', email: 'jaroenchai@nippon.co.th', pos: 'AGM', unit: itDeptId, manager: null },
      { username: 'pantip', empCode: 'EMP-031', name: 'Pantip', email: 'pantip@nippon.co.th', pos: 'MGR', unit: itDeptId, manager: 'jaroenchai' },
      // PPD Plant Branch
      { username: 'chote', empCode: 'EMP-032', name: 'Chote', email: 'chote@nippon.co.th', pos: 'ASST_MGR', unit: ppdSectionId, manager: 'pantip' },
      { username: 'pongsak', empCode: 'EMP-035', name: 'Pongsak', email: 'pongsak@nippon.co.th', pos: 'JR_ASST_MGR', unit: ppdSectionId, manager: 'chote' },
      { username: 'songkran', empCode: 'EMP-038', name: 'Songkran', email: 'songkran@nippon.co.th', pos: 'SPECIAL', unit: ppdSectionId, manager: 'pongsak' },
      // BPK Plant Branch
      { username: 'pittinunt', empCode: 'EMP-033', name: 'Pittinunt', email: 'pittinunt@nippon.co.th', pos: 'DEPT_MGR', unit: bpkSectionId, manager: 'pantip' },
      { username: 'kridsada', empCode: 'EMP-034', name: 'Kridsada', email: 'kridsada@nippon.co.th', pos: 'JR_ASST_MGR', unit: bpkSectionId, manager: 'pittinunt' },
      { username: 'ratchaneekorn', empCode: 'EMP-036', name: 'Ratchaneekorn', email: 'ratchaneekorn@nippon.co.th', pos: 'JR_ASST_MGR', unit: bpkSectionId, manager: 'pittinunt' },
      { username: 'wanwipa', empCode: 'EMP-039', name: 'Wanwipa', email: 'wanwipa@nippon.co.th', pos: 'SPECIALIST', unit: bpkSectionId, manager: 'ratchaneekorn' },
      { username: 'nirut', empCode: 'EMP-037', name: 'Nirut', email: 'nirut@nippon.co.th', pos: 'OFFICER', unit: bpkSectionId, manager: 'kridsada' },
    ];

    const userMap = {};
    for (const u of sccUsers) {
      let uRes = await pool.request().query(`SELECT UserID FROM Users WHERE Username = '${u.username}'`);
      let uid;
      if (uRes.recordset.length > 0) {
        uid = uRes.recordset[0].UserID;
      } else {
        let insU = await pool.request().query(`
          INSERT INTO Users (Username, PasswordHash, EmployeeCode, FullName, Email, PrimaryUnitID, PositionID, RoleID)
          OUTPUT INSERTED.UserID
          VALUES ('${u.username}', 'admin', '${u.empCode}', '${u.name}', '${u.email}', ${u.unit}, ${posMap[u.pos]}, 2)
        `);
        uid = insU.recordset[0].UserID;
      }
      userMap[u.username] = uid;
    }

    // Update Direct Superior ManagerIDs
    for (const u of sccUsers) {
      if (u.manager && userMap[u.manager]) {
        await pool.request().query(`UPDATE Users SET ManagerID = ${userMap[u.manager]} WHERE UserID = ${userMap[u.username]}`);
      }
    }

    // 6. Assign Unit Managers
    await pool.request().query(`IF NOT EXISTS (SELECT * FROM UnitManagers WHERE UserID = ${userMap['jaroenchai']} AND UnitID = ${itDeptId}) INSERT INTO UnitManagers (UserID, UnitID, RoleInUnit, IsPrimary) VALUES (${userMap['jaroenchai']}, ${itDeptId}, 'HEAD', 1)`);
    await pool.request().query(`IF NOT EXISTS (SELECT * FROM UnitManagers WHERE UserID = ${userMap['pantip']} AND UnitID = ${itDeptId}) INSERT INTO UnitManagers (UserID, UnitID, RoleInUnit, IsPrimary) VALUES (${userMap['pantip']}, ${itDeptId}, 'HEAD', 0)`);
    await pool.request().query(`IF NOT EXISTS (SELECT * FROM UnitManagers WHERE UserID = ${userMap['chote']} AND UnitID = ${ppdSectionId}) INSERT INTO UnitManagers (UserID, UnitID, RoleInUnit, IsPrimary) VALUES (${userMap['chote']}, ${ppdSectionId}, 'HEAD', 1)`);
    await pool.request().query(`IF NOT EXISTS (SELECT * FROM UnitManagers WHERE UserID = ${userMap['pittinunt']} AND UnitID = ${bpkSectionId}) INSERT INTO UnitManagers (UserID, UnitID, RoleInUnit, IsPrimary) VALUES (${userMap['pittinunt']}, ${bpkSectionId}, 'HEAD', 1)`);

    console.log('✅ SCC IT Organization Chart data seeded successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error seeding SCC IT data:', err);
    process.exit(1);
  }
}

seedSCCITData();
