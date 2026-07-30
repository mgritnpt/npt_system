-- ============================================================================
-- NPT System Database Initialization Script (MSSQL / Azure SQL Edge)
-- Architecture: 4 Pillar Enterprise Standard with Mandatory 5 Audit Columns
-- Rules: CreatedDate, CreatedBy, UpdatedDate, UpdatedBy, RowPointer on ALL tables
-- Running No: 2-Table 1-Stored Procedure Automatic Generator Architecture
-- ============================================================================

IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'NPTSystemDB')
BEGIN
    CREATE DATABASE NPTSystemDB;
END;
GO

USE NPTSystemDB;
GO

-- 1. DROP ALL FOREIGN KEY CONSTRAINTS DYNAMICALLY BEFORE DROPPING TABLES
DECLARE @Sql NVARCHAR(MAX) = '';
SELECT @Sql += 'ALTER TABLE [' + sys.schemas.name + '].[' + sys.objects.name + '] DROP CONSTRAINT [' + sys.foreign_keys.name + '];' + CHAR(13)
FROM sys.foreign_keys
INNER JOIN sys.objects ON sys.foreign_keys.parent_object_id = sys.objects.object_id
INNER JOIN sys.schemas ON sys.objects.schema_id = sys.schemas.schema_id;
EXEC sp_executesql @Sql;
GO

-- DROP TABLES IN CLEAN ORDER
IF OBJECT_ID('dbo.RequestApprovalSnapshots', 'U') IS NOT NULL DROP TABLE dbo.RequestApprovalSnapshots;
IF OBJECT_ID('dbo.RequestValues', 'U') IS NOT NULL DROP TABLE dbo.RequestValues;
IF OBJECT_ID('dbo.RequestHeaders', 'U') IS NOT NULL DROP TABLE dbo.RequestHeaders;
IF OBJECT_ID('dbo.FormFields', 'U') IS NOT NULL DROP TABLE dbo.FormFields;
IF OBJECT_ID('dbo.FormCategories', 'U') IS NOT NULL DROP TABLE dbo.FormCategories;
IF OBJECT_ID('dbo.RunningNoTrackers', 'U') IS NOT NULL DROP TABLE dbo.RunningNoTrackers;
IF OBJECT_ID('dbo.RunningNoConfigs', 'U') IS NOT NULL DROP TABLE dbo.RunningNoConfigs;
IF OBJECT_ID('dbo.Delegations', 'U') IS NOT NULL DROP TABLE dbo.Delegations;
IF OBJECT_ID('dbo.ApprovalRuleSteps', 'U') IS NOT NULL DROP TABLE dbo.ApprovalRuleSteps;
IF OBJECT_ID('dbo.ApprovalRules', 'U') IS NOT NULL DROP TABLE dbo.ApprovalRules;
IF OBJECT_ID('dbo.AuditLogs', 'U') IS NOT NULL DROP TABLE dbo.AuditLogs;
IF OBJECT_ID('dbo.UnitManagers', 'U') IS NOT NULL DROP TABLE dbo.UnitManagers;
IF OBJECT_ID('dbo.Users', 'U') IS NOT NULL DROP TABLE dbo.Users;
IF OBJECT_ID('dbo.RolePermissions', 'U') IS NOT NULL DROP TABLE dbo.RolePermissions;
IF OBJECT_ID('dbo.Roles', 'U') IS NOT NULL DROP TABLE dbo.Roles;
IF OBJECT_ID('dbo.Positions', 'U') IS NOT NULL DROP TABLE dbo.Positions;
IF OBJECT_ID('dbo.OrgUnits', 'U') IS NOT NULL DROP TABLE dbo.OrgUnits;
IF OBJECT_ID('dbo.sp_GenerateRunningNo', 'P') IS NOT NULL DROP PROCEDURE dbo.sp_GenerateRunningNo;
GO

