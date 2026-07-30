<template>
  <div class="space-y-6">
    <!-- Header Page Title -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <UserCheck class="w-5 h-5 text-brand-400" />
          <span>Delegation & Acting Management (การมอบหมายผู้รักษาการแทน)</span>
        </h1>
        <p class="text-xs text-slate-400 mt-1">
          การตั้งค่าผู้รักษาการแทนสำหรับผู้บริหาร/พนักงาน ในกรณีปฏิบัติภารกิจต่างจังหวัด/ต่างประเทศ หรือลาพักร้อน
        </p>
      </div>

      <button
        @click="openModal"
        class="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-brand-600/30 transition-all flex items-center space-x-2 shrink-0"
      >
        <PlusCircle class="w-4 h-4" />
        <span>Create New Delegation</span>
      </button>
    </div>

    <!-- Delegations Table -->
    <div class="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-900/90 text-slate-400 border-b border-slate-800">
            <tr>
              <th class="py-3 px-4 font-semibold">Delegator (ผู้มอบหมาย)</th>
              <th class="py-3 px-4 font-semibold">Delegate User (ผู้รักษาการแทน)</th>
              <th class="py-3 px-4 font-semibold">Effective Duration</th>
              <th class="py-3 px-4 font-semibold">Reason</th>
              <th class="py-3 px-4 font-semibold">RowPointer (GUID)</th>
              <th class="py-3 px-4 font-semibold text-center">Status</th>
              <th class="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60 text-slate-300">
            <tr v-for="d in delegationsList" :key="d.id" class="hover:bg-slate-800/30 transition-colors">
              <td class="py-3 px-4 font-bold text-white">{{ d.fromUserName }}</td>
              <td class="py-3 px-4 font-bold text-brand-300 flex items-center space-x-1.5">
                <UserCheck class="w-3.5 h-3.5 text-emerald-400" />
                <span>{{ d.toUserName }}</span>
              </td>
              <td class="py-3 px-4 font-mono text-slate-300">
                {{ formatDate(d.startDate) }} - {{ formatDate(d.endDate) }}
              </td>
              <td class="py-3 px-4 text-slate-400">{{ d.reason || '-' }}</td>
              <td class="py-3 px-4 font-mono text-[10px] text-slate-500">{{ d.rowPointer }}</td>
              <td class="py-3 px-4 text-center">
                <span
                  class="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold"
                  :class="[d.isActive ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20']"
                >
                  {{ d.isActive ? 'Active' : 'Expired' }}
                </span>
              </td>
              <td class="py-3 px-4 text-right">
                <button
                  @click="toggleStatus(d)"
                  class="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-amber-500/10 transition-colors"
                  :title="d.isActive ? 'Deactivate' : 'Activate'"
                >
                  <Power class="w-4 h-4" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Create Modal -->
    <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div class="glass-panel w-full max-w-md rounded-2xl p-6 border border-slate-800 shadow-2xl space-y-4">
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 class="text-base font-bold text-white">Create Delegation Setting</h3>
          <button @click="showModal = false" class="text-slate-400 hover:text-white">
            <X class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="saveDelegation" class="space-y-4">
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Delegator (ผู้มอบหมาย) *</label>
            <select v-model="form.fromUserId" required class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
              <option v-for="u in usersList" :key="u.id" :value="u.id">
                {{ u.fullName }} ({{ u.positionName || 'Staff' }})
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Delegate User (ผู้รักษาการแทน) *</label>
            <select v-model="form.toUserId" required class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
              <option v-for="u in usersList.filter(u => u.id !== form.fromUserId)" :key="u.id" :value="u.id">
                {{ u.fullName }} ({{ u.positionName || 'Staff' }})
              </option>
            </select>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Start Date *</label>
              <input v-model="form.startDate" type="date" required class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">End Date *</label>
              <input v-model="form.endDate" type="date" required class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Reason (เหตุผลในการมอบหมาย)</label>
            <textarea v-model="form.reason" rows="2" placeholder="e.g. Overseas business trip..." class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"></textarea>
          </div>

          <div class="pt-3 border-t border-slate-800 flex justify-end space-x-3">
            <button type="button" @click="showModal = false" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium">Cancel</button>
            <button type="submit" class="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-brand-600/30">Save Delegation</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { UserCheck, PlusCircle, Power, X } from 'lucide-vue-next';

const delegationsList = ref<any[]>([]);
const usersList = ref<any[]>([]);
const showModal = ref(false);

const form = ref({
  fromUserId: null,
  toUserId: null,
  startDate: '',
  endDate: '',
  reason: '',
});

function formatDate(dateStr: string) {
  if (!dateStr) return '-';
  return new Date(dateStr).toISOString().split('T')[0];
}

async function loadData() {
  try {
    const [dRes, uRes] = await Promise.all([
      axios.get('/api/delegations'),
      axios.get('/api/users'),
    ]);
    delegationsList.value = dRes.data;
    usersList.value = uRes.data;
  } catch (err) {
    console.error('Failed to load delegations:', err);
  }
}

function openModal() {
  form.value = { fromUserId: usersList.value[0]?.id || null, toUserId: null, startDate: '', endDate: '', reason: '' };
  showModal.value = true;
}

async function toggleStatus(item: any) {
  try {
    await axios.delete(`/api/delegations/${item.id}`);
    await loadData();
  } catch (err) {
    console.error('Failed to toggle status:', err);
  }
}

async function saveDelegation() {
  try {
    await axios.post('/api/delegations', form.value);
    showModal.value = false;
    await loadData();
  } catch (err) {
    console.error('Failed to save delegation:', err);
  }
}

onMounted(() => {
  loadData();
});
</script>
