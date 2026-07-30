<template>
  <aside
    class="bg-slate-900/90 border-r border-slate-800/80 flex flex-col transition-all duration-300 z-30 select-none"
    :class="[isCollapsed ? 'w-20' : 'w-72']"
  >
    <!-- Brand Header -->
    <div class="h-16 flex items-center justify-between px-4 border-b border-slate-800/80">
      <div v-if="!isCollapsed" class="flex items-center space-x-3 overflow-hidden">
        <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white font-bold shadow-lg shadow-brand-500/20">
          NPT
        </div>
        <div>
          <h1 class="font-bold text-slate-100 text-sm tracking-wide leading-none">NPT SYSTEM</h1>
          <p class="text-[10px] text-slate-400 font-medium mt-1">Enterprise Platform</p>
        </div>
      </div>
      <div v-else class="mx-auto">
        <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white font-bold shadow-lg shadow-brand-500/20">
          N
        </div>
      </div>
      <button
        @click="isCollapsed = !isCollapsed"
        class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        :title="isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'"
      >
        <ChevronLeft v-if="!isCollapsed" class="w-5 h-5" />
        <ChevronRight v-else class="w-5 h-5" />
      </button>
    </div>

    <!-- Navigation Menu List -->
    <div class="flex-1 overflow-y-auto py-4 px-3 space-y-6">
      <!-- Group: Navigation -->
      <div>
        <div v-if="!isCollapsed" class="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
          Navigation
        </div>
        <router-link
          to="/dashboard"
          class="flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all group"
          :class="[
            $route.path === '/dashboard'
              ? 'bg-gradient-to-r from-brand-600 to-brand-700 text-white shadow-md shadow-brand-600/25 font-semibold'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          ]"
        >
          <LayoutDashboard class="w-5 h-5 shrink-0" :class="[isCollapsed ? 'mx-auto' : 'mr-3']" />
          <span v-if="!isCollapsed">Dashboard</span>
        </router-link>
      </div>

      <!-- Group: Request Management -->
      <div>
        <div v-if="!isCollapsed" class="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
          <span>Request Management</span>
          <span class="text-[9px] bg-brand-500/10 text-brand-400 px-1.5 py-0.5 rounded border border-brand-500/20">Workflow</span>
        </div>
        <div class="space-y-1">
          <router-link
            v-for="item in requestMenu"
            :key="item.path"
            :to="item.path"
            class="flex items-center px-3 py-2 rounded-xl text-xs font-medium transition-all group"
            :class="[
              $route.path === item.path
                ? 'bg-slate-800 text-brand-400 font-semibold border-l-2 border-brand-500'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            ]"
          >
            <component :is="item.icon" class="w-4 h-4 shrink-0" :class="[isCollapsed ? 'mx-auto' : 'mr-3']" />
            <span v-if="!isCollapsed" class="truncate">{{ item.label }}</span>
          </router-link>
        </div>
      </div>

      <!-- Group: Organization & Master Data -->
      <div>
        <div v-if="!isCollapsed" class="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
          Organization & Master Data
        </div>
        <div class="space-y-1">
          <router-link
            v-for="item in orgMenu"
            :key="item.path"
            :to="item.path"
            class="flex items-center px-3 py-2 rounded-xl text-xs font-medium transition-all group"
            :class="[
              $route.path === item.path
                ? 'bg-slate-800 text-brand-400 font-semibold border-l-2 border-brand-500'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            ]"
          >
            <component :is="item.icon" class="w-4 h-4 shrink-0" :class="[isCollapsed ? 'mx-auto' : 'mr-3']" />
            <span v-if="!isCollapsed" class="truncate">{{ item.label }}</span>
          </router-link>
        </div>
      </div>

      <!-- Group: System Settings -->
      <div>
        <div v-if="!isCollapsed" class="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
          System Settings
        </div>
        <div class="space-y-1">
          <router-link
            v-for="item in settingsMenu"
            :key="item.path"
            :to="item.path"
            class="flex items-center px-3 py-2 rounded-xl text-xs font-medium transition-all group"
            :class="[
              $route.path === item.path
                ? 'bg-slate-800 text-brand-400 font-semibold border-l-2 border-brand-500'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            ]"
          >
            <component :is="item.icon" class="w-4 h-4 shrink-0" :class="[isCollapsed ? 'mx-auto' : 'mr-3']" />
            <span v-if="!isCollapsed" class="truncate">{{ item.label }}</span>
          </router-link>
        </div>
      </div>

      <!-- Group: System Logs -->
      <div>
        <div v-if="!isCollapsed" class="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
          System Logs
        </div>
        <div class="space-y-1">
          <router-link
            to="/logs/audit"
            class="flex items-center px-3 py-2 rounded-xl text-xs font-medium transition-all group"
            :class="[
              $route.path === '/logs/audit'
                ? 'bg-slate-800 text-brand-400 font-semibold border-l-2 border-brand-500'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            ]"
          >
            <FileText class="w-4 h-4 shrink-0" :class="[isCollapsed ? 'mx-auto' : 'mr-3']" />
            <span v-if="!isCollapsed" class="truncate">Audit Logs</span>
          </router-link>
        </div>
      </div>
    </div>

    <!-- Active User Footer Profile -->
    <div class="p-3 border-t border-slate-800/80 bg-slate-950/40">
      <div class="flex items-center" :class="[isCollapsed ? 'justify-center' : 'justify-between']">
        <div class="flex items-center space-x-3 overflow-hidden">
          <div class="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-brand-400 shrink-0">
            {{ userInitials }}
          </div>
          <div v-if="!isCollapsed" class="truncate">
            <p class="text-xs font-semibold text-slate-200 truncate">{{ authStore.currentUser?.fullName || 'User' }}</p>
            <span class="inline-block px-1.5 py-0.5 rounded text-[10px] bg-brand-500/20 text-brand-300 font-medium mt-0.5">
              {{ authStore.currentRole }}
            </span>
          </div>
        </div>
        <button
          v-if="!isCollapsed"
          @click="authStore.logout(); $router.push('/login')"
          class="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
          title="Sign out"
        >
          <LogOut class="w-4 h-4" />
        </button>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useAuthStore } from '@/stores/auth';
