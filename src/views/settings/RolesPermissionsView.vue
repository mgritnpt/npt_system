<template>
  <div class="space-y-6">
    <!-- Header Title -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <ShieldCheck class="w-5 h-5 text-brand-400" />
          <span>Roles & Permissions Matrix (ระบบบริหารจัดการสิทธิ์)</span>
        </h1>
        <p class="text-xs text-slate-400 mt-1">
          กำหนดสิทธิ์การเข้าถึงข้อมูลและการปฏิบัติงานแยกตามบทบาทและโมดูล (Granular Permission Control)
        </p>
      </div>

      <button
        @click="openAddRoleModal"
        class="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-brand-600/30 transition-all flex items-center space-x-2 shrink-0"
      >
        <PlusCircle class="w-4 h-4" />
        <span>Create New Role</span>
      </button>
    </div>

    <!-- Active Role Selection Tabs -->
    <div class="flex items-center space-x-2 overflow-x-auto pb-2 border-b border-slate-800">
      <button
        v-for="role in rolesList"
        :key="role.id"
        @click="selectRole(role)"
        class="px-4 py-2.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap flex items-center space-x-2"
        :class="[
          selectedRole?.id === role.id
            ? 'bg-brand-600 text-white font-semibold shadow-lg shadow-brand-600/25'
            : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
        ]"
      >
        <span>{{ role.name }}</span>
        <span v-if="role.isSystem" class="text-[9px] bg-slate-950/60 px-1.5 py-0.5 rounded text-slate-300 border border-slate-700">System</span>
      </button>
    </div>

    <!-- Role Information & Matrix Config -->
    <div v-if="selectedRole" class="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
      <div class="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h3 class="text-base font-bold text-white flex items-center space-x-2">
            <span>{{ selectedRole.name }}</span>
            <span class="text-xs font-mono text-slate-400">({{ selectedRole.code }})</span>
          </h3>
          <p class="text-xs text-slate-400 mt-0.5">{{ selectedRole.description || 'No description provided.' }}</p>
        </div>

        <button
          @click="savePermissionsMatrix"
          :disabled="isSaving"
          class="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-emerald-600/25 transition-all flex items-center space-x-2"
        >
          <Save class="w-4 h-4" />
          <span>{{ isSaving ? 'Saving Changes...' : 'Save Matrix Permissions' }}</span>
        </button>
      </div>

      <div v-if="saveSuccess" class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center space-x-2">
        <span>✓ Permissions saved successfully to SQL Server!</span>
      </div>

      <!-- Permission Matrix Table -->
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-900/90 text-slate-400 border-b border-slate-800">
            <tr>
              <th class="py-3 px-4 font-semibold">Module Name</th>
              <th class="py-3 px-4 font-semibold text-center">View (ดูข้อมูล)</th>
              <th class="py-3 px-4 font-semibold text-center">Create (สร้าง)</th>
              <th class="py-3 px-4 font-semibold text-center">Edit (แก้ไข)</th>
              <th class="py-3 px-4 font-semibold text-center">Delete (ลบ)</th>
              <th class="py-3 px-4 font-semibold text-center">Approve (อนุมัติ)</th>
              <th class="py-3 px-4 font-semibold text-center">Export (ส่งออก)</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60 text-slate-300">
            <tr v-for="mod in modulesList" :key="mod.code" class="hover:bg-slate-800/30 transition-colors">
              <td class="py-3 px-4">
                <p class="font-bold text-white text-xs">{{ mod.name }}</p>
                <p class="text-[11px] text-slate-500 font-mono">{{ mod.code }}</p>
              </td>

              <!-- View Checkbox -->
              <td class="py-3 px-4 text-center">
                <input
                  type="checkbox"
                  v-model="permissionsMatrix[mod.code].canView"
                  class="w-4 h-4 rounded bg-slate-900 border-slate-700 text-brand-600 focus:ring-brand-500"
                />
              </td>

              <!-- Create Checkbox -->
              <td class="py-3 px-4 text-center">
                <input
                  type="checkbox"
                  v-model="permissionsMatrix[mod.code].canCreate"
                  class="w-4 h-4 rounded bg-slate-900 border-slate-700 text-brand-600 focus:ring-brand-500"
                />
              </td>

              <!-- Edit Checkbox -->
              <td class="py-3 px-4 text-center">
                <input
                  type="checkbox"
                  v-model="permissionsMatrix[mod.code].canEdit"
                  class="w-4 h-4 rounded bg-slate-900 border-slate-700 text-brand-600 focus:ring-brand-500"
                />
              </td>

              <!-- Delete Checkbox -->
              <td class="py-3 px-4 text-center">
                <input
                  type="checkbox"
                  v-model="permissionsMatrix[mod.code].canDelete"
                  class="w-4 h-4 rounded bg-slate-900 border-slate-700 text-brand-600 focus:ring-brand-500"
                />
              </td>

              <!-- Approve Checkbox -->
              <td class="py-3 px-4 text-center">
                <input
                  type="checkbox"
                  v-model="permissionsMatrix[mod.code].canApprove"
                  class="w-4 h-4 rounded bg-slate-900 border-slate-700 text-brand-600 focus:ring-brand-500"
                />
              </td>

              <!-- Export Checkbox -->
              <td class="py-3 px-4 text-center">
                <input
                  type="checkbox"
                  v-model="permissionsMatrix[mod.code].canExport"
                  class="w-4 h-4 rounded bg-slate-900 border-slate-700 text-brand-600 focus:ring-brand-500"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Create Role Modal -->
    <div v-if="showRoleModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div class="glass-panel w-full max-w-md rounded-2xl p-6 border border-slate-800 shadow-2xl space-y-4">
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 class="text-base font-bold text-white">Create New Role</h3>
          <button @click="showRoleModal = false" class="text-slate-400 hover:text-white">
            <X class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="createRole" class="space-y-4">
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Role Code *</label>
            <input
              v-model="newRoleForm.code"
              type="text"
              required
              placeholder="DEPT_MGR"
              class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white uppercase font-mono"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Role Name *</label>
            <input
              v-model="newRoleForm.name"
              type="text"
              required
              placeholder="Department Manager"
              class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Description</label>
            <textarea
              v-model="newRoleForm.description"
              rows="3"
              placeholder="Describe access privileges..."
              class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            ></textarea>
          </div>

          <div class="pt-3 border-t border-slate-800 flex justify-end space-x-3">
            <button
              type="button"
              @click="showRoleModal = false"
              class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              class="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-brand-600/30"
            >
              Create Role
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { ShieldCheck, PlusCircle, Save, X } from 'lucide-vue-next';

