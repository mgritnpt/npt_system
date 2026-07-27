import { Response } from 'express';
import { RequestWithUser } from '../middlewares/auth.middleware.js';
import { getDbPool } from '../config/database.js';
import sql from 'mssql';

export async function getSettingsController(req: RequestWithUser, res: Response) {
  try {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT SettingID, Category, ConfigKey, ConfigValue, Description, UpdatedDate
      FROM dbo.AppSettings
    `);

    return res.json(result.recordset);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch app settings' });
  }
}

export async function updateSettingController(req: RequestWithUser, res: Response) {
  try {
    const { category, key, value, description } = req.body;
    const username = req.user?.username || 'admin';

    if (!category || !key || value === undefined) {
      return res.status(400).json({ error: 'Category, key, and value are required' });
    }

    const pool = await getDbPool();
    await pool.request()
      .input('category', sql.VarChar, category)
      .input('key', sql.VarChar, key)
      .input('value', sql.NVarChar, value)
      .input('desc', sql.NVarChar, description || '')
      .input('updatedBy', sql.NVarChar, username)
      .query(`
        MERGE dbo.AppSettings AS target
        USING (SELECT @key AS ConfigKey) AS source
        ON (target.ConfigKey = source.ConfigKey)
        WHEN MATCHED THEN
          UPDATE SET ConfigValue = @value, Category = @category, Description = @desc, UpdatedBy = @updatedBy, UpdatedDate = GETDATE()
        WHEN NOT MATCHED THEN
          INSERT (Category, ConfigKey, ConfigValue, Description, CreatedBy, UpdatedBy)
          VALUES (@category, @key, @value, @desc, @updatedBy, @updatedBy);
      `);

    return res.json({ message: `Setting ${key} updated successfully` });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update setting' });
  }
}

// Fetch System Defined Fields Dropdown Master Data (SystemUDFs)
export async function getUdfOptionsController(req: RequestWithUser, res: Response) {
  try {
    const { table, column } = req.query;

    const pool = await getDbPool();
    let query = `
      SELECT UDFID, TableName, ColumnName, UDFValue, UDFText, DisplayOrder, RowPointer
      FROM dbo.SystemUDFs
      WHERE IsActive = 1
    `;

    const request = pool.request();
    if (table) {
      query += ` AND TableName = @tableName`;
      request.input('tableName', sql.VarChar, table as string);
    }
    if (column) {
      query += ` AND ColumnName = @columnName`;
      request.input('columnName', sql.VarChar, column as string);
    }

    query += ` ORDER BY TableName, ColumnName, DisplayOrder ASC`;

    const result = await request.query(query);
    return res.json(result.recordset);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch System UDF dropdown options' });
  }
}

// Add/Update Dropdown Option in SystemUDFs
export async function updateUdfOptionController(req: RequestWithUser, res: Response) {
  try {
    const { tableName, columnName, udfValue, udfText, displayOrder } = req.body;
    const username = req.user?.username || 'admin';

    const pool = await getDbPool();
    await pool.request()
      .input('tableName', sql.VarChar, tableName)
      .input('columnName', sql.VarChar, columnName)
      .input('udfValue', sql.NVarChar, udfValue)
      .input('udfText', sql.NVarChar, udfText)
      .input('displayOrder', sql.Int, displayOrder || 0)
      .input('updatedBy', sql.NVarChar, username)
      .query(`
        MERGE dbo.SystemUDFs AS target
        USING (SELECT @tableName AS TableName, @columnName AS ColumnName, @udfValue AS UDFValue) AS source
        ON (target.TableName = source.TableName AND target.ColumnName = source.ColumnName AND target.UDFValue = source.UDFValue)
        WHEN MATCHED THEN
          UPDATE SET UDFText = @udfText, DisplayOrder = @displayOrder, UpdatedBy = @updatedBy, UpdatedDate = GETDATE()
        WHEN NOT MATCHED THEN
          INSERT (TableName, ColumnName, UDFValue, UDFText, DisplayOrder, CreatedBy, UpdatedBy)
          VALUES (@tableName, @columnName, @udfValue, @udfText, @displayOrder, @updatedBy, @updatedBy);
      `);

    return res.json({ message: 'UDF Dropdown option updated successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update UDF option' });
  }
}

// Fetch Dynamic User Defined Field Definitions (CustomFieldDefinitions)
export async function getCustomFieldDefinitionsController(req: RequestWithUser, res: Response) {
  try {
    const { moduleCode } = req.query;
    const pool = await getDbPool();

    let query = `
      SELECT FieldID, ModuleCode, TableName, FieldCode, FieldLabel, FieldType, UDFLookupKey, IsRequired, DisplayOrder, IsActive, CreatedDate, RowPointer
      FROM dbo.CustomFieldDefinitions
      WHERE IsActive = 1
    `;

    const request = pool.request();
    if (moduleCode) {
      query += ` AND ModuleCode = @moduleCode`;
      request.input('moduleCode', sql.VarChar, moduleCode as string);
    }
    query += ` ORDER BY DisplayOrder ASC`;

    const result = await request.query(query);
    return res.json(result.recordset);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch Custom Field Definitions' });
  }
}

// Add Dynamic User Defined Field Definition
export async function createCustomFieldDefinitionController(req: RequestWithUser, res: Response) {
  try {
    const { moduleCode, tableName, fieldCode, fieldLabel, fieldType, udfLookupKey, isRequired, displayOrder } = req.body;
    const username = req.user?.username || 'admin';

    const pool = await getDbPool();
    await pool.request()
      .input('moduleCode', sql.VarChar, moduleCode)
      .input('tableName', sql.VarChar, tableName)
      .input('fieldCode', sql.VarChar, fieldCode)
      .input('fieldLabel', sql.NVarChar, fieldLabel)
      .input('fieldType', sql.VarChar, fieldType)
      .input('udfLookupKey', sql.VarChar, udfLookupKey || null)
      .input('isRequired', sql.Bit, isRequired ? 1 : 0)
      .input('displayOrder', sql.Int, displayOrder || 0)
      .input('createdBy', sql.NVarChar, username)
      .query(`
        INSERT INTO dbo.CustomFieldDefinitions 
        (ModuleCode, TableName, FieldCode, FieldLabel, FieldType, UDFLookupKey, IsRequired, DisplayOrder, CreatedBy, UpdatedBy)
        VALUES (@moduleCode, @tableName, @fieldCode, @fieldLabel, @fieldType, @udfLookupKey, @isRequired, @displayOrder, @createdBy, @createdBy);
      `);

    return res.json({ message: `Custom field ${fieldCode} created successfully` });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to create Custom Field definition' });
  }
}

// Fetch all Running Number Rules
export async function getNumberingRulesController(req: RequestWithUser, res: Response) {
  try {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT NumberingID, TableName, ColumnName, Prefix, KeyLength, CurrentNo, NextNo, ResetPeriod, Description, UpdatedDate, LastUsedBy
      FROM dbo.SystemNumberings
      ORDER BY TableName, ColumnName
    `);

    return res.json(result.recordset);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch numbering rules' });
  }
}

