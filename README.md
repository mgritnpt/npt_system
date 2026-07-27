# Enterprise Request & Approval Automation Platform

ระบบ Web Application สำหรับร้องขอและอนุมัติการตั้งค่าสิทธิ์ Folder Share / File Share พร้อมระบบบันทึก Log และ Automation รัน PowerShell Script โดยอัตโนมัติ

---

## 🚀 Key Features

1. **Authentication & RBAC**:
   - รองรับการเข้าสู่ระบบและยืนยันตัวตนผ่าน **LDAP / Active Directory (AD)**
   - ระบบสิทธิ์แบบละเอียด (Users, Groups, Modules, Permissions, Approvals)
   - หน้า **Settings** สำหรับผู้ดูแลระบบตั้งค่าการเชื่อมต่อ MSSQL Database และ LDAP Server

2. **Phase 1: Request Form (ระบบร้องขอสร้าง Folder / File Share)**:
   - สลับโหมดระบุผู้รับสิทธิ์ระหว่าง **User** หรือ **Group**
   - มี **User/Group Picker Autocomplete UI** สำหรับค้นหาบัญชีจาก Active Directory
   - กำหนดเส้นทาง UNC Path (`\\SERVER\Share`) และระดับสิทธิ์ (`READ`, `MODIFY`, `FULL_CONTROL`)

3. **Phase 2: Approval & Automation (การอนุมัติและการรัน Script)**:
   - เมื่อคำร้องได้รับการอนุมัติ (Status: `APPROVED`) ระบบจะสร้าง PowerShell Script ให้อัตโนมัติ
   - **ปุ่มที่ 1: Download File PowerShell Script (`.ps1`)** สำหรับนำไปรันบน Server ด้วยตนเอง
   - **ปุ่มที่ 2: Run Script โดยตรงผ่านหน้าเว็บ** โดย Backend สั่งงานผ่าน PowerShell Exec Engine พร้อมแสดง Console Log ผลลัพธ์สดบนหน้าจอ

---

## 🛠 Tech Stack

- **Frontend**: Next.js 14 (React), Tailwind CSS, Glassmorphic UI Design, Lucide Icons
- **Backend**: Node.js, Express, TypeScript, `mssql` (tedious), `activedirectory2`, `child_process`
- **Database**: MS SQL Server (MSSQL 2019/2022)
- **Deployment**: Docker & Docker Compose

---

## ⚡️ Quick Start & Setup

### 1. การเตรียม Database (MS SQL Server)
รันไฟล์ Script DDL ที่เตรียมไว้ในโปรเจกต์:
```bash
scripts/init-db.sql
```

### 2. การรันระบบด้วย Docker Compose (แนะนำ)
```bash
docker-compose up --build -d
```
- **Web App**: `http://localhost:3000`
- **API Backend**: `http://localhost:4000`
- **MSSQL**: `localhost:1433`

---

## 📂 Project Structure

```
├── apps/
│   ├── web/                    # Next.js Frontend Web Application
│   │   ├── src/app/
│   │   │   ├── page.tsx        # Dashboard รายการคำร้อง
│   │   │   ├── login/          # หน้า Login ยืนยันตัวตนด้วย LDAP
│   │   │   ├── requests/new/   # Phase 1: หน้ากรอก Request Form
│   │   │   ├── requests/[id]/  # Phase 2: รายละเอียดคำร้อง & รัน PowerShell Script
│   │   │   └── settings/       # ตั้งค่าระบบ DB & LDAP Config
│   │   └── components/         # Reusable UI Components
│   └── api/                    # Node.js + Express API Backend
│       └── src/
│           ├── config/         # MSSQL & LDAP configuration
│           ├── controllers/    # Express Controllers
│           ├── services/       # LDAP & PowerShell Engine Services
│           ├── middlewares/    # Auth & RBAC Guards
│           └── routes/         # REST API Routes
├── scripts/
│   └── init-db.sql             # SQL Server DDL Schema & Seed Data
├── docker/                     # Multi-stage Dockerfiles
└── docker-compose.yml          # Container Orchestration
```
