<template>
  <div class="flex h-screen bg-slate-950 overflow-hidden">
    <!-- Left Navigation Sidebar -->
    <Sidebar />

    <!-- Main Content Area -->
    <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
      <!-- Top Header Bar -->
      <header class="h-16 bg-slate-900/60 backdrop-blur-md border-b border-slate-800/80 px-6 flex items-center justify-between shrink-0">
        <!-- Search & Breadcrumb -->
        <div class="flex items-center space-x-4">
          <div class="relative">
            <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search requests, users, forms..."
              class="w-64 md:w-80 bg-slate-950/60 border border-slate-800/80 rounded-xl pl-9 pr-4 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-brand-500 transition-colors"
            />
          </div>
        </div>

        <!-- Top Right Actions -->
        <div class="flex items-center space-x-4">
          <!-- DB Connection Status Pill -->
          <div class="flex items-center space-x-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-xs text-emerald-400 font-medium">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>MSSQL Docker Connected</span>
          </div>

          <!-- Role Indicator Switcher -->
          <div class="hidden sm:flex items-center space-x-2 px-3 py-1 bg-slate-800/80 rounded-lg text-xs text-slate-300 border border-slate-700/60">
            <ShieldCheck class="w-3.5 h-3.5 text-brand-400" />
            <span>Role: <strong class="text-white">{{ authStore.currentRole }}</strong></span>
          </div>

          <!-- Notification Bell -->
          <button class="relative p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
            <Bell class="w-5 h-5" />
            <span class="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-500"></span>
          </button>
        </div>
      </header>

      <!-- Main Scrollable Content Container -->
      <main class="flex-1 overflow-y-auto p-6 bg-slate-950">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import Sidebar from './Sidebar.vue';
import { useAuthStore } from '@/stores/auth';
import { Search, Bell, ShieldCheck } from 'lucide-vue-next';

const authStore = useAuthStore();
</script>