import {
  LayoutDashboard,
  PlusCircle,
  FolderOpen,
  CheckSquare,
  History,
  Building2,
  Network,
  Users,
  KeyRound,
  ShieldCheck,
  UserCheck,
  Mail,
  Database,
  FileText,
  Sliders,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from 'lucide-vue-next';

const authStore = useAuthStore();
const isCollapsed = ref(false);

const userInitials = computed(() => {
  const name = authStore.currentUser?.fullName || 'Admin';
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
});

const requestMenu = [
  { label: 'Create New Request', path: '/requests/create', icon: PlusCircle },
  { label: 'My Requests', path: '/requests/my', icon: FolderOpen },
  { label: 'My Tasks / Pending Approval', path: '/requests/pending', icon: CheckSquare },
  { label: 'All Requests History', path: '/requests/history', icon: History },
];

const orgMenu = [
  { label: 'Companies / Departments / Sections', path: '/organization/structure?tab=tree', icon: Building2 },
  { label: 'Positions & Hierarchy (จัดลำดับยศ)', path: '/organization/structure?tab=positions', icon: Network },
  { label: 'User Management', path: '/organization/users', icon: Users },
];

const settingsMenu = [
  { label: 'Form & Running No Designer', path: '/settings/forms', icon: Sliders },
  { label: 'LDAP / Active Directory Config', path: '/settings/ldap', icon: KeyRound },
  { label: 'Roles & Permissions', path: '/settings/roles', icon: ShieldCheck },
  { label: 'Delegation & Acting Setup', path: '/settings/delegations', icon: UserCheck },
  { label: 'Notification & SMTP Config', path: '/settings/smtp', icon: Mail },
  { label: 'Database Connection Config', path: '/settings/database', icon: Database },
];
</script>