-- ----------------------------------------------------------------------------
-- 2. TABLE 1: RunningNoConfigs (ตารางเก็บ Config การออกเลขรันนิ่ง)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.RunningNoConfigs (
    ConfigID INT IDENTITY(1,1) PRIMARY KEY,
    ModuleCode NVARCHAR(100) NOT NULL UNIQUE, -- e.g. 'REQUEST', 'IT_ACCESS'
    PrefixPattern NVARCHAR(50) NOT NULL,     -- e.g. 'REQ{YY}{MM}-'
    NumberLength INT NOT NULL DEFAULT 10,     -- e.g. Total length 10 or Seq length
    ResetPolicy NVARCHAR(20) NOT NULL DEFAULT 'MONTHLY', -- 'DAILY', 'MONTHLY', 'YEARLY', 'NEVER'
    IsActive BIT NOT NULL DEFAULT 1,

    -- Mandatory 5 Audit Columns
    CreatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    CreatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    UpdatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    UpdatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    RowPointer UNIQUEIDENTIFIER DEFAULT NEWID() NOT NULL UNIQUE
);
GO

-- ----------------------------------------------------------------------------
-- 3. TABLE 2: RunningNoTrackers (ตารางเก็บ RunningNo ล่าสุด 1 รูปแบบ : 1 Rows)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.RunningNoTrackers (
    TrackerID INT IDENTITY(1,1) PRIMARY KEY,
    ModuleCode NVARCHAR(100) NOT NULL,
    PrefixValue NVARCHAR(50) NOT NULL,  -- e.g. 'REQ2607-'
    LastSeqNo INT NOT NULL DEFAULT 0,
    LastGeneratedNo NVARCHAR(50) NOT NULL,

    -- Mandatory 5 Audit Columns
    CreatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    CreatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    UpdatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    UpdatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    RowPointer UNIQUEIDENTIFIER DEFAULT NEWID() NOT NULL UNIQUE,

    CONSTRAINT UQ_Module_Prefix UNIQUE (ModuleCode, PrefixValue)
);
GO

-- ----------------------------------------------------------------------------
-- 4. STORED PROCEDURE: sp_GenerateRunningNo (Generate Running Number)
-- ----------------------------------------------------------------------------
CREATE PROCEDURE dbo.sp_GenerateRunningNo
    @ModuleCode NVARCHAR(100),
    @OverridePrefix NVARCHAR(50) = NULL,
    @OverrideLength INT = NULL,
    @GeneratedNo NVARCHAR(50) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @PrefixPattern NVARCHAR(50);
    DECLARE @NumberLength INT;
    DECLARE @CalculatedPrefix NVARCHAR(50);
    DECLARE @NextSeqNo INT;
    DECLARE @SeqLength INT;
    DECLARE @SeqStr NVARCHAR(20);
    DECLARE @YY NVARCHAR(4) = RIGHT(CAST(YEAR(GETDATE()) AS NVARCHAR(4)), 2);
    DECLARE @MM NVARCHAR(2) = RIGHT('0' + CAST(MONTH(GETDATE()) AS NVARCHAR(2)), 2);
    DECLARE @DD NVARCHAR(2) = RIGHT('0' + CAST(DAY(GETDATE()) AS NVARCHAR(2)), 2);

    -- 1. Read Config for Module
    SELECT @PrefixPattern = ISNULL(@OverridePrefix, PrefixPattern),
           @NumberLength = ISNULL(@OverrideLength, NumberLength)
    FROM dbo.RunningNoConfigs
    WHERE ModuleCode = @ModuleCode AND IsActive = 1;

    IF @PrefixPattern IS NULL
    BEGIN
        SET @PrefixPattern = 'REQ{YY}{MM}-';
        SET @NumberLength = 10;
    END

    -- Replace Dynamic Tokens
    SET @CalculatedPrefix = REPLACE(REPLACE(REPLACE(@PrefixPattern, '{YY}', @YY), '{MM}', @MM), '{DD}', @DD);

    -- Calculate padding length for sequence number
    SET @SeqLength = @NumberLength - LEN(@CalculatedPrefix);
    IF @SeqLength < 3 SET @SeqLength = 3;

    -- 2. Atomic Increment on RunningNoTrackers (1 รูปแบบ : 1 Rows)
    BEGIN TRANSACTION;

    IF NOT EXISTS (SELECT 1 FROM dbo.RunningNoTrackers WHERE ModuleCode = @ModuleCode AND PrefixValue = @CalculatedPrefix)
    BEGIN
        INSERT INTO dbo.RunningNoTrackers (ModuleCode, PrefixValue, LastSeqNo, LastGeneratedNo, CreatedBy, UpdatedBy)
        VALUES (@ModuleCode, @CalculatedPrefix, 0, '', 'system', 'system');
    END

    UPDATE dbo.RunningNoTrackers
    SET LastSeqNo = LastSeqNo + 1,
        @NextSeqNo = LastSeqNo + 1,
        UpdatedDate = GETDATE(),
        UpdatedBy = 'system'
    WHERE ModuleCode = @ModuleCode AND PrefixValue = @CalculatedPrefix;

    -- Format sequence string with zero padding
    SET @SeqStr = RIGHT(REPLICATE('0', @SeqLength) + CAST(@NextSeqNo AS NVARCHAR(20)), @SeqLength);
    SET @GeneratedNo = @CalculatedPrefix + @SeqStr;

    UPDATE dbo.RunningNoTrackers
    SET LastGeneratedNo = @GeneratedNo
    WHERE ModuleCode = @ModuleCode AND PrefixValue = @CalculatedPrefix;

    COMMIT TRANSACTION;

    SELECT @GeneratedNo AS GeneratedRunningNo;
