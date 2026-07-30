import { Router } from 'express';
import { getDbPool, mssql } from '../db';

const router = Router();

// ============================================================================
// 1. RUNNING NUMBER CONFIGS ENDPOINTS
// ============================================================================

// GET All Running No Configs
router.get('/running-configs', async (req, res) => {
  try {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT ConfigID as id, ModuleCode as moduleCode, PrefixPattern as prefixPattern,
             NumberLength as numberLength, ResetPolicy as resetPolicy, IsActive as isActive
      FROM RunningNoConfigs
      WHERE IsActive = 1
      ORDER BY ConfigID ASC
    `);
    res.json(result.recordset);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST Create or Update Running No Config
router.post('/running-configs', async (req, res) => {
  try {
    const { moduleCode, prefixPattern, numberLength, resetPolicy, createdBy } = req.body;
    const pool = await getDbPool();

    const existing = await pool.request()
      .input('moduleCode', moduleCode)
      .query('SELECT ConfigID FROM RunningNoConfigs WHERE ModuleCode = @moduleCode');

    if (existing.recordset.length > 0) {
      await pool.request()
        .input('moduleCode', moduleCode)
        .input('prefixPattern', prefixPattern)
        .input('numberLength', numberLength || 10)
        .input('resetPolicy', resetPolicy || 'MONTHLY')
        .input('updatedBy', createdBy || 'system')
        .query(`
          UPDATE RunningNoConfigs
          SET PrefixPattern = @prefixPattern, NumberLength = @numberLength, ResetPolicy = @resetPolicy, UpdatedBy = @updatedBy, UpdatedDate = GETDATE()
          WHERE ModuleCode = @moduleCode
        `);
      return res.json({ message: 'Running No Config updated successfully' });
    }

    await pool.request()
      .input('moduleCode', moduleCode)
      .input('prefixPattern', prefixPattern)
      .input('numberLength', numberLength || 10)
      .input('resetPolicy', resetPolicy || 'MONTHLY')
      .input('createdBy', createdBy || 'system')
      .query(`
        INSERT INTO RunningNoConfigs (ModuleCode, PrefixPattern, NumberLength, ResetPolicy, CreatedBy, UpdatedBy)
        VALUES (@moduleCode, @prefixPattern, @numberLength, @resetPolicy, @createdBy, @createdBy)
      `);

    res.status(201).json({ message: 'Running No Config created successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET Generate Running Number Preview
router.get('/running-number/preview/:moduleCode', async (req, res) => {
  try {
    const moduleCode = req.params.moduleCode;
    const pool = await getDbPool();

    const reqExec = pool.request();
    reqExec.input('ModuleCode', moduleCode);
    reqExec.output('GeneratedNo', mssql.NVarChar(50));
    const result = await reqExec.execute('sp_GenerateRunningNo');

    const generatedNo = result.output.GeneratedNo || result.recordset[0]?.GeneratedRunningNo;
    res.json({ moduleCode, generatedNo });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 2. FORM CATEGORIES ENDPOINTS
// ============================================================================

// GET All Form Categories
router.get('/categories', async (req, res) => {
  try {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT CategoryID as id, CategoryCode as code, CategoryName as name,
             Description as description, IconName as iconName, IsActive as isActive
      FROM FormCategories
      WHERE IsActive = 1
      ORDER BY CategoryID ASC
    `);
    res.json(result.recordset);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST Create Form Category
router.post('/categories', async (req, res) => {
  try {
    const { code, name, description, iconName, createdBy } = req.body;
    const pool = await getDbPool();

    const result = await pool.request()
      .input('code', code)
      .input('name', name)
      .input('description', description || null)
      .input('iconName', iconName || 'file-text')
      .input('createdBy', createdBy || 'system')
      .query(`
        INSERT INTO FormCategories (CategoryCode, CategoryName, Description, IconName, CreatedBy, UpdatedBy)
        OUTPUT INSERTED.CategoryID
        VALUES (@code, @name, @description, @iconName, @createdBy, @createdBy)
      `);

    res.status(201).json({ id: result.recordset[0].CategoryID, message: 'Form Category created successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT Update Form Category
router.put('/categories/:id', async (req, res) => {
  try {
    const categoryId = req.params.id;
    const { code, name, description, iconName, updatedBy } = req.body;
    const pool = await getDbPool();

    await pool.request()
      .input('categoryId', categoryId)
      .input('code', code)
      .input('name', name)
      .input('description', description || null)
      .input('iconName', iconName || 'file-text')
      .input('updatedBy', updatedBy || 'system')
      .query(`
        UPDATE FormCategories
        SET CategoryCode = @code, CategoryName = @name, Description = @description, IconName = @iconName, UpdatedBy = @updatedBy, UpdatedDate = GETDATE()
        WHERE CategoryID = @categoryId
      `);

    res.json({ message: 'Form Category updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE Form Category
router.delete('/categories/:id', async (req, res) => {
  try {
    const categoryId = req.params.id;
    const pool = await getDbPool();

    await pool.request()
      .input('categoryId', categoryId)
      .query('UPDATE FormCategories SET IsActive = 0, UpdatedDate = GETDATE() WHERE CategoryID = @categoryId');

    res.json({ message: 'Form Category deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 3. FORM FIELDS ENDPOINTS (DYNAMIC CUSTOM FIELDS)
// ============================================================================

// GET Form Fields by Category ID
router.get('/categories/:categoryId/fields', async (req, res) => {
  try {
    const categoryId = req.params.categoryId;
    const pool = await getDbPool();

    const result = await pool.request()
      .input('categoryId', categoryId)
      .query(`
        SELECT FieldID as id, CategoryID as categoryId, FieldCode as code, FieldLabel as label,
               FieldType as type, Placeholder as placeholder, DefaultValue as defaultValue,
               OptionsJSON as optionsJson, IsRequired as isRequired, SortOrder as sortOrder
        FROM FormFields
        WHERE CategoryID = @categoryId AND IsActive = 1
        ORDER BY SortOrder ASC
      `);

    const fields = result.recordset.map((f: any) => ({
      ...f,
      options: f.optionsJson ? JSON.parse(f.optionsJson) : []
    }));

    res.json(fields);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST Add Form Field to Category
router.post('/fields', async (req, res) => {
  try {
    const { categoryId, code, label, type, placeholder, defaultValue, options, isRequired, sortOrder, createdBy } = req.body;
    const pool = await getDbPool();

    const optionsJson = options && Array.isArray(options) ? JSON.stringify(options) : null;

    const result = await pool.request()
      .input('categoryId', categoryId)
      .input('code', code)
      .input('label', label)
      .input('type', type || 'TEXT')
      .input('placeholder', placeholder || null)
      .input('defaultValue', defaultValue || null)
      .input('optionsJson', optionsJson)
      .input('isRequired', isRequired ? 1 : 0)
      .input('sortOrder', sortOrder || 1)
      .input('createdBy', createdBy || 'system')
      .query(`
        INSERT INTO FormFields (CategoryID, FieldCode, FieldLabel, FieldType, Placeholder, DefaultValue, OptionsJSON, IsRequired, SortOrder, CreatedBy, UpdatedBy)
        OUTPUT INSERTED.FieldID
        VALUES (@categoryId, @code, @label, @type, @placeholder, @defaultValue, @optionsJson, @isRequired, @sortOrder, @createdBy, @createdBy)
      `);

    res.status(201).json({ id: result.recordset[0].FieldID, message: 'Form Field created successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT Update Form Field
router.put('/fields/:id', async (req, res) => {
  try {
    const fieldId = req.params.id;
    const { label, type, placeholder, defaultValue, options, isRequired, sortOrder, updatedBy } = req.body;
    const pool = await getDbPool();

    const optionsJson = options && Array.isArray(options) ? JSON.stringify(options) : null;

    await pool.request()
      .input('fieldId', fieldId)
      .input('label', label)
      .input('type', type || 'TEXT')
      .input('placeholder', placeholder || null)
      .input('defaultValue', defaultValue || null)
      .input('optionsJson', optionsJson)
      .input('isRequired', isRequired ? 1 : 0)
      .input('sortOrder', sortOrder || 1)
      .input('updatedBy', updatedBy || 'system')
      .query(`
        UPDATE FormFields
        SET FieldLabel = @label, FieldType = @type, Placeholder = @placeholder, DefaultValue = @defaultValue,
            OptionsJSON = @optionsJson, IsRequired = @isRequired, SortOrder = @sortOrder, UpdatedBy = @updatedBy, UpdatedDate = GETDATE()
        WHERE FieldID = @fieldId
      `);

    res.json({ message: 'Form Field updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE Form Field
router.delete('/fields/:id', async (req, res) => {
  try {
    const fieldId = req.params.id;
    const pool = await getDbPool();

    await pool.request()
      .input('fieldId', fieldId)
      .query('UPDATE FormFields SET IsActive = 0, UpdatedDate = GETDATE() WHERE FieldID = @fieldId');

    res.json({ message: 'Form Field deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