// Update Running Number Rule
export async function updateNumberingRuleController(req: RequestWithUser, res: Response) {
  try {
    const { tableName, columnName, prefix, keyLength, resetPeriod, description } = req.body;
    const username = req.user?.username || 'admin';

    if (!tableName || !columnName || !prefix || !keyLength) {
      return res.status(400).json({ error: 'tableName, columnName, prefix, and keyLength are required' });
    }

    const pool = await getDbPool();
    await pool.request()
      .input('tableName', sql.VarChar, tableName)
      .input('columnName', sql.VarChar, columnName)
      .input('prefix', sql.VarChar, prefix)
      .input('keyLength', sql.Int, parseInt(keyLength, 10))
      .input('resetPeriod', sql.VarChar, resetPeriod || 'MONTH')
      .input('desc', sql.NVarChar, description || '')
      .input('updatedBy', sql.NVarChar, username)
      .query(`
        MERGE dbo.SystemNumberings AS target
        USING (SELECT @tableName AS TableName, @columnName AS ColumnName) AS source
        ON (target.TableName = source.TableName AND target.ColumnName = source.ColumnName)
        WHEN MATCHED THEN
          UPDATE SET Prefix = @prefix, KeyLength = @keyLength, ResetPeriod = @resetPeriod, Description = @desc, UpdatedBy = @updatedBy, UpdatedDate = GETDATE()
        WHEN NOT MATCHED THEN
          INSERT (TableName, ColumnName, Prefix, KeyLength, ResetPeriod, Description, CreatedBy, UpdatedBy)
          VALUES (@tableName, @columnName, @prefix, @keyLength, @resetPeriod, @desc, @updatedBy, @updatedBy);
      `);

    return res.json({ message: `Numbering rule for ${tableName}.${columnName} updated successfully` });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update numbering rule' });
  }
}
