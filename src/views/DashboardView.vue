<template>
  <div class="space-y-6">
    <!-- Header Banner -->
    <div class="glass-panel p-6 rounded-2xl relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      <div>
        <div class="flex items-center space-x-2 text-xs font-semibold text-brand-400 uppercase tracking-wider mb-1">
          <span>Overview</span>
          <span>•</span>
          <span>Phase 1 Verification</span>
        </div>
        <h1 class="text-2xl font-bold text-white tracking-tight">
          Welcome back, {{ authStore.currentUser?.fullName || 'Administrator' }}
        </h1>
        <p class="text-xs text-slate-400 mt-1">
          NPT System Core Architecture & Security Infrastructure Dashboard
        </p>
      </div>

      <!-- Quick Action Pills -->
      <div class="flex items-center space-x-3">
        <router-link
          to="/organization/users"
          class="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-brand-600/30 transition-all flex items-center space-x-2"
        >
          <Users class="w-4 h-4" />
          <span>Manage Users</span>
        </router-link>
        <router-link
          to="/settings/roles"
          class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition-all flex items-center space-x-2"
        >
          <ShieldCheck class="w-4 h-4 text-brand-400" />
          <span>Roles & Permissions</span>
        </router-link>
      </div>
    </div>

    <!-- Stats Cards Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <!-- Users Stat -->
      <div class="glass-card p-5 rounded-2xl border border-slate-800 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium text-slate-400">Total System Users</p>
          <h3 class="text-2xl font-bold text-white mt-1">{{ stats.usersCount }}</h3>
          <p class="text-[11px] text-emerald-400 mt-1 flex items-center">
            <span class="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5"></span>
            Active Accounts
          </p>
        </div>
        <div class="w-12 h-12 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-400">
          <Users class="w-6 h-6" />
        </div>
      </div>

      <!-- Roles Stat -->
      <div class="glass-card p-5 rounded-2xl border border-slate-800 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium text-slate-400">Configured Roles</p>
          <h3 class="text-2xl font-bold text-white mt-1">{{ stats.rolesCount }}</h3>
          <p class="text-[11px] text-brand-400 mt-1">RBAC Permission Matrix</p>
        </div>
        <div class="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
          <ShieldCheck class="w-6 h-6" />
        </div>
      </div>

      <!-- Departments Stat -->
      <div class="glass-card p-5 rounded-2xl border border-slate-800 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium text-slate-400">Departments</p>
          <h3 class="text-2xl font-bold text-white mt-1">{{ stats.deptsCount }}</h3>
          <p class="text-[11px] text-purple-400 mt-1">Org Hierarchy Active</p>
        </div>
        <div class="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
          <Building2 class="w-6 h-6" />
        </div>
      </div>

      <!-- Database Status Stat -->
      <div class="glass-card p-5 rounded-2xl border border-slate-800 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium text-slate-400">Database Connection</p>
          <h3 class="text-base font-bold text-emerald-400 mt-1">MSSQL Docker</h3>
          <p class="text-[11px] text-slate-400 mt-1">localhost:1433 (Azure SQL Edge)</p>
        </div>
        <div class="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
          <Database class="w-6 h-6" />
        </div>
      </div>
    </div>

    <!-- Active User & Current Rights Section -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Current User Session Profile Card -->
      <div class="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
        <h3 class="text-sm font-bold text-white flex items-center space-x-2">
          <UserCheck class="w-4 h-4 text-brand-400" />
          <span>Active Session Info</span>
        </h3>

        <div class="bg-slate-900/80 rounded-xl p-4 space-y-3 border border-slate-800">
          <div class="flex justify-between items-center text-xs">
            <span class="text-slate-400">Username:</span>
            <span class="font-mono text-white font-bold">{{ authStore.currentUser?.username }}</span>
          </div>
          <div class="flex justify-between items-center text-xs">
            <span class="text-slate-400">Employee Code:</span>
            <span class="text-slate-200">{{ authStore.currentUser?.employeeCode || 'EMP0001' }}</span>
          </div>
          <div class="flex justify-between items-center text-xs">
            <span class="text-slate-400">Department:</span>
            <span class="text-slate-200">{{ authStore.currentUser?.departmentName || 'Information Technology' }}</span>
          </div>
          <div class="flex justify-between items-center text-xs">
            <span class="text-slate-400">Role Assigned:</span>
            <span class="px-2 py-0.5 rounded text-[11px] bg-brand-500/20 text-brand-300 font-semibold border border-brand-500/30">
              {{ authStore.currentRole }}
            </span>
          </div>
        </div>
      </div>

      <!-- Module Permissions Matrix Quick Checklist -->
      <div class="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-800">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-sm font-bold text-white flex items-center space-x-2">
            <ShieldCheck class="w-4 h-4 text-brand-400" />
            <span>Active Role Permission Rights (RBAC Matrix)</span>
          </h3>
          <router-link to="/settings/roles" class="text-xs text-brand-400 hover:underline">
            Configure Matrix →
          </router-link>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-slate-900/80 text-slate-400 border-b border-slate-800">
              <tr>
                <th class="py-2.5 px-3 font-semibold">Module</th>
                <th class="py-2.5 px-3 font-semibold text-center">View</th>
                <th class="py-2.5 px-3 font-semibold text-center">Create</th>
                <th class="py-2.5 px-3 font-semibold text-center">Edit</th>
                <th class="py-2.5 px-3 font-semibold text-center">Delete</th>
                <th class="py-2.5 px-3 font-semibold text-center">Approve</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/60 text-slate-300">
              <tr v-for="mod in modulesList" :key="mod.code" class="hover:bg-slate-800/30">
                <td class="py-2.5 px-3 font-medium text-slate-200">{{ mod.name }}</td>
                <td class="py-2.5 px-3 text-center">
                  <span class="text-emerald-400">✓</span>
                </td>
                <td class="py-2.5 px-3 text-center">
                  <span class="text-emerald-400">✓</span>
                </td>
                <td class="py-2.5 px-3 text-center">
                  <span class="text-emerald-400">✓</span>
                </td>
                <td class="py-2.5 px-3 text-center">
                  <span class="text-emerald-400">✓</span>
                </td>
                <td class="py-2.5 px-3 text-center">
                  <span class="text-emerald-400">✓</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useAuthStore } from '@/stores/auth';
import axios from 'axios';
import { Users, ShieldCheck, Building2, Database, UserCheck } from 'lucide-vue-next';

const authStore = useAuthStore();

const stats = ref({
  usersCount: 0,
  rolesCount: 0,
  deptsCount: 0,
});

const modulesList = [
  { code: 'dashboard', name: 'Dashboard' },
  { code: 'requests', name: 'Request Management' },
  { code: 'users', name: 'User Management' },
  { code: 'roles', name: 'Roles & Permissions' },
  { code: 'organization', name: 'Organization & Master Data' },
  { code: 'settings', name: 'System Settings' },
  { code: 'logs', name: 'System Audit Logs' },
];

onMounted(async () => {
  try {
    const [usersRes, rolesRes, orgRes] = await Promise.all([
      axios.get('/api/users'),
      axios.get('/api/roles'),
      axios.get('/api/org/master-data'),
    ]);
    stats.value.usersCount = usersRes.data.length;
    stats.value.rolesCount = rolesRes.data.length;
    stats.value.deptsCount = orgRes.data.departments.length;
  } catch (err) {
    console.error('Error fetching dashboard stats:', err);
  }
});
</script>
