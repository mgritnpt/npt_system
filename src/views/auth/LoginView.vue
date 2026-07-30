<template>
  <div class="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
    <!-- Ambient Background Glows -->
    <div class="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-600/20 rounded-full blur-3xl pointer-events-none"></div>
    <div class="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none"></div>

    <div class="w-full max-w-md relative z-10">
      <!-- Brand Logo Card -->
      <div class="text-center mb-8">
        <div class="w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 mx-auto flex items-center justify-center shadow-xl shadow-brand-500/30 mb-4">
          <span class="text-2xl font-black text-white tracking-widest">NPT</span>
        </div>
        <h1 class="text-2xl font-bold text-white tracking-tight">NPT SYSTEM</h1>
        <p class="text-xs text-slate-400 mt-1">Enterprise Workflow & Dynamic Form Platform</p>
      </div>

      <!-- Login Form Card -->
      <div class="glass-panel rounded-2xl p-8 shadow-2xl border border-slate-800">
        <h2 class="text-lg font-semibold text-slate-100 mb-6 flex items-center justify-between">
          <span>Account Sign In</span>
          <span class="text-xs font-normal text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">System Ready</span>
        </h2>

        <div v-if="error" class="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          {{ error }}
        </div>

        <form @submit.prevent="handleLogin" class="space-y-5">
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Username / Employee Code</label>
            <div class="relative">
              <User class="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                v-model="username"
                type="text"
                required
                placeholder="admin"
                class="w-full bg-slate-900/80 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-500 transition-colors"
              />
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
            <div class="relative">
              <Lock class="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                v-model="password"
                type="password"
                required
                placeholder="••••••••"
                class="w-full bg-slate-900/80 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-500 transition-colors"
              />
            </div>
          </div>

          <!-- Quick Fill Button for Testing -->
          <div class="flex items-center justify-between pt-1">
            <button
              type="button"
              @click="fillAdmin"
              class="text-xs text-brand-400 hover:text-brand-300 transition-colors font-medium flex items-center space-x-1"
            >
              <span>⚡ Use Default Admin (admin/admin)</span>
            </button>
          </div>

          <button
            type="submit"
            :disabled="isLoading"
            class="w-full bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-semibold py-2.5 rounded-xl shadow-lg shadow-brand-600/30 transition-all text-sm flex items-center justify-center space-x-2"
          >
            <span v-if="!isLoading">Sign In to Dashboard</span>
            <span v-else class="animate-pulse">Signing in...</span>
          </button>
        </form>

        <!-- System Footnote -->
        <div class="mt-6 pt-6 border-t border-slate-800/80 text-center">
          <p class="text-[11px] text-slate-500">
            Connected to <strong class="text-slate-400">Microsoft SQL Server</strong> (Docker Container)
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import axios from 'axios';
import { User, Lock } from 'lucide-vue-next';

const router = useRouter();
const authStore = useAuthStore();

const username = ref('admin');
const password = ref('admin');
const isLoading = ref(false);
const error = ref('');

function fillAdmin() {
  username.value = 'admin';
  password.value = 'admin';
}

async function handleLogin() {
  isLoading.value = true;
  error.value = '';

  try {
    const res = await axios.post('/api/auth/login', {
      username: username.value,
      password: password.value,
    });

    authStore.setAuth(res.data);
    router.push('/dashboard');
  } catch (err: any) {
    error.value = err.response?.data?.error || 'Failed to sign in. Please check credentials.';
  } finally {
    isLoading.value = false;
  }
}
</script>
