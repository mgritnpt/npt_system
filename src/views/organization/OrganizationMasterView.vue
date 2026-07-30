<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <Building2 class="w-5 h-5 text-brand-400" />
          <span>Dynamic Enterprise Organization Chart (Live DB Data)</span>
        </h1>
        <p class="text-xs text-slate-400 mt-1">
          ผังองค์กรแบบพฤกษา (Tree Flowchart) ที่แสดงผลจากข้อมูลในฐานข้อมูลที่คุณตั้งค่า 100% ตรงตามรูปแบบ PDF
        </p>
      </div>

      <!-- Action Buttons & Navigation Tabs -->
      <div class="flex flex-wrap items-center gap-2">
        <button
          v-if="activeTab === 'tree'"
          @click="openUnitModal()"
          class="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-brand-600/30 transition-all flex items-center space-x-1.5"
        >
          <PlusCircle class="w-4 h-4" />
          <span>Add Org Unit</span>
        </button>

        <button
          v-if="activeTab === 'positions'"
          @click="openPositionModal()"
          class="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-purple-600/30 transition-all flex items-center space-x-1.5"
        >
          <PlusCircle class="w-4 h-4" />
          <span>Add / Insert Position Rank</span>
        </button>

        <div class="flex items-center space-x-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800 shrink-0">
          <button
            @click="activeTab = 'tree'"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
            :class="[activeTab === 'tree' ? 'bg-brand-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200']"
          >
            Live Visual Org Chart
          </button>
          <button
            @click="activeTab = 'positions'"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
            :class="[activeTab === 'positions' ? 'bg-brand-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200']"
          >
            Position Rank Manager
          </button>
          <button
            @click="activeTab = 'multi'"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
            :class="[activeTab === 'multi' ? 'bg-brand-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200']"
          >
            Multi-Unit Managers
          </button>
          <button
            @click="activeTab = 'approval'"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
            :class="[activeTab === 'approval' ? 'bg-brand-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200']"
          >
            Approval Chain Simulator
          </button>
        </div>
      </div>
    </div>

    <!-- TAB 1: LIVE VISUAL ORG CHART (MATCHING PDF CHART DESIGN) -->
    <div v-if="activeTab === 'tree'" class="space-y-8">
      <!-- Empty State -->
      <div v-if="rootUnits.length === 0" class="glass-panel p-12 text-center rounded-2xl border border-slate-800 space-y-4">
        <Building2 class="w-12 h-12 text-slate-600 mx-auto" />
        <div>
          <h3 class="text-base font-bold text-white">No Organization Units Configured</h3>
          <p class="text-xs text-slate-400 mt-1">เริ่มต้นสร้างบริษัท, Business Unit (BU), Division หรือ Department ผ่านฟอร์มได้ทันที</p>
        </div>
        <button @click="openUnitModal()" class="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl">
          Create First Org Unit
        </button>
      </div>

      <!-- Root Units Loop -->
      <div v-for="comp in rootUnits" :key="comp.id" class="glass-panel p-6 rounded-2xl border border-slate-800 space-y-8">
        <!-- Level 1: Root Header / Company Card -->
        <div class="bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/80 p-5 rounded-2xl border border-indigo-500/40 shadow-xl flex items-center justify-between">
          <div class="flex items-center space-x-4">
            <div class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center font-black text-white text-base shadow-lg shadow-brand-500/30">
              {{ comp.code }}
            </div>
            <div>
              <h2 class="text-lg font-bold text-white tracking-tight flex items-center space-x-2">
                <span>{{ comp.name }}</span>
                <span class="text-xs font-mono px-2 py-0.5 rounded bg-brand-500/20 text-brand-300 border border-brand-500/30">
                  {{ comp.type }}
                </span>
              </h2>
              <div v-if="comp.heads && comp.heads.length" class="flex flex-wrap items-center gap-2 mt-1">
                <span v-for="h in comp.heads" :key="h.userId" class="text-xs text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20 font-medium">
                  👑 {{ h.userName }} ({{ h.positionName }})
                </span>
              </div>
            </div>
          </div>

          <div class="flex items-center space-x-2">
            <button @click="openUnitModal(comp)" class="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
              <Edit3 class="w-4 h-4" />
            </button>
            <button @click="deleteUnit(comp.id)" class="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors">
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Vertical Flow Connector Line -->
        <div v-if="comp.children && comp.children.length" class="w-0.5 h-6 bg-slate-700 mx-auto"></div>

        <!-- Level 2: Business Units (BUs) / Divisions Grid -->
        <div v-if="comp.children && comp.children.length" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div v-for="bu in comp.children" :key="bu.id" class="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 space-y-4 shadow-lg flex flex-col justify-between">
            <!-- BU Header -->
            <div class="space-y-3">
              <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                <div class="flex items-center space-x-2">
                  <Layers class="w-4 h-4 text-purple-400" />
                  <h3 class="font-bold text-white text-xs">{{ bu.name }}</h3>
                </div>
                <div class="flex items-center space-x-1">
                  <span class="text-[10px] bg-purple-500/10 text-purple-300 px-2 py-0.5 rounded font-mono border border-purple-500/20">
                    {{ bu.type }}
                  </span>
                  <button @click="openUnitModal(bu)" class="p-1 text-slate-400 hover:text-white"><Edit3 class="w-3.5 h-3.5" /></button>
                  <button @click="deleteUnit(bu.id)" class="p-1 text-slate-400 hover:text-rose-400"><Trash2 class="w-3.5 h-3.5" /></button>
                </div>
              </div>

              <!-- BU Leaders / Managers -->
              <div v-if="bu.heads && bu.heads.length" class="bg-purple-950/30 p-2.5 rounded-xl border border-purple-800/40 space-y-1">
                <p class="text-[10px] font-semibold text-purple-400 uppercase tracking-wider">Unit Leader:</p>
                <div v-for="h in bu.heads" :key="h.userId" class="text-xs text-slate-200 font-medium">
                  👤 {{ h.userName }} <span class="text-purple-300 font-normal">({{ h.positionName }})</span>
                </div>
              </div>

              <!-- Children Sub-Units (Divisions / Departments) -->
              <div v-if="bu.children && bu.children.length" class="space-y-3 pt-1">
                <div v-for="div in bu.children" :key="div.id" class="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-2">
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-semibold text-brand-300 flex items-center space-x-1.5">
                      <Network class="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span>{{ div.name }}</span>
                    </span>
                    <div class="flex items-center space-x-1 shrink-0">
                      <span class="text-[10px] bg-indigo-500/10 text-indigo-300 px-1.5 py-0.5 rounded">{{ div.type }}</span>
                      <button @click="openUnitModal(div)" class="p-0.5 text-slate-400 hover:text-white"><Edit3 class="w-3 h-3" /></button>
                      <button @click="deleteUnit(div.id)" class="p-0.5 text-slate-400 hover:text-rose-400"><Trash2 class="w-3 h-3" /></button>
                    </div>
                  </div>

                  <!-- Division Leaders -->
                  <div v-if="div.heads && div.heads.length" class="text-[11px] text-slate-300 font-medium bg-slate-900/80 p-1.5 rounded border border-slate-800">
                    <span v-for="h in div.heads" :key="h.userId">👤 {{ h.userName }} ({{ h.positionName }})</span>
                  </div>

                  <!-- Departments / Sections -->
                  <div v-if="div.children && div.children.length" class="pl-3 border-l-2 border-slate-800 space-y-2 pt-1">
                    <div v-for="dept in div.children" :key="dept.id" class="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800 space-y-1.5 text-xs">
                      <div class="flex items-center justify-between font-semibold text-slate-200">
                        <span>• {{ dept.name }}</span>
                        <div class="flex items-center space-x-1">
                          <span v-if="dept.plantName" class="text-[9px] bg-amber-500/10 text-amber-400 px-1 py-0.5 rounded border border-amber-500/20 font-mono">
                            {{ dept.plantName }}
                          </span>
                          <button @click="openUnitModal(dept)" class="p-0.5 text-slate-400 hover:text-white"><Edit3 class="w-3 h-3" /></button>
                          <button @click="deleteUnit(dept.id)" class="p-0.5 text-slate-400 hover:text-rose-400"><Trash2 class="w-3 h-3" /></button>
                        </div>
                      </div>

                      <div v-if="dept.heads && dept.heads.length" class="text-[10px] text-indigo-300">
                        <span v-for="h in dept.heads" :key="h.userId">└ Head: {{ h.userName }} ({{ h.positionName }})</span>
                      </div>

                      <!-- Sub-sections (Level 5) -->
                      <div v-if="dept.children && dept.children.length" class="pl-2 border-l-2 border-purple-500/30 space-y-1 pt-1">
                        <div v-for="sec in dept.children" :key="sec.id" class="flex items-center justify-between text-[11px] bg-slate-950 p-1.5 rounded border border-slate-800">
                          <span class="text-slate-300 font-medium">└ {{ sec.name }}</span>
                          <div class="flex items-center space-x-1">
                            <span v-if="sec.plantName" class="text-[9px] bg-amber-500/10 text-amber-400 px-1 py-0.5 rounded font-mono">
                              {{ sec.plantName }}
                            </span>
                            <button @click="openUnitModal(sec)" class="p-0.5 text-slate-400 hover:text-white"><Edit3 class="w-2.5 h-2.5" /></button>
                            <button @click="deleteUnit(sec.id)" class="p-0.5 text-slate-400 hover:text-rose-400"><Trash2 class="w-2.5 h-2.5" /></button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Add Child Sub-Unit Button -->
            <button
              @click="openUnitModal({ parentId: bu.id })"
              class="w-full py-2 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white text-xs font-semibold rounded-xl border border-slate-800 border-dashed transition-colors flex items-center justify-center space-x-1"
            >
              <PlusCircle class="w-3.5 h-3.5" />
              <span>Add Sub-Unit under {{ bu.code || bu.name }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 2: DYNAMIC POSITION RANK MANAGER -->
    <div v-else-if="activeTab === 'positions'" class="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
      <div class="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h3 class="text-base font-bold text-white flex items-center space-x-2">
            <Award class="w-5 h-5 text-purple-400" />
            <span>Position Rank Manager & Dynamic Hierarchy</span>
          </h3>
          <p class="text-xs text-slate-400 mt-1">
            จัดการลำดับยศตำแหน่งงาน (Job Level) สามารถแทรกตำแหน่งใหม่ระหว่างตำแหน่งเดิมได้โดยระบบจะปรับลำดับให้อัตโนมัติ
          </p>
        </div>
      </div>

      <div class="space-y-3">
        <div
          v-for="pos in masterPositions"
          :key="pos.id"
          class="flex items-center justify-between bg-slate-900/90 p-4 rounded-xl border border-slate-800/80 hover:border-purple-500/30 transition-all"
        >
          <div class="flex items-center space-x-4">
            <div class="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-300 font-bold flex items-center justify-center border border-purple-500/30 text-xs shrink-0 font-mono">
              L{{ pos.level }}
            </div>
            <div>
              <p class="text-xs font-bold text-white">{{ pos.name }}</p>
              <p class="text-[11px] text-slate-400 font-mono">Code: {{ pos.code }} • Category: {{ pos.category }}</p>
            </div>
          </div>

          <div class="flex items-center space-x-2">
            <button
              @click="reorderPosition(pos.id, 'UP')"
              class="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
              title="Move Position Rank Up"
            >
              <ArrowUp class="w-3.5 h-3.5" />
            </button>
            <button
              @click="reorderPosition(pos.id, 'DOWN')"
              class="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
              title="Move Position Rank Down"
            >
              <ArrowDown class="w-3.5 h-3.5" />
            </button>
            <button
              @click="openPositionModal(pos)"
              class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <Edit3 class="w-4 h-4" />
            </button>
            <button
              @click="deletePosition(pos.id)"
              class="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
            >
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 3: MULTI-UNIT MANAGERS MATRIX -->
    <div v-else-if="activeTab === 'multi'" class="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
      <div class="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h3 class="text-base font-bold text-white flex items-center space-x-2">
            <Users class="w-5 h-5 text-purple-400" />
            <span>Multi-Department / Multi-Division Managers Matrix</span>
          </h3>
          <p class="text-xs text-slate-400 mt-1">
            ผู้บริหาร 1 ท่านที่ได้รับมอบหมายให้ดูแล / รักษาการบริหารมากกว่า 1 หน่วยงาน
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div v-for="(group, userId) in groupedMultiManagers" :key="userId" class="bg-slate-900/90 rounded-xl p-5 border border-slate-800 space-y-3">
          <div class="flex items-center space-x-3 border-b border-slate-800/80 pb-3">
            <div class="w-9 h-9 rounded-full bg-purple-500/20 text-purple-400 font-bold flex items-center justify-center border border-purple-500/30 text-xs shrink-0">
              {{ group[0].fullName[0] }}
            </div>
            <div>
              <p class="font-bold text-white text-sm">{{ group[0].fullName }}</p>
              <p class="text-xs text-slate-400 font-mono">{{ group[0].positionName }} ({{ group[0].employeeCode }})</p>
            </div>
          </div>

          <div class="space-y-2">
            <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Managed Units (หน่วยงานที่กำกับดูแล):</p>
            <div
              v-for="unit in group"
              :key="unit.unitId"
              class="flex items-center justify-between text-xs py-2 px-3 rounded-lg bg-slate-950/70 border border-slate-800/80"
            >
              <span class="font-medium text-slate-200">{{ unit.unitName }}</span>
              <div class="flex items-center space-x-2">
                <span class="text-[10px] font-mono text-purple-400 bg-purple-500/10 px-1.5 py-0.5 rounded border border-purple-500/20">
                  {{ unit.roleInUnit }}
                </span>
                <span v-if="unit.isPrimary" class="text-[10px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded font-semibold border border-emerald-500/20">
                  Primary
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 4: APPROVAL CHAIN SIMULATOR -->
    <div v-else-if="activeTab === 'approval'" class="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
      <div>
        <h3 class="text-base font-bold text-white flex items-center space-x-2">
          <GitMerge class="w-5 h-5 text-emerald-400" />
          <span>Parent-Child Workflow Approval Chain Simulator</span>
        </h3>
        <p class="text-xs text-slate-400 mt-1">
          คำนวณสายการอนุมัติเอกสารอัตโนมัติตามโครงสร้างหน่วยงานของพนักงาน
        </p>
      </div>

      <!-- Select Employee Requester -->
      <div class="max-w-md bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-2">
        <label class="block text-xs font-semibold text-slate-300">Select Employee Requester (เลือกผู้ยื่นคำร้องขอ):</label>
        <select
          v-model="selectedUserId"
          @change="loadApprovalChain"
          class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500"
        >
          <option v-for="u in sampleUsers" :key="u.id" :value="u.id">
            {{ u.fullName }} ({{ u.positionName || 'Staff' }}) - {{ u.primaryUnitName || 'NPT' }}
          </option>
        </select>
      </div>

      <!-- Visual Approval Flowchart -->
      <div v-if="approvalData" class="space-y-6 pt-4 border-t border-slate-800">
        <!-- Requester Card -->
        <div class="bg-slate-900/90 p-4 rounded-xl border border-brand-500/30 flex items-center justify-between">
          <div class="flex items-center space-x-3">
            <div class="w-9 h-9 rounded-full bg-brand-600/20 text-brand-400 font-bold flex items-center justify-center border border-brand-500/40 text-xs">
              REQ
            </div>
            <div>
              <p class="text-xs font-bold text-white">{{ approvalData.requester.fullName }}</p>
              <p class="text-[11px] text-slate-400">{{ approvalData.requester.positionName || 'Staff' }} • {{ approvalData.requester.unitName || 'NPT' }}</p>
            </div>
          </div>
          <span class="px-2.5 py-1 rounded text-xs bg-brand-500/10 text-brand-400 font-semibold border border-brand-500/20">
            Requester (Job Level {{ approvalData.requester.jobLevel || 1 }})
          </span>
        </div>

        <!-- Approval Steps Timeline -->
        <div class="space-y-3 pl-4 relative before:absolute before:left-8 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
          <div
            v-for="(step, index) in approvalData.approvalChain"
            :key="step.id"
            class="flex items-center justify-between bg-slate-900/70 p-4 rounded-xl border border-slate-800 relative z-10"
          >
            <div class="flex items-center space-x-4">
              <div class="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center border border-emerald-500/30 text-xs shrink-0">
                Step {{ index + 1 }}
              </div>
              <div>
                <p class="text-xs font-bold text-white">{{ step.fullName }}</p>
                <p class="text-[11px] text-slate-400">{{ step.positionName }} • Unit: {{ step.unitName }}</p>
              </div>
            </div>

            <div class="flex items-center space-x-3">
              <span class="px-2.5 py-1 rounded text-xs bg-slate-800 text-slate-300 font-mono">
                Job Level {{ step.jobLevel }}
              </span>
              <span class="px-2.5 py-1 rounded text-xs bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">
                Pending Approval
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ORG UNIT MODAL FORM -->
    <div v-if="showUnitModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div class="glass-panel w-full max-w-md rounded-2xl p-6 border border-slate-800 shadow-2xl space-y-4">
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 class="text-base font-bold text-white">{{ editingUnitId ? 'Edit Org Unit' : 'Create New Org Unit' }}</h3>
          <button @click="showUnitModal = false" class="text-slate-400 hover:text-white"><X class="w-5 h-5" /></button>
        </div>

        <form @submit.prevent="saveUnit" class="space-y-4">
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Parent Unit (หน่วยงานแม่) *</label>
            <select v-model="unitForm.parentId" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
              <option :value="null">-- None (Top Company Level) --</option>
              <option v-for="u in flatUnits" :key="u.id" :value="u.id">{{ u.name }} ({{ u.type }})</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Unit Code (รหัสหน่วยงาน) *</label>
            <input v-model="unitForm.code" required placeholder="e.g. NPT-IU, SCC-IT" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Unit Name (ชื่อหน่วยงาน) *</label>
            <input v-model="unitForm.name" required placeholder="e.g. Information Technology Department" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Unit Type *</label>
              <select v-model="unitForm.type" required class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
                <option value="COMPANY">1. COMPANY (บริษัท)</option>
                <option value="BUSINESS_UNIT">2. BUSINESS_UNIT (กลุ่มธุรกิจ)</option>
                <option value="DIVISION">3. DIVISION (สายธุรกิจ/ฝ่ายบริหาร)</option>
                <option value="DEPARTMENT">4. DEPARTMENT (ฝ่าย/แผนก)</option>
                <option value="SECTION">5. SECTION (แผนกย่อย)</option>
                <option value="PLANT">6. PLANT (โรงงาน)</option>
                <option value="TEAM">7. TEAM (ทีมงาน)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Plant Name (ถ้ามี)</label>
              <input v-model="unitForm.plantName" placeholder="e.g. BPK Plant" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
          </div>

          <div class="pt-3 border-t border-slate-800 flex justify-end space-x-3">
            <button type="button" @click="showUnitModal = false" class="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs">Cancel</button>
            <button type="submit" class="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold">Save Unit</button>
          </div>
        </form>
      </div>
    </div>

    <!-- POSITION RANK MODAL FORM WITH DYNAMIC SHIFT -->
    <div v-if="showPosModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div class="glass-panel w-full max-w-md rounded-2xl p-6 border border-slate-800 shadow-2xl space-y-4">
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 class="text-base font-bold text-white">{{ editingPosId ? 'Edit Position Rank' : 'Insert / Add New Position Rank' }}</h3>
          <button @click="showPosModal = false" class="text-slate-400 hover:text-white"><X class="w-5 h-5" /></button>
        </div>

        <form @submit.prevent="savePosition" class="space-y-4">
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Position Code *</label>
            <input v-model="posForm.code" required placeholder="e.g. SR_ASST_MGR" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Position Name *</label>
            <input v-model="posForm.name" required placeholder="e.g. Senior Assistant Manager" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
          </div>

          <!-- Dynamic Insertion Relative Position Selector -->
          <div v-if="!editingPosId" class="bg-purple-950/40 p-3 rounded-xl border border-purple-800/50 space-y-2">
            <label class="block text-xs font-semibold text-purple-300">Dynamic Position Rank Insertion (แทรกยศตำแหน่ง):</label>
            <div class="grid grid-cols-2 gap-2">
              <select v-model="posForm.insertMode" class="bg-slate-900 border border-purple-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
                <option value="ABOVE">Insert ABOVE (สูงกว่า)</option>
                <option value="BELOW">Insert BELOW (ต่ำกว่า)</option>
              </select>
              <select v-model="posForm.targetPositionId" class="bg-slate-900 border border-purple-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
                <option :value="null">-- Select Target Position --</option>
                <option v-for="p in masterPositions" :key="p.id" :value="p.id">
                  {{ p.name }} (L{{ p.level }})
                </option>
              </select>
            </div>
            <p class="text-[10px] text-purple-300/80">ระบบจะทำการขยับระดับ Job Level ของตำแหน่งเดิมโดยอัตโนมัติ</p>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Category</label>
              <select v-model="posForm.category" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
                <option value="Executive">Executive</option>
                <option value="Management">Management</option>
                <option value="Professional">Professional</option>
                <option value="Operational">Operational</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Job Level Rank</label>
              <input v-model.number="posForm.level" type="number" min="1" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
          </div>

          <div class="pt-3 border-t border-slate-800 flex justify-end space-x-3">
            <button type="button" @click="showPosModal = false" class="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs">Cancel</button>
            <button type="submit" class="px-4 py-2 bg-purple-600 text-white rounded-xl text-xs font-semibold">Save Position Rank</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import axios from 'axios';
import { Building2, Layers, Network, GitMerge, Users, PlusCircle, Edit3, Trash2, Award, ArrowUp, ArrowDown, X } from 'lucide-vue-next';

const route = useRoute();
const activeTab = ref<'tree' | 'positions' | 'multi' | 'approval'>((route.query.tab as any) || 'tree');

watch(() => route.query.tab, (newTab) => {
  if (newTab && ['tree', 'positions', 'multi', 'approval'].includes(newTab as string)) {
    activeTab.value = newTab as any;
  }
});

const rootUnits = ref<any[]>([]);
const flatUnits = ref<any[]>([]);
const masterPositions = ref<any[]>([]);
const multiManagers = ref<any[]>([]);
const sampleUsers = ref<any[]>([]);
const selectedUserId = ref<number | null>(null);
const approvalData = ref<any>(null);

// Modal states
const showUnitModal = ref(false);
const editingUnitId = ref<number | null>(null);
const unitForm = ref({ parentId: null, code: '', name: '', type: 'DEPARTMENT', plantName: '' });

const showPosModal = ref(false);
const editingPosId = ref<number | null>(null);
const posForm = ref({ parentId: null, code: '', name: '', level: 1, category: 'Management', insertMode: 'ABOVE', targetPositionId: null });

const groupedMultiManagers = computed(() => {
  const groups: Record<number, any[]> = {};
  multiManagers.value.forEach(item => {
    if (!groups[item.userId]) groups[item.userId] = [];
    groups[item.userId].push(item);
  });
  return groups;
});

async function loadData() {
  try {
    const [masterRes, treeRes, multiRes, usersRes] = await Promise.all([
      axios.get('/api/org/master-data'),
      axios.get('/api/org/tree'),
      axios.get('/api/org/multi-managers'),
      axios.get('/api/users'),
    ]);
    flatUnits.value = masterRes.data.units;
    masterPositions.value = masterRes.data.positions;
    rootUnits.value = treeRes.data;
    multiManagers.value = multiRes.data;
    sampleUsers.value = usersRes.data;

    if (sampleUsers.value.length > 0) {
      selectedUserId.value = sampleUsers.value[0].id;
      await loadApprovalChain();
    }
  } catch (err) {
    console.error('Failed to load org data:', err);
  }
}

function openUnitModal(unit?: any) {
  if (unit && unit.id) {
    editingUnitId.value = unit.id;
    unitForm.value = { parentId: unit.parentId, code: unit.code, name: unit.name, type: unit.type, plantName: unit.plantName || '' };
  } else if (unit && unit.parentId) {
    editingUnitId.value = null;
    unitForm.value = { parentId: unit.parentId, code: '', name: '', type: 'SECTION', plantName: '' };
  } else {
    editingUnitId.value = null;
    unitForm.value = { parentId: flatUnits.value[0]?.id || null, code: '', name: '', type: 'SECTION', plantName: '' };
  }
  showUnitModal.value = true;
}

async function saveUnit() {
  try {
    if (editingUnitId.value) {
      await axios.put(`/api/org/units/${editingUnitId.value}`, unitForm.value);
    } else {
      await axios.post('/api/org/units', unitForm.value);
    }
    showUnitModal.value = false;
    await loadData();
  } catch (err) {
    console.error('Failed to save unit:', err);
  }
}

async function deleteUnit(id: number) {
  if (!confirm('Are you sure you want to delete this Org Unit?')) return;
  try {
    await axios.delete(`/api/org/units/${id}`);
    await loadData();
  } catch (err) {
    console.error('Failed to delete unit:', err);
  }
}

function openPositionModal(pos?: any) {
  if (pos) {
    editingPosId.value = pos.id;
    posForm.value = { parentId: pos.parentId, code: pos.code, name: pos.name, level: pos.level, category: pos.category, insertMode: 'ABOVE', targetPositionId: null };
  } else {
    editingPosId.value = null;
    posForm.value = { parentId: null, code: '', name: '', level: 1, category: 'Management', insertMode: 'ABOVE', targetPositionId: null };
  }
  showPosModal.value = true;
}

async function savePosition() {
  try {
    if (editingPosId.value) {
      await axios.put(`/api/org/positions/${editingPosId.value}`, posForm.value);
    } else {
      await axios.post('/api/org/positions', posForm.value);
    }
    showPosModal.value = false;
    await loadData();
  } catch (err) {
    console.error('Failed to save position:', err);
  }
}

async function reorderPosition(id: number, direction: 'UP' | 'DOWN') {
  try {
    await axios.put(`/api/org/positions/${id}/reorder`, { direction });
    await loadData();
  } catch (err) {
    console.error('Failed to reorder position:', err);
  }
}

async function deletePosition(id: number) {
  if (!confirm('Are you sure you want to delete this position rank?')) return;
  try {
    await axios.delete(`/api/org/positions/${id}`);
    await loadData();
  } catch (err) {
    console.error('Failed to delete position:', err);
  }
}

async function loadApprovalChain() {
  if (!selectedUserId.value) return;
  try {
    const res = await axios.get(`/api/org/approval-chain/${selectedUserId.value}`);
    approvalData.value = res.data;
  } catch (err) {
    console.error('Failed to load approval chain:', err);
  }
}

onMounted(() => {
  loadData();
});
</script>