END;
GO

-- ----------------------------------------------------------------------------
-- 5. OrgUnits Table (บริษัท / BU / Division / Department / Section / Plant)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.OrgUnits (
    UnitID INT IDENTITY(1,1) PRIMARY KEY,
    ParentUnitID INT NULL FOREIGN KEY REFERENCES dbo.OrgUnits(UnitID),
    UnitCode NVARCHAR(50) NOT NULL UNIQUE,
    UnitName NVARCHAR(200) NOT NULL,
    UnitType NVARCHAR(50) NOT NULL DEFAULT 'DEPARTMENT', -- COMPANY, BUSINESS_UNIT, DIVISION, DEPARTMENT, SECTION, PLANT
    PlantName NVARCHAR(100) NULL,
    IsActive BIT NOT NULL DEFAULT 1,

    -- Mandatory 5 Audit Columns
    CreatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    CreatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    UpdatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    UpdatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    RowPointer UNIQUEIDENTIFIER DEFAULT NEWID() NOT NULL UNIQUE
);
GO

-- ----------------------------------------------------------------------------
-- 6. Positions Table (ลำดับยศตำแหน่งงาน / Job Levels)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.Positions (
    PositionID INT IDENTITY(1,1) PRIMARY KEY,
    ParentPositionID INT NULL FOREIGN KEY REFERENCES dbo.Positions(PositionID),
    PositionCode NVARCHAR(50) NOT NULL UNIQUE,
    PositionName NVARCHAR(100) NOT NULL,
    JobLevel INT NOT NULL DEFAULT 1, -- Higher value = higher rank e.g. President=8, VP=7, GM=6, AGM=5, MGR=4
    Category NVARCHAR(50) NOT NULL DEFAULT 'Management',
    IsActive BIT NOT NULL DEFAULT 1,

    -- Mandatory 5 Audit Columns
    CreatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    CreatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    UpdatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    UpdatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    RowPointer UNIQUEIDENTIFIER DEFAULT NEWID() NOT NULL UNIQUE
);
GO

-- ----------------------------------------------------------------------------
-- 7. Roles Table
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.Roles (
    RoleID INT IDENTITY(1,1) PRIMARY KEY,
    RoleCode NVARCHAR(50) NOT NULL UNIQUE,
    RoleName NVARCHAR(100) NOT NULL,
    Description NVARCHAR(255) NULL,
    IsActive BIT NOT NULL DEFAULT 1,

    -- Mandatory 5 Audit Columns
    CreatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    CreatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    UpdatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    UpdatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    RowPointer UNIQUEIDENTIFIER DEFAULT NEWID() NOT NULL UNIQUE
);
GO

