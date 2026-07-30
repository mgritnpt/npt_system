<template>
  <div class="space-y-6">
    <!-- Header Page Title -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <Users class="w-5 h-5 text-brand-400" />
          <span>User Management (การจัดการผู้ใช้งานตามโครงสร้าง NPT)</span>
        </h1>
        <p class="text-xs text-slate-400 mt-1">
          การจัดสรรผู้ใช้งานเข้าสังกัด Company, BU, Division, Department, Section และระดับตำแหน่งหน้าที่
        </p>
      </div>

      <button
        @click="openAddUserModal"
        class="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-brand-600/30 transition-all flex items-center space-x-2 shrink-0"
      >
        <UserPlus class="w-4 h-4" />
        <span>Add New User Account</span>
      </button>
    </div>

    <!-- Search & Filter Controls -->
    <div class="glass-panel p-4 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 border border-slate-800">
      <div class="flex flex-wrap items-center gap-3 w-full md:w-auto">
        <div class="relative w-full sm:w-64">
          <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search name, username, code..."
            class="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-500 transition-colors"
          />
        </div>

        <!-- Filter Org Unit -->
        <select
          v-model="selectedUnit"
          class="bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-brand-500"
        >
          <option value="">All Org Units / Departments</option>
          <option v-for="u in allUnits" :key="u.id" :value="u.id">
            {{ u.name }} ({{ u.type }})
          </option>
        </select>
      </div>

      <div class="text-xs text-slate-400 font-medium">
        Total Accounts: <strong class="text-white">{{ filteredUsers.length }}</strong>
      </div>
    </div>

    <!-- Users Table -->
    <div class="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-900/90 text-slate-400 border-b border-slate-800">
            <tr>
              <th class="py-3 px-4 font-semibold">Employee / User Info</th>
              <th class="py-3 px-4 font-semibold">Primary Org Unit</th>
              <th class="py-3 px-4 font-semibold">Position & Level</th>
              <th class="py-3 px-4 font-semibold">System Role</th>
              <th class="py-3 px-4 font-semibold text-center">Status</th>
              <th class="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60 text-slate-300">
            <tr v-for="user in filteredUsers" :key="user.id" class="hover:bg-slate-800/30 transition-colors">
              <!-- User Info -->
              <td class="py-3 px-4">
                <div class="flex items-center space-x-3">
                  <div class="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-brand-400 shrink-0">
                    {{ getInitials(user.fullName) }}
                  </div>
                  <div>
                    <p class="font-bold text-white text-xs">{{ user.fullName }}</p>
                    <p class="text-[11px] text-slate-400 font-mono">@{{ user.username }} ({{ user.employeeCode || '-' }})</p>
                  </div>
                </div>
              </td>

              <!-- Primary Org Unit -->
              <td class="py-3 px-4">
                <p class="font-semibold text-purple-400 text-xs">{{ user.primaryUnitName || 'NPT Main' }}</p>
                <p class="text-[11px] text-slate-400">{{ user.primaryUnitType || 'COMPANY' }}</p>
              </td>

              <!-- Position & Job Level -->
              <td class="py-3 px-4">
                <p class="font-bold text-white">{{ user.positionName || '-' }}</p>
                <span v-if="user.jobLevel" class="inline-block px-1.5 py-0.5 rounded text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono mt-0.5">
                  Job Level {{ user.jobLevel }}
                </span>
              </td>

              <!-- System Role -->
              <td class="py-3 px-4">
                <span class="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-brand-500/10 text-brand-400 border border-brand-500/20">
                  {{ user.roleName || 'Employee' }}
                </span>
              </td>

              <!-- Active Status -->
              <td class="py-3 px-4 text-center">
                <span
                  class="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold"
                  :class="[user.isActive ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20']"
                >
                  {{ user.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>

              <!-- Actions -->
              <td class="py-3 px-4 text-right space-x-2">
                <button
                  @click="editUser(user)"
                  class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  title="Edit User"
                >
                  <Edit2 class="w-4 h-4" />
                </button>
                <button
                  @click="toggleUserStatus(user)"
                  class="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-amber-500/10 transition-colors"
                  :title="user.isActive ? 'Deactivate' : 'Activate'"
                >
                  <Power class="w-4 h-4" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Form (Add / Edit User Account) -->
    <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div class="glass-panel w-full max-w-xl rounded-2xl p-6 border border-slate-800 shadow-2xl space-y-4 my-8">
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 class="text-base font-bold text-white">
            {{ isEditing ? 'Edit User Details' : 'Create New User Account' }}
          </h3>
          <button @click="showModal = false" class="text-slate-400 hover:text-white">
            <X class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="saveUser" class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Username *</label>
              <input
                v-model="form.username"
                type="text"
                required
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Employee Code</label>
              <input
                v-model="form.employeeCode"
                type="text"
                placeholder="EMP0007"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Full Name *</label>
              <input
                v-model="form.fullName"
                type="text"
                required
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Email Address</label>
              <input
                v-model="form.email"
                type="email"
                placeholder="user@nippon.co.th"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <!-- Primary Org Unit & Position Selection -->
          <div class="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
            <h4 class="text-xs font-bold text-brand-300 uppercase tracking-wider">Organization & Position Assignment</h4>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-medium text-slate-400 mb-1">Primary Org Unit *</label>
                <select v-model="form.primaryUnitId" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
                  <option :value="null">-- Select Org Unit --</option>
                  <option v-for="u in allUnits" :key="u.id" :value="u.id">
                    {{ u.name }} ({{ u.type }})
                  </option>
                </select>
              </div>

              <div>
                <label class="block text-[11px] font-medium text-slate-400 mb-1">Position & Job Level *</label>
                <select v-model="form.positionId" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
                  <option :value="null">-- Select Position --</option>
                  <option v-for="p in allPositions" :key="p.id" :value="p.id">
                    Level {{ p.level }} - {{ p.name }}
                  </option>
                </select>
              </div>
            </div>
          </div>

          <!-- System Role Picker -->
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Assign System Role *</label>
            <select v-model="form.roleId" required class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
              <option v-for="r in rolesList" :key="r.id" :value="r.id">
                {{ r.name }}
              </option>
            </select>
          </div>

          <div class="pt-3 border-t border-slate-800 flex justify-end space-x-3">
            <button
              type="button"
              @click="showModal = false"
              class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              class="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-brand-600/30"
            >
              {{ isEditing ? 'Save Changes' : 'Create User' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import axios from 'axios';
import { Users, UserPlus, Search, Edit2, Power, X } from 'lucide-vue-next';

const usersList = ref<any[]>([]);
const rolesList = ref<any[]>([]);
const allUnits = ref<any[]>([]);
const allPositions = ref<any[]>([]);

const searchQuery = ref('');
const selectedUnit = ref('');
const showModal = ref(false);
const isEditing = ref(false);

const form = ref<any>({
  id: null,
  username: '',
  employeeCode: '',
  fullName: '',
  email: '',
  primaryUnitId: null,
  positionId: null,
  roleId: 2,
  isActive: true,
});

function getInitials(name: string) {
  if (!name) return 'U';
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
}

const filteredUsers = computed(() => {
  return usersList.value.filter(u => {
    const matchesSearch =
      u.fullName.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      u.username.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      (u.employeeCode && u.employeeCode.toLowerCase().includes(searchQuery.value.toLowerCase()));

    const matchesUnit = !selectedUnit.value || u.primaryUnitId === Number(selectedUnit.value);

    return matchesSearch && matchesUnit;
  });
});

async function loadData() {
  try {
    const [uRes, rRes, mRes] = await Promise.all([
      axios.get('/api/users'),
      axios.get('/api/roles'),
      axios.get('/api/org/master-data'),
    ]);
    usersList.value = uRes.data;
    rolesList.value = rRes.data;
    allUnits.value = mRes.data.units;
    allPositions.value = mRes.data.positions;
  } catch (err) {
    console.error('Failed to load users data:', err);
  }
}

function openAddUserModal() {
  isEditing.value = false;
  form.value = {
    id: null,
    username: '',
    employeeCode: '',
    fullName: '',
    email: '',
    primaryUnitId: allUnits.value[0]?.id || null,
    positionId: allPositions.value[allPositions.value.length - 1]?.id || null,
    roleId: rolesList.value[rolesList.value.length - 1]?.id || 2,
    isActive: true,
  };
  showModal.value = true;
}

function editUser(user: any) {
  isEditing.value = true;
  form.value = { ...user };
  showModal.value = true;
}

async function toggleUserStatus(user: any) {
  try {
    await axios.delete(`/api/users/${user.id}`);
    await loadData();
  } catch (err) {
    console.error('Failed to toggle status:', err);
  }
}

async function saveUser() {
  try {
    if (isEditing.value) {
      await axios.put(`/api/users/${form.value.id}`, form.value);
    } else {
      await axios.post('/api/users', form.value);
    }
    showModal.value = false;
    await loadData();
  } catch (err) {
    console.error('Failed to save user:', err);
  }
}

onMounted(() => {
  loadData();
});
</script>
