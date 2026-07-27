-- ============================================================================
-- Enterprise Request & Approval System - Database DDL Script (MS SQL Server)
-- Compatible with NPT_App_Dev and EnterpriseReqDB
-- ============================================================================

IF EXISTS (SELECT * FROM sys.databases WHERE name = N'NPT_App_Dev')
BEGIN
    USE [NPT_App_Dev];
END
ELSE
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = N'EnterpriseReqDB')
    BEGIN
        CREATE DATABASE [EnterpriseReqDB];
    END
    USE [EnterpriseReqDB];
END
GO

-- 1. AppSettings Table
IF OBJECT_ID('dbo.AppSettings', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.AppSettings (
        SettingID INT IDENTITY(1,1) PRIMARY KEY,
        Category VARCHAR(50) NOT NULL,
        ConfigKey VARCHAR(100) NOT NULL UNIQUE,
        ConfigValue NVARCHAR(MAX) NOT NULL,
        IsEncrypted BIT DEFAULT 0,
        Description NVARCHAR(255) NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE
    );
END
GO

-- 2. SystemNumberings Table
IF OBJECT_ID('dbo.SystemNumberings', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.SystemNumberings (
        NumberingID INT IDENTITY(1,1) PRIMARY KEY,
        TableName VARCHAR(100) NOT NULL,
        ColumnName VARCHAR(100) NOT NULL,
        Prefix VARCHAR(50) NOT NULL,
        KeyLength INT NOT NULL DEFAULT 4,
        CurrentNo INT NOT NULL DEFAULT 0,
        NextNo INT NOT NULL DEFAULT 1,
        ResetPeriod VARCHAR(20) DEFAULT 'MONTH',
        LastResetDate DATETIME2 NULL,
        LastUsedBy NVARCHAR(100) NULL,
        Description NVARCHAR(255) NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        CONSTRAINT UQ_SystemNumberings_Key UNIQUE (TableName, ColumnName)
    );
END
GO

-- 3. SystemUDFs Table (System Defined Field - Dropdown Master Data)
IF OBJECT_ID('dbo.SystemUDFs', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.SystemUDFs (
        UDFID INT IDENTITY(1,1) PRIMARY KEY,
        TableName VARCHAR(100) NOT NULL,
        ColumnName VARCHAR(100) NOT NULL,
        UDFValue NVARCHAR(255) NOT NULL,
        UDFText NVARCHAR(255) NOT NULL,
        DisplayOrder INT NOT NULL DEFAULT 1,
        IsActive BIT NOT NULL DEFAULT 1,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE
    );
END
GO

-- 4. UserDefinedFields Table (Dynamic UDF Columns)
IF OBJECT_ID('dbo.UserDefinedFields', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.UserDefinedFields (
        UDFFieldID INT IDENTITY(1,1) PRIMARY KEY,
        ModuleCode VARCHAR(50) NOT NULL,
        TableName VARCHAR(100) NOT NULL,
        FieldCode VARCHAR(100) NOT NULL,
        FieldLabel NVARCHAR(255) NOT NULL,
        FieldType VARCHAR(50) NOT NULL DEFAULT 'TEXT',
        IsRequired BIT NOT NULL DEFAULT 0,
        DefaultValue NVARCHAR(MAX) NULL,
        DisplayOrder INT NOT NULL DEFAULT 1,
        IsActive BIT NOT NULL DEFAULT 1,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        CONSTRAINT UQ_UserDefinedFields_Key UNIQUE (ModuleCode, FieldCode)
    );
END
GO

-- 5. Users Table
IF OBJECT_ID('dbo.Users', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Users (
        UserID INT IDENTITY(1,1) PRIMARY KEY,
        Username NVARCHAR(100) NOT NULL UNIQUE,
        DisplayName NVARCHAR(255) NOT NULL,
        Email NVARCHAR(255) NULL,
        Department NVARCHAR(100) NULL,
        Title NVARCHAR(100) NULL,
        IsActive BIT NOT NULL DEFAULT 1,
        LastLogin DATETIME2 NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE
    );
END
GO

-- 6. Groups Table (Department Groups & Org Structure)
IF OBJECT_ID('dbo.Groups', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Groups (
        GroupID INT IDENTITY(1,1) PRIMARY KEY,
        GroupCode VARCHAR(50) NOT NULL UNIQUE,
        GroupName NVARCHAR(255) NOT NULL,
        GroupType VARCHAR(50) NOT NULL DEFAULT 'DEPARTMENT',
        ParentGroupID INT NULL,
        ManagerID INT NULL,
        DelegateID INT NULL,
        Description NVARCHAR(500) NULL,
        IsActive BIT NOT NULL DEFAULT 1,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        CONSTRAINT FK_Groups_Parent FOREIGN KEY (ParentGroupID) REFERENCES dbo.Groups(GroupID),
        CONSTRAINT FK_Groups_Manager FOREIGN KEY (ManagerID) REFERENCES dbo.Users(UserID),
        CONSTRAINT FK_Groups_Delegate FOREIGN KEY (DelegateID) REFERENCES dbo.Users(UserID)
    );
END
GO

-- 7. UserGroups Table (Group Roles: USER, MANAGER, DELEGATE)
IF OBJECT_ID('dbo.UserGroups', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.UserGroups (
        GroupID INT NOT NULL,
        UserID INT NOT NULL,
        GroupRole VARCHAR(50) NOT NULL DEFAULT 'USER',
        IsPrimary BIT NOT NULL DEFAULT 1,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        CONSTRAINT PK_UserGroups PRIMARY KEY (GroupID, UserID),
        CONSTRAINT FK_UserGroups_Group FOREIGN KEY (GroupID) REFERENCES dbo.Groups(GroupID) ON DELETE CASCADE,
        CONSTRAINT FK_UserGroups_User FOREIGN KEY (UserID) REFERENCES dbo.Users(UserID) ON DELETE CASCADE
    );
END
GO

-- 8. FolderShareRequests Table
IF OBJECT_ID('dbo.FolderShareRequests', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.FolderShareRequests (
        RequestID INT IDENTITY(1,1) PRIMARY KEY,
        RequestNo VARCHAR(50) NOT NULL UNIQUE,
        RequesterID INT NOT NULL,
        RequesterUsername NVARCHAR(100) NOT NULL,
        FolderPath NVARCHAR(500) NOT NULL,
        TargetType VARCHAR(50) NOT NULL DEFAULT 'USER',
        TargetName NVARCHAR(255) NOT NULL,
        PermissionLevel VARCHAR(50) NOT NULL DEFAULT 'READ',
        Status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
        Reason NVARCHAR(MAX) NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL,
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL,
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        CONSTRAINT FK_FolderShare_Requester FOREIGN KEY (RequesterID) REFERENCES dbo.Users(UserID)
    );
END
GO

-- 9. RequestApprovals Table (Multi-Stage Approval Workflow)
IF OBJECT_ID('dbo.RequestApprovals', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.RequestApprovals (
        ApprovalID INT IDENTITY(1,1) PRIMARY KEY,
        RequestID INT NOT NULL,
        StageOrder INT NOT NULL DEFAULT 1,
        ApproverID INT NOT NULL,
        OriginalApproverID INT NULL,
        ApprovalStatus VARCHAR(50) NOT NULL DEFAULT 'PENDING',
        Comments NVARCHAR(1000) NULL,
        ActionDate DATETIME2 NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        CONSTRAINT FK_RequestApprovals_Request FOREIGN KEY (RequestID) REFERENCES dbo.FolderShareRequests(RequestID) ON DELETE CASCADE,
        CONSTRAINT FK_RequestApprovals_Approver FOREIGN KEY (ApproverID) REFERENCES dbo.Users(UserID)
    );
END
GO

-- 10. AuditLogs Table
IF OBJECT_ID('dbo.AuditLogs', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.AuditLogs (
        AuditID INT IDENTITY(1,1) PRIMARY KEY,
        Username NVARCHAR(100) NOT NULL,
        Action VARCHAR(100) NOT NULL,
        Module VARCHAR(100) NOT NULL,
        Detail NVARCHAR(MAX) NULL,
        IPAddress VARCHAR(50) NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

-- SEED SYSTEM NUMBERINGS
IF NOT EXISTS (SELECT 1 FROM dbo.SystemNumberings WHERE TableName = 'FolderShareRequests')
BEGIN
    INSERT INTO dbo.SystemNumberings (TableName, ColumnName, Prefix, KeyLength, CurrentNo, NextNo, ResetPeriod, Description)
    VALUES ('FolderShareRequests', 'RequestNo', 'REQ', 4, 0, 1, 'MONTH', 'Running key for Folder Share Requests');
END
GO

-- SEED SYSTEM UDF MASTER DATA
IF NOT EXISTS (SELECT 1 FROM dbo.SystemUDFs WHERE TableName = 'Users' AND ColumnName = 'Department')
BEGIN
    INSERT INTO dbo.SystemUDFs (TableName, ColumnName, UDFValue, UDFText, DisplayOrder)
    VALUES 
        ('Users', 'Department', 'Information Technology (IT)', 'Information Technology (IT)', 1),
        ('Users', 'Department', 'Finance & Accounting', 'Finance & Accounting', 2),
        ('Users', 'Department', 'Human Resources (HR)', 'Human Resources (HR)', 3),
        ('Users', 'Department', 'Operations & Logistics', 'Operations & Logistics', 4);
END
GO