-- ----------------------------------------------------------------------------
-- 8. Users Table
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.Users (
    UserID INT IDENTITY(1,1) PRIMARY KEY,
    Username NVARCHAR(50) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(255) NOT NULL,
    EmployeeCode NVARCHAR(50) NULL UNIQUE,
    FullName NVARCHAR(150) NOT NULL,
    Email NVARCHAR(150) NULL,
    PrimaryUnitID INT NULL FOREIGN KEY REFERENCES dbo.OrgUnits(UnitID),
    PositionID INT NULL FOREIGN KEY REFERENCES dbo.Positions(PositionID),
    RoleID INT NOT NULL FOREIGN KEY REFERENCES dbo.Roles(RoleID),
    ManagerID INT NULL FOREIGN KEY REFERENCES dbo.Users(UserID),
    IsActive BIT NOT NULL DEFAULT 1,

    -- Mandatory 5 Audit Columns
    CreatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    CreatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    UpdatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    UpdatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    RowPointer UNIQUEIDENTIFIER DEFAULT NEWID() NOT NULL UNIQUE
);
GO

-- ----------------------------------------------------------------------------
-- 9. UnitManagers Table (Multi-Unit Management Matrix)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.UnitManagers (
    AssignmentID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserID),
    UnitID INT NOT NULL FOREIGN KEY REFERENCES dbo.OrgUnits(UnitID),
    RoleInUnit NVARCHAR(50) NOT NULL DEFAULT 'HEAD', -- HEAD, DEPUTY, ACTING, ADVISOR
    IsPrimary BIT NOT NULL DEFAULT 1,

    -- Mandatory 5 Audit Columns
    CreatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    CreatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    UpdatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    UpdatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    RowPointer UNIQUEIDENTIFIER DEFAULT NEWID() NOT NULL UNIQUE,

    CONSTRAINT UQ_User_Unit UNIQUE (UserID, UnitID)
);
GO

-- ----------------------------------------------------------------------------
-- 10. FormCategories Table (หมวดหมู่แบบฟอร์มคำขออนุมัติ)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.FormCategories (
    CategoryID INT IDENTITY(1,1) PRIMARY KEY,
    CategoryCode NVARCHAR(50) NOT NULL UNIQUE, -- e.g. 'IT_ACCESS', 'EQUIPMENT'
    CategoryName NVARCHAR(200) NOT NULL,
    Description NVARCHAR(500) NULL,
    IconName NVARCHAR(50) NULL DEFAULT 'file-text',
    IsActive BIT NOT NULL DEFAULT 1,

    -- Mandatory 5 Audit Columns
    CreatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    CreatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    UpdatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    UpdatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    RowPointer UNIQUEIDENTIFIER DEFAULT NEWID() NOT NULL UNIQUE
);
GO

-- ----------------------------------------------------------------------------
-- 11. FormFields Table (ฟิลด์ข้อมูล Dynamic Custom Fields Engine)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.FormFields (
    FieldID INT IDENTITY(1,1) PRIMARY KEY,
    CategoryID INT NOT NULL FOREIGN KEY REFERENCES dbo.FormCategories(CategoryID),
    FieldCode NVARCHAR(50) NOT NULL,
    FieldLabel NVARCHAR(150) NOT NULL,
    FieldType NVARCHAR(50) NOT NULL DEFAULT 'TEXT', -- TEXT, TEXTAREA, NUMBER, DATE, SELECT, CHECKBOX, RADIO, FILE
    Placeholder NVARCHAR(200) NULL,
    DefaultValue NVARCHAR(500) NULL,
    OptionsJSON NVARCHAR(MAX) NULL, -- JSON Array e.g. ["Option A", "Option B"]
    IsRequired BIT NOT NULL DEFAULT 0,
    SortOrder INT NOT NULL DEFAULT 1,
    IsActive BIT NOT NULL DEFAULT 1,

    -- Mandatory 5 Audit Columns
    CreatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    CreatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    UpdatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    UpdatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    RowPointer UNIQUEIDENTIFIER DEFAULT NEWID() NOT NULL UNIQUE,

    CONSTRAINT UQ_Category_FieldCode UNIQUE (CategoryID, FieldCode)
);
GO

