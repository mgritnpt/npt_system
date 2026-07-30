const mssql = require('mssql');
const dbConfig = {
  server: 'localhost',
  port: 1433,
  database: 'NPTSystemDB',
  user: 'sa',
  password: '*Adm@npt',
  options: { encrypt: false, trustServerCertificate: true }
};
async function inspect() {
  await mssql.connect(dbConfig);
  const units = await mssql.query('SELECT UnitID, ParentUnitID, UnitCode, UnitName, UnitType, PlantName FROM OrgUnits WHERE IsActive = 1 ORDER BY UnitID ASC');
  const positions = await mssql.query('SELECT PositionID, PositionCode, PositionName, JobLevel, Category FROM Positions WHERE IsActive = 1 ORDER BY JobLevel DESC');
  const users = await mssql.query('SELECT u.UserID, u.Username, u.EmployeeCode, u.FullName, u.Email, u.PrimaryUnitID, o.UnitName, p.PositionName, p.JobLevel FROM Users u LEFT JOIN OrgUnits o ON u.PrimaryUnitID = o.UnitID LEFT JOIN Positions p ON u.PositionID = p.PositionID WHERE u.IsActive = 1 ORDER BY ISNULL(p.JobLevel, 1) DESC');
  const managers = await mssql.query('SELECT um.AssignmentID, u.FullName, o.UnitName, um.RoleInUnit, um.IsPrimary FROM UnitManagers um JOIN Users u ON um.UserID = u.UserID JOIN OrgUnits o ON um.UnitID = o.UnitID');
  
  console.log('=== ORG UNITS ===');
  console.log(JSON.stringify(units.recordset, null, 2));
  console.log('=== POSITIONS ===');
  console.log(JSON.stringify(positions.recordset, null, 2));
  console.log('=== USERS ===');
  console.log(JSON.stringify(users.recordset, null, 2));
  console.log('=== UNIT MANAGERS ===');
  console.log(JSON.stringify(managers.recordset, null, 2));
  process.exit(0);
}
inspect();
