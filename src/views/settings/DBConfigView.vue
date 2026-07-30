<template>
  <div class="space-y-6">
    <div class="glass-panel p-6 rounded-2xl border border-slate-800">
      <h1 class="text-xl font-bold text-white mb-2">Database Connection Config (ตั้งค่าการเชื่อมต่อ DB)</h1>
      <p class="text-xs text-slate-400">Microsoft SQL Server Connection Status & Environment Secrets</p>
      
      <div class="mt-6 p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3 max-w-lg">
        <div class="flex justify-between items-center text-xs">
          <span class="text-slate-400">Host / Server:</span>
          <span class="font-mono text-emerald-400 font-bold">localhost</span>
        </div>
        <div class="flex justify-between items-center text-xs">
          <span class="text-slate-400">Port:</span>
          <span class="font-mono text-slate-200">1433</span>
        </div>
        <div class="flex justify-between items-center text-xs">
          <span class="text-slate-400">Database Name:</span>
          <span class="font-mono text-brand-400 font-bold">NPTSystemDB</span>
        </div>
        <div class="flex justify-between items-center text-xs">
          <span class="text-slate-400">Container Engine:</span>
          <span class="text-slate-200">Azure SQL Edge (Docker)</span>
        </div>
        <div class="flex justify-between items-center text-xs">
          <span class="text-slate-400">Connection Status:</span>
          <span class="px-2 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">
            Connected (OK)
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts"></script>