-- ----------------------------------------------------------------------------
-- 12. RequestHeaders Table (หัวข้อคำขออนุมัติ)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.RequestHeaders (
    RequestID INT IDENTITY(1,1) PRIMARY KEY,
    RequestNo NVARCHAR(50) NOT NULL UNIQUE, -- e.g. REQ2607-001
    CategoryID INT NOT NULL FOREIGN KEY REFERENCES dbo.FormCategories(CategoryID),
    RequesterID INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserID),
    UnitID INT NOT NULL FOREIGN KEY REFERENCES dbo.OrgUnits(UnitID),
    Subject NVARCHAR(250) NOT NULL,
    Status NVARCHAR(50) NOT NULL DEFAULT 'PENDING_APPROVAL', -- DRAFT, PENDING_APPROVAL, APPROVED, REJECTED, CANCELLED
    CurrentStepNo INT NOT NULL DEFAULT 1,

    -- Mandatory 5 Audit Columns
    CreatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    CreatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    UpdatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    UpdatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    RowPointer UNIQUEIDENTIFIER DEFAULT NEWID() NOT NULL UNIQUE
);
GO

-- ----------------------------------------------------------------------------
-- 13. RequestValues Table (ค่าฟิลด์คำขออนุมัติ)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.RequestValues (
    ValueID INT IDENTITY(1,1) PRIMARY KEY,
    RequestID INT NOT NULL FOREIGN KEY REFERENCES dbo.RequestHeaders(RequestID),
    FieldID INT NOT NULL FOREIGN KEY REFERENCES dbo.FormFields(FieldID),
    FieldValue NVARCHAR(MAX) NULL,

    -- Mandatory 5 Audit Columns
    CreatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    CreatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    UpdatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    UpdatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    RowPointer UNIQUEIDENTIFIER DEFAULT NEWID() NOT NULL UNIQUE,

    CONSTRAINT UQ_Request_Field UNIQUE (RequestID, FieldID)
);
GO

-- ----------------------------------------------------------------------------
-- 14. RequestApprovalSnapshots Table (Snapshot สายอนุมัติ ณ วันที่ยื่นคำขอ)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.RequestApprovalSnapshots (
    SnapshotID INT IDENTITY(1,1) PRIMARY KEY,
    RequestID INT NOT NULL FOREIGN KEY REFERENCES dbo.RequestHeaders(RequestID),
    StepNo INT NOT NULL,
    ApproverID INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserID),
    ApproverPositionName NVARCHAR(100) NULL,
    ApproverUnitName NVARCHAR(200) NULL,
    ApprovalStatus NVARCHAR(50) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED, SKIPPED
    Comment NVARCHAR(500) NULL,
    ActionDate DATETIME NULL,

    -- Mandatory 5 Audit Columns
    CreatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    CreatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    UpdatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    UpdatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    RowPointer UNIQUEIDENTIFIER DEFAULT NEWID() NOT NULL UNIQUE
);
GO

-- ----------------------------------------------------------------------------
-- 15. Delegations Table (การมอบหมายผู้รักษาการแทน)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.Delegations (
    DelegationID INT IDENTITY(1,1) PRIMARY KEY,
    DelegateFromUserID INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserID),
    DelegateToUserID INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserID),
    StartDate DATETIME NOT NULL,
    EndDate DATETIME NOT NULL,
    Reason NVARCHAR(255) NULL,
    IsActive BIT NOT NULL DEFAULT 1,

    -- Mandatory 5 Audit Columns
    CreatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    CreatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    UpdatedDate DATETIME DEFAULT GETDATE() NOT NULL,
    UpdatedBy NVARCHAR(100) DEFAULT 'system' NOT NULL,
    RowPointer UNIQUEIDENTIFIER DEFAULT NEWID() NOT NULL UNIQUE
);
GO

-- ----------------------------------------------------------------------------
-- SEED INITIAL SYSTEM DATA
-- ----------------------------------------------------------------------------

-- RunningNo Config Seed
INSERT INTO dbo.RunningNoConfigs (ModuleCode, PrefixPattern, NumberLength, ResetPolicy, CreatedBy, UpdatedBy)
VALUES ('REQUEST', 'REQ{YY}{MM}-', 10, 'MONTHLY', 'system', 'system');