const rolesList = ref<any[]>([]);
const selectedRole = ref<any>(null);
const isSaving = ref(false);
const saveSuccess = ref(false);
const showRoleModal = ref(false);

const newRoleForm = ref({
  code: '',
  name: '',
  description: '',
});

const modulesList = [
  { code: 'dashboard', name: 'Dashboard (ภาพรวมระบบ)' },
  { code: 'requests', name: 'Request Management (ระบบคำร้องขอ)' },
  { code: 'users', name: 'User Management (การจัดการผู้ใช้งาน)' },
  { code: 'roles', name: 'Roles & Permissions (การจัดการสิทธิ์)' },
  { code: 'organization', name: 'Organization Master Data (ข้อมูลองค์กร)' },
  { code: 'settings', name: 'System Settings (การตั้งค่าระบบ)' },
  { code: 'logs', name: 'Audit Logs (บันทึกกิจกรรมระบบ)' },
];

const permissionsMatrix = ref<Record<string, any>>({});

function initMatrix(rolePerms?: Record<string, any>) {
  const matrix: Record<string, any> = {};
  modulesList.forEach((m) => {
    matrix[m.code] = {
      canView: rolePerms?.[m.code]?.canView ?? false,
      canCreate: rolePerms?.[m.code]?.canCreate ?? false,
      canEdit: rolePerms?.[m.code]?.canEdit ?? false,
      canDelete: rolePerms?.[m.code]?.canDelete ?? false,
      canApprove: rolePerms?.[m.code]?.canApprove ?? false,
      canExport: rolePerms?.[m.code]?.canExport ?? false,
    };
  });
  permissionsMatrix.value = matrix;
}

function selectRole(role: any) {
  selectedRole.value = role;
  saveSuccess.value = false;
  initMatrix(role.permissions);
}

async function loadRoles() {
  try {
    const res = await axios.get('/api/roles');
    rolesList.value = res.data;
    if (rolesList.value.length > 0 && !selectedRole.value) {
      selectRole(rolesList.value[0]);
    }
  } catch (err) {
    console.error('Failed to load roles:', err);
  }
}

async function savePermissionsMatrix() {
  if (!selectedRole.value) return;
  isSaving.value = true;
  saveSuccess.value = false;

  try {
    await axios.put(`/api/roles/${selectedRole.value.id}/permissions`, {
      permissions: permissionsMatrix.value,
    });
    saveSuccess.value = true;
    await loadRoles();
  } catch (err) {
    console.error('Failed to save permissions:', err);
  } finally {
    isSaving.value = false;
  }
}

function openAddRoleModal() {
  newRoleForm.value = { code: '', name: '', description: '' };
  showRoleModal.value = true;
}

async function createRole() {
  try {
    initMatrix();
    await axios.post('/api/roles', {
      ...newRoleForm.value,
      permissions: permissionsMatrix.value,
    });
    showRoleModal.value = false;
    await loadRoles();
  } catch (err) {
    console.error('Failed to create role:', err);
  }
}

onMounted(() => {
  loadRoles();
});
</script>
