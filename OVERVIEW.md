# NPT System - Enterprise Architecture Guidelines & Documentation

เอกสารฉบับนี้กำหนดสถาปัตยกรรมระบบและกฎระเบียบมาตรฐานทางเทคนิคสำหรับ **NPT System (Enterprise Workflow & Dynamic Form Platform)** ตามแนวทางมาตรฐานสากล 4 Pillar Framework

---

## 📌 Phase 1: Organization & Master Data Architecture (STATUS: FROZEN & VERIFIED ✅)

> [!NOTE]
> โครงสร้างข้อมูลองค์กร (Organization Architecture), สายผู้บังคับบัญชา, ยศตำแหน่ง (Positions & Job Levels), และตารางเชื่อมโยงผู้บริหาร (UnitManagers) ได้รับการตรวจสอบ ยืนยัน และสแนปชอตสถานะการพัฒนาสมบูรณ์แล้ว (FROZEN) พร้อมใช้อ้างอิงเป็นฐานสำหรับมอดูลถัดไป

---

## 1. กฎระเบียบมาตรฐานการออกแบบตารางฐานข้อมูล (Database Table Standard Rules)

> [!IMPORTANT]
> **ข้อบังคับสำหรับทุกตารางทั้งใหม่และเก่า (Mandatory Audit & Identifier Columns - NOT NULL Policy)**:
> ทุกตารางในฐานข้อมูล `NPTSystemDB` **ต้องมี 5 คอลัมน์มาตรฐานนี้เสมอ และห้ามเป็น NULL โดยเด็ดขาด**:
> 1. `CreatedDate` (DATETIME DEFAULT GETDATE() NOT NULL) - วันเวลาที่สร้างระเบียน
> 2. `CreatedBy` (NVARCHAR(100) DEFAULT 'system' NOT NULL) - ผู้สร้างระเบียน (ค่าเริ่มต้น: 'system')
> 3. `UpdatedDate` (DATETIME DEFAULT GETDATE() NOT NULL) - วันเวลาที่อัปเดตล่าสุด
> 4. `UpdatedBy` (NVARCHAR(100) DEFAULT 'system' NOT NULL) - ผู้อัปเดตล่าสุด (ค่าเริ่มต้น: 'system')
> 5. `RowPointer` (UNIQUEIDENTIFIER DEFAULT NEWID() NOT NULL UNIQUE) - GUID สำหรับอ้างอิงระเบียนอย่างเป็นอิสระ

---

## 2. สถาปัตยกรรมออกเลขที่เอกสารอัตโนมัติ (Automated Running Number Generator System)

ระบบออกเลขที่เอกสารอัตโนมัติ (Automatic Document Numbering) ประกอบด้วย **2 Tables และ 1 Stored Procedure**:

1. **`RunningNoConfigs` Table**: เก็บรูปแบบการตั้งค่า Config ของแต่ละมอดูล (`ModuleCode`, `PrefixPattern`, `NumberLength`, `ResetPolicy`)
2. **`RunningNoTrackers` Table**: เก็บบันทึกตัวเลขอันดับล่าสุด (**1 รูปแบบ : 1 Rows**) เพื่อป้องกันการออกเลขซ้ำ
3. **`sp_GenerateRunningNo` Stored Procedure**: รับพารามิเตอร์ `@ModuleCode` ทำการคำนวณและคืนค่า `RunningNo` กลับไป (เช่น Prefix `REQ{YY}{MM}-`, Total Length 10 $\rightarrow$ คืนค่า `REQ2607-001`)

---

## 3. สถาปัตยกรรมข้อมูลองค์กร (Data Architecture: Position-Based & Closure Tables)

### A. Position-Based Hierarchy (ไม่ผูกการอนุมัติไว้กับตัวบุคคล)
- **หัวใจสำคัญ**: สภาพสายการบังคับบัญชาและการอนุมัติผูกไว้กับ **`Position -> ParentPosition`** และ **`OrgUnit -> ParentUnit`** ไม่ผูกกับชื่อพนักงาน (`UserID`)
- **ประโยชน์**: เมื่อพนักงานลาออก โยกย้าย หรือมีพนักงานใหม่ สายการอนุมัติในระบบจะไม่พัง เพราะยึดตามตำแหน่ง (`PositionID`)

### B. Closure Tables (สำหรับค้นหาลำดับการอนุมัติระดับสูงได้รวดเร็ว)
- ใช้ `PositionClosureTable` และ `OrgClosureTable` (Ancestor, Descendant, Depth) เพื่อให้ Query หาผู้จัดการย้อนขึ้นไป (N+1, N+2, ..., N+X) ได้ทันทีใน High Performance โดยไม่ต้องทำ Recursive Loop หลายรอบ

---

## 4. รูปแบบการกำหนดลำดับการอนุมัติ (Approval Chain Logic: Dynamic Rules)

1. **Relative Chain (อนุมัติตามลำดับขั้น N+1..N+X)**: ไต่สาย Position/Org ขึ้นไปตามจำนวน Level ที่กำหนดใน Policy
2. **Condition-Based Matrix (อนุมัติตามวงเงิน/เงื่อนไข)**: เช่น วงเงินเบิกจ่าย/Overtime (<5,000 บาทจบที่ Manager, 5,001-50,000 บาทผ่าน GM, >50,000 บาทผ่าน VP/CFO)
3. **Role-Based Cross-Department (อนุมัติข้ามสายงาน)**: ส่งผ่าน Manager ตัวเอง -> ผ่านหน่วยงานกลาง (เช่น HR Specialist / IT Admin) -> จบที่ Final Approver

---

## 5. สถาปัตยกรรมเครื่องมือขับเคลื่อนกระบวนการ (Workflow Engine: State Machine Pattern)

- ใช้ **State Machine Pattern** ในการขับเคลื่อนสถานะเอกสารคำร้องขอ (`Draft` -> `Pending_Manager` -> `Pending_HR` -> `Approved` / `Rejected` / `SendBack`)
- ห้ามฮาร์ดโค้ด `if-else` สายการอนุมัติไว้ในซอร์สโค้ด ให้กำหนดผ่าน Configurable Workflow Steps

---

## 6. การจัดการกรณีพิเศษและข้อยกเว้นองค์กร (Crucial Considerations & Edge Cases)

1. **Delegation / Acting (การมอบหมายงานแทน / ผู้รักษาการแทน)**:
   - ตาราง `Delegations` (DelegateFromUserID, DelegateToUserID, StartDate, EndDate, IsActive)
   - เมื่อถึงช่วงเวลาที่กำหนด ระบบจะอนุมัติแทนหรือส่งแจ้งเตือนไปยังผู้รักษาการแทนอัตโนมัติ

2. **Matrix Organization & Multi-Unit Management**:
   - ตาราง `UnitManagers` รองรับผู้บริหารคุมหลายแผนกพร้อมกัน (Primary / Secondary / Acting / Advisor)

3. **Snapshot Context (การบันทึกประวัติสายอนุมัติ ณ วันที่ยื่นเอกสาร)**:
   - เมื่อยื่นเอกสารคำร้องขอ ระบบจะสร้าง **Approval Chain Snapshot** ไว้ ณ วันเวลาที่สร้างคำขอ ป้องกันปัญหาการย้ายแผนกกลางคันขณะรออนุมัติ

4. **Immutable Audit Trail**:
   - บันทึกประวัติกิจกรรมทุกการอนุมัติ (Approve, Reject, SendBack, Delegate, Cancel) แยกต่างหาก