-- Roles Seed
INSERT INTO dbo.Roles (RoleCode, RoleName, Description, CreatedBy, UpdatedBy) VALUES
('ADMIN', 'Administrator', 'System Super Administrator', 'system', 'system'),
('USER', 'General User', 'Standard System User', 'system', 'system');

-- Base Company & Positions Seed
INSERT INTO dbo.OrgUnits (UnitCode, UnitName, UnitType, CreatedBy, UpdatedBy) VALUES
('NPT', 'Nippon Paint (Thailand) Co., Ltd.', 'COMPANY', 'system', 'system');

INSERT INTO dbo.Positions (PositionCode, PositionName, JobLevel, Category, CreatedBy, UpdatedBy) VALUES
('PRESIDENT', 'President', 8, 'Executive', 'system', 'system'),
('VP', 'Vice President (VP)', 7, 'Executive', 'system', 'system'),
('GM', 'General Manager (GM)', 6, 'Executive', 'system', 'system'),
('AGM', 'Assistant General Manager (AGM)', 5, 'Management', 'system', 'system'),
('MGR', 'Manager', 4, 'Management', 'system', 'system'),
('Jr. Asst. Mgr', 'Junior Assistant Manager', 3, 'Management', 'system', 'system'),
('Sp', 'Supervisor', 2, 'Management', 'system', 'system'),
('STAFF', 'Staff / Officer', 1, 'Operational', 'system', 'system');

-- Default Admin User (admin / admin)
INSERT INTO dbo.Users (Username, PasswordHash, EmployeeCode, FullName, Email, PrimaryUnitID, PositionID, RoleID, CreatedBy, UpdatedBy) VALUES
('admin', 'admin', 'EMP-000', 'System Administrator', 'admin@nippon.co.th', 1, 1, 1, 'system', 'system');

-- Seed Sample Form Categories
INSERT INTO dbo.FormCategories (CategoryCode, CategoryName, Description, IconName, CreatedBy, UpdatedBy) VALUES
('IT_ACCESS', 'คำขอสิทธิ์เข้าถึงระบบ IT (IT System Access Request)', 'แบบฟอร์มขอเพิ่ม/แก้ไข สิทธิ์การใช้งานระบบสารสนเทศ', 'shield', 'system', 'system'),
('EQUIPMENT', 'คำขอเบิกอุปกรณ์คอมพิวเตอร์ (IT Equipment Requisition)', 'แบบฟอร์มเบิกอุปกรณ์ โน้ตบุ๊ก จอมอนิเตอร์ และอุปกรณ์เสริม', 'laptop', 'system', 'system'),
('OVERTIME', 'คำขอปฏิบัติงานล่วงเวลา (Overtime Work Request)', 'แบบฟอร์มขออนุมัติทำ OT ประจำวัน/สัปดาห์', 'clock', 'system', 'system');

-- Seed Sample Form Fields for IT Access Request
INSERT INTO dbo.FormFields (CategoryID, FieldCode, FieldLabel, FieldType, Placeholder, OptionsJSON, IsRequired, SortOrder, CreatedBy, UpdatedBy) VALUES
(1, 'system_name', 'ชื่อระบบสารสนเทศที่ต้องการขอสิทธิ์', 'SELECT', 'เลือกระบบสารสนเทศ', '["SAP ERP", "NPT Portal", "Folder Share BPK", "VPN Network", "Email Account"]', 1, 1, 'system', 'system'),
(1, 'access_type', 'ประเภทการขอสิทธิ์', 'RADIO', '', '["ขอสิทธิ์ใหม่ (New)", "ขอปรับปรุงสิทธิ์ (Modify)", "ขอยกเลิกสิทธิ์ (Revoke)"]', 1, 2, 'system', 'system'),
(1, 'effective_date', 'วันที่เริ่มมีผลใช้งาน', 'DATE', '', NULL, 1, 3, 'system', 'system'),
(1, 'reason', 'วัตถุประสงค์ / เหตุผลในการขอสิทธิ์', 'TEXTAREA', 'กรอกเหตุผลในการขอสิทธิ์ใช้งาน', NULL, 1, 4, 'system', 'system');

PRINT 'NPTSystemDB Schema Refactored Successfully with 2-Table 1-Stored Procedure Running Number Architecture!';
GO
