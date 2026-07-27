-- ============================================================================
-- Enterprise Request & Approval System - Database DDL Script (MS SQL Server)
-- Updated with Pure T-SQL String Formatting (CLR Independent)
-- ============================================================================

IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = N'EnterpriseReqDB')
BEGIN
    CREATE DATABASE [EnterpriseReqDB];
END
GO

USE [EnterpriseReqDB];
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
        UDFValue NVARCHAR(100) NOT NULL,
        UDFText NVARCHAR(255) NOT NULL,
        DisplayOrder INT DEFAULT 0,
        IsActive BIT DEFAULT 1,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        CONSTRAINT UQ_SystemUDF_Key UNIQUE (TableName, ColumnName, UDFValue)
    );
END
GO

-- 4. CustomFieldDefinitions Table
IF OBJECT_ID('dbo.CustomFieldDefinitions', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.CustomFieldDefinitions (
        FieldID INT IDENTITY(1,1) PRIMARY KEY,
        ModuleCode VARCHAR(50) NOT NULL,
        TableName VARCHAR(100) NOT NULL,
        FieldCode VARCHAR(50) NOT NULL,
        FieldLabel NVARCHAR(100) NOT NULL,
        FieldType VARCHAR(20) NOT NULL,
        UDFLookupKey VARCHAR(100) NULL,
        IsRequired BIT DEFAULT 0,
        DisplayOrder INT DEFAULT 0,
        IsActive BIT DEFAULT 1,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        CONSTRAINT UQ_CustomField_Key UNIQUE (TableName, FieldCode)
    );
END
GO

-- 5. CustomFieldValues Table
IF OBJECT_ID('dbo.CustomFieldValues', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.CustomFieldValues (
        ValueID INT IDENTITY(1,1) PRIMARY KEY,
        RequestID INT NOT NULL,
        FieldID INT NOT NULL,
        FieldValue NVARCHAR(MAX) NOT NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        FOREIGN KEY (FieldID) REFERENCES dbo.CustomFieldDefinitions(FieldID) ON DELETE CASCADE
    );
END
GO

-- 6. Users Table
IF OBJECT_ID('dbo.Users', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Users (
        UserID INT IDENTITY(1,1) PRIMARY KEY,
        Username NVARCHAR(100) NOT NULL UNIQUE,
        Email NVARCHAR(255) NOT NULL,
        DisplayName NVARCHAR(150) NOT NULL,
        Department NVARCHAR(100) NULL,
        Title NVARCHAR(100) NULL,
        ObjectGUID NVARCHAR(100) NULL,
        IsActive BIT DEFAULT 1,
        LastLogin DATETIME2 NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE
    );
END
GO

-- 7. Groups Table
IF OBJECT_ID('dbo.Groups', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Groups (
        GroupID INT IDENTITY(1,1) PRIMARY KEY,
        GroupName NVARCHAR(100) NOT NULL UNIQUE,
        Description NVARCHAR(255) NULL,
        LDAPDN NVARCHAR(500) NULL,
        IsActive BIT DEFAULT 1,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE
    );
END
GO

-- 8. UserGroups Junction Table
IF OBJECT_ID('dbo.UserGroups', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.UserGroups (
        UserID INT NOT NULL,
        GroupID INT NOT NULL,
        AssignedAt DATETIME2 DEFAULT GETDATE(),
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        PRIMARY KEY (UserID, GroupID),
        FOREIGN KEY (UserID) REFERENCES dbo.Users(UserID) ON DELETE CASCADE,
        FOREIGN KEY (GroupID) REFERENCES dbo.Groups(GroupID) ON DELETE CASCADE
    );
END
GO

-- 9. Modules Table
IF OBJECT_ID('dbo.Modules', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Modules (
        ModuleID INT IDENTITY(1,1) PRIMARY KEY,
        ModuleCode VARCHAR(50) NOT NULL UNIQUE,
        ModuleName NVARCHAR(100) NOT NULL,
        Description NVARCHAR(255) NULL,
        IsActive BIT DEFAULT 1,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE
    );
END
GO

-- 10. Permissions Table
IF OBJECT_ID('dbo.Permissions', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Permissions (
        PermissionID INT IDENTITY(1,1) PRIMARY KEY,
        ModuleID INT NOT NULL,
        PermissionCode VARCHAR(100) NOT NULL UNIQUE,
        PermissionName NVARCHAR(100) NOT NULL,
        Description NVARCHAR(255) NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        FOREIGN KEY (ModuleID) REFERENCES dbo.Modules(ModuleID) ON DELETE CASCADE
    );
END
GO

-- 11. GroupPermissions Table
IF OBJECT_ID('dbo.GroupPermissions', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.GroupPermissions (
        GroupID INT NOT NULL,
        PermissionID INT NOT NULL,
        GrantedAt DATETIME2 DEFAULT GETDATE(),
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        PRIMARY KEY (GroupID, PermissionID),
        FOREIGN KEY (GroupID) REFERENCES dbo.Groups(GroupID) ON DELETE CASCADE,
        FOREIGN KEY (PermissionID) REFERENCES dbo.Permissions(PermissionID) ON DELETE CASCADE
    );
END
GO

-- 12. Requests Table
IF OBJECT_ID('dbo.Requests', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Requests (
        RequestID INT IDENTITY(1,1) PRIMARY KEY,
        RequestNo VARCHAR(30) NOT NULL UNIQUE,
        ModuleID INT NOT NULL,
        RequesterID INT NOT NULL,
        Status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
        CurrentStepOrder INT DEFAULT 1,
        Reason NVARCHAR(500) NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        FOREIGN KEY (ModuleID) REFERENCES dbo.Modules(ModuleID),
        FOREIGN KEY (RequesterID) REFERENCES dbo.Users(UserID)
    );
END
GO

-- 13. FolderShareRequests Table
IF OBJECT_ID('dbo.FolderShareRequests', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.FolderShareRequests (
        FolderReqID INT IDENTITY(1,1) PRIMARY KEY,
        RequestID INT NOT NULL UNIQUE,
        FolderPath NVARCHAR(500) NOT NULL,
        PermissionLevel VARCHAR(20) NOT NULL,
        Description NVARCHAR(255) NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        FOREIGN KEY (RequestID) REFERENCES dbo.Requests(RequestID) ON DELETE CASCADE
    );
END
GO

-- 14. FolderRequestTargets Table
IF OBJECT_ID('dbo.FolderRequestTargets', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.FolderRequestTargets (
        TargetID INT IDENTITY(1,1) PRIMARY KEY,
        FolderReqID INT NOT NULL,
        TargetType VARCHAR(10) NOT NULL,
        TargetName NVARCHAR(150) NOT NULL,
        TargetDN NVARCHAR(500) NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        FOREIGN KEY (FolderReqID) REFERENCES dbo.FolderShareRequests(FolderReqID) ON DELETE CASCADE
    );
END
GO

-- 15. RequestApprovals Table
IF OBJECT_ID('dbo.RequestApprovals', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.RequestApprovals (
        ApprovalID INT IDENTITY(1,1) PRIMARY KEY,
        RequestID INT NOT NULL,
        StepOrder INT NOT NULL,
        ApproverID INT NOT NULL,
        Status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
        Comment NVARCHAR(500) NULL,
        ActionDate DATETIME2 NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        FOREIGN KEY (RequestID) REFERENCES dbo.Requests(RequestID) ON DELETE CASCADE,
        FOREIGN KEY (ApproverID) REFERENCES dbo.Users(UserID)
    );
END
GO

-- 16. AuditLogs Table
IF OBJECT_ID('dbo.AuditLogs', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.AuditLogs (
        LogID INT IDENTITY(1,1) PRIMARY KEY,
        UserID INT NULL,
        Action VARCHAR(100) NOT NULL,
        Module VARCHAR(50) NOT NULL,
        Detail NVARCHAR(MAX) NULL,
        IPAddress VARCHAR(45) NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE
    );
END
GO

-- 17. PowerShellExecutions Table
IF OBJECT_ID('dbo.PowerShellExecutions', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.PowerShellExecutions (
        ExecutionID INT IDENTITY(1,1) PRIMARY KEY,
        RequestID INT NOT NULL,
        ScriptContent NVARCHAR(MAX) NOT NULL,
        ExecutedBy INT NOT NULL,
        Status VARCHAR(20) NOT NULL,
        OutputLog NVARCHAR(MAX) NULL,
        ExecutedAt DATETIME2 DEFAULT GETDATE(),
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE,
        FOREIGN KEY (RequestID) REFERENCES dbo.Requests(RequestID),
        FOREIGN KEY (ExecutedBy) REFERENCES dbo.Users(UserID)
    );
END
GO

-- 18. EmailLogs Table
IF OBJECT_ID('dbo.EmailLogs', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.EmailLogs (
        LogID INT IDENTITY(1,1) PRIMARY KEY,
        RequestID INT NULL,
        RecipientEmail NVARCHAR(255) NOT NULL,
        Subject NVARCHAR(255) NOT NULL,
        Body NVARCHAR(MAX) NOT NULL,
        Status VARCHAR(20) NOT NULL,
        ErrorMessage NVARCHAR(MAX) NULL,
        SentAt DATETIME2 DEFAULT GETDATE(),
        CreatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        UpdatedDate DATETIME2 NOT NULL DEFAULT GETDATE(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
        RowPointer UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() UNIQUE
    );
END
GO

-- ============================================================================
-- STORED PROCEDURE: sp_GetNextRunningNumber (Pure T-SQL)
-- ============================================================================

CREATE OR ALTER PROCEDURE dbo.sp_GetNextRunningNumber
    @TableName VARCHAR(100),
    @ColumnName VARCHAR(100),
    @RequestedBy NVARCHAR(100),
    @FormattedNo VARCHAR(50) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @PrefixPattern VARCHAR(50);
    DECLARE @KeyLength INT;
    DECLARE @IssuedNo INT;
    
    DECLARE @Now DATETIME = GETDATE();
    DECLARE @YYYYMM VARCHAR(6) = CAST(YEAR(@Now) AS VARCHAR(4)) + RIGHT('0' + CAST(MONTH(@Now) AS VARCHAR(2)), 2);
    DECLARE @YYMM   VARCHAR(4) = RIGHT(CAST(YEAR(@Now) AS VARCHAR(4)), 2) + RIGHT('0' + CAST(MONTH(@Now) AS VARCHAR(2)), 2);
    DECLARE @YYYY   VARCHAR(4) = CAST(YEAR(@Now) AS VARCHAR(4));
    DECLARE @YY     VARCHAR(2) = RIGHT(CAST(YEAR(@Now) AS VARCHAR(4)), 2);
    DECLARE @ParsedPrefix VARCHAR(50);

    UPDATE dbo.SystemNumberings WITH (UPDLOCK, ROWLOCK)
    SET CurrentNo = CurrentNo + 1,
        NextNo = CurrentNo + 2,
        LastUsedBy = @RequestedBy,
        UpdatedDate = GETDATE(),
        UpdatedBy = @RequestedBy
    WHERE TableName = @TableName AND ColumnName = @ColumnName;

    SELECT 
        @PrefixPattern = Prefix,
        @KeyLength = KeyLength,
        @IssuedNo = CurrentNo
    FROM dbo.SystemNumberings
    WHERE TableName = @TableName AND ColumnName = @ColumnName;

    IF @IssuedNo IS NULL
    BEGIN
        RAISERROR('Running number sequence configuration not found for table %s and column %s', 16, 1, @TableName, @ColumnName);
        RETURN;
    END

    SET @ParsedPrefix = REPLACE(@PrefixPattern, '{YYYYMM}', @YYYYMM);
    SET @ParsedPrefix = REPLACE(@ParsedPrefix, '{YYMM}', @YYMM);
    SET @ParsedPrefix = REPLACE(@ParsedPrefix, '{YYYY}', @YYYY);
    SET @ParsedPrefix = REPLACE(@ParsedPrefix, '{YY}', @YY);

    SET @FormattedNo = @ParsedPrefix + RIGHT('0000000000' + CAST(@IssuedNo AS VARCHAR(10)), @KeyLength);
    SELECT @FormattedNo AS NextRunningNumber;
END
GO

-- ============================================================================
-- SEED DATA INITIALIZATION
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM dbo.SystemNumberings WHERE TableName = 'Requests' AND ColumnName = 'RequestNo')
BEGIN
    INSERT INTO dbo.SystemNumberings (TableName, ColumnName, Prefix, KeyLength, CurrentNo, NextNo, ResetPeriod, Description)
    VALUES ('Requests', 'RequestNo', 'REQ-{YYMM}-', 4, 0, 1, 'MONTH', N'Running number for Folder Share Requests');
END

IF NOT EXISTS (SELECT 1 FROM dbo.SystemNumberings WHERE TableName = 'FolderShareRequests' AND ColumnName = 'RequestNo')
BEGIN
    INSERT INTO dbo.SystemNumberings (TableName, ColumnName, Prefix, KeyLength, CurrentNo, NextNo, ResetPeriod, Description)
    VALUES ('FolderShareRequests', 'RequestNo', 'REQ-PER-', 6, 0, 1, 'NEVER', N'Fixed prefix running number for Folder Share');
END
GO
