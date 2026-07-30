<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <FileText class="w-5 h-5 text-brand-400" />
          <span>My Requests (คำขออนุมัติของฉัน)</span>
        </h1>
        <p class="text-xs text-slate-400 mt-1">
          ติดตามสถานะคำขออนุมัติอิเล็กทรอนิกส์ เลขที่เอกสารรันนิ่ง และลำดับขั้นตอนการพิจารณา
        </p>
      </div>

      <div class="flex items-center space-x-3">
        <select v-model="selectedUserId" @change="loadRequests" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
          <option v-for="u in sampleUsers" :key="u.id" :value="u.id">Requester: {{ u.fullName }}</option>
        </select>

        <router-link
          to="/requests/create"
          class="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-brand-600/30 transition-all flex items-center space-x-2"
        >
          <PlusCircle class="w-4 h-4" />
          <span>New E-Form Request</span>
        </router-link>
      </div>
    </div>

    <!-- Requests Table -->
    <div class="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
      <div v-if="requests.length === 0" class="p-12 text-center space-y-3">
        <FileText class="w-12 h-12 text-slate-600 mx-auto" />
        <h3 class="text-sm font-bold text-white">ยังไม่มีรายการคำขออนุมัติ</h3>
        <p class="text-xs text-slate-400">กดปุ่ม + New E-Form Request เพื่อสร้างคำขออนุมัติใหม่</p>
      </div>

      <table v-else class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b border-slate-800 bg-slate-900/50 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            <th class="py-3.5 px-4">Request No</th>
            <th class="py-3.5 px-4">Form Category</th>
            <th class="py-3.5 px-4">Subject</th>
            <th class="py-3.5 px-4">Status</th>
            <th class="py-3.5 px-4">Created Date</th>
            <th class="py-3.5 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-800/60 text-xs">
          <tr v-for="req in requests" :key="req.id" class="hover:bg-slate-900/40 transition-colors">
            <td class="py-3.5 px-4 font-mono font-bold text-emerald-400">{{ req.requestNo }}</td>
            <td class="py-3.5 px-4 text-slate-200">{{ req.categoryName }}</td>
            <td class="py-3.5 px-4 font-medium text-white">{{ req.subject }}</td>
            <td class="py-3.5 px-4">
              <span class="px-2.5 py-1 rounded text-[11px] font-semibold border" :class="getStatusBadgeClass(req.status)">
                {{ req.status }}
              </span>
            </td>
            <td class="py-3.5 px-4 text-slate-400 font-mono">{{ formatDate(req.createdDate) }}</td>
            <td class="py-3.5 px-4 text-right">
              <button @click="viewDetails(req.id)" class="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors flex items-center space-x-1 ml-auto">
                <Eye class="w-3.5 h-3.5" />
                <span>View Details</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Request Details Modal -->
    <div v-if="selectedRequest" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div class="glass-panel w-full max-w-2xl rounded-2xl p-6 border border-slate-800 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        <!-- Modal Header -->
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 class="text-base font-bold text-white flex items-center space-x-2">
              <span class="font-mono text-emerald-400">{{ selectedRequest.header.requestNo }}</span>
              <span class="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded">{{ selectedRequest.header.categoryName }}</span>
            </h3>
            <p class="text-xs text-slate-400 mt-1">{{ selectedRequest.header.subject }}</p>
          </div>
          <button @click="selectedRequest = null" class="text-slate-400 hover:text-white"><X class="w-5 h-5" /></button>
        </div>

        <!-- Custom Field Values -->
        <div class="space-y-3">
          <h4 class="text-xs font-bold text-white uppercase tracking-wider">Form Values (รายละเอียดคำขอ):</h4>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div v-for="val in selectedRequest.values" :key="val.label" class="bg-slate-900 p-3 rounded-xl border border-slate-800 space-y-1">
              <span class="text-[11px] text-slate-400 block font-medium">{{ val.label }}</span>
              <span class="text-xs font-bold text-white">{{ val.value || '-' }}</span>
            </div>
          </div>
        </div>

        <!-- Approval Snapshots Flow -->
        <div class="space-y-3 pt-2">
          <h4 class="text-xs font-bold text-white uppercase tracking-wider">Approval Chain Snapshots (สายการอนุมัติที่สแนปชอตไว้):</h4>
          <div class="space-y-2">
            <div
              v-for="snap in selectedRequest.approvalSnapshots"
              :key="snap.stepNo"
              class="flex items-center justify-between bg-slate-900 p-3 rounded-xl border border-slate-800 text-xs"
            >
              <div class="flex items-center space-x-3">
                <span class="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center text-[10px]">
                  Step {{ snap.stepNo }}
                </span>
                <div>
                  <p class="font-bold text-white">{{ snap.approverName }}</p>
                  <p class="text-[10px] text-slate-400">{{ snap.positionName }} • {{ snap.unitName }}</p>
                </div>
              </div>
              <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                {{ snap.status }}
              </span>
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-slate-800 flex justify-end">
          <button @click="selectedRequest = null" class="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold">Close</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { FileText, PlusCircle, Eye, X } from 'lucide-vue-next';

const sampleUsers = ref<any[]>([]);
const selectedUserId = ref<number | null>(null);
const requests = ref<any[]>([]);
const selectedRequest = ref<any | null>(null);

async function loadData() {
  try {
    const usersRes = await axios.get('/api/users');
    sampleUsers.value = usersRes.data;
    if (sampleUsers.value.length > 0) {
      selectedUserId.value = sampleUsers.value[0].id;
      await loadRequests();
    }
  } catch (err) {
    console.error('Failed to load users:', err);
  }
}

async function loadRequests() {
  if (!selectedUserId.value) return;
  try {
    const res = await axios.get(`/api/requests/my/${selectedUserId.value}`);
    requests.value = res.data;
  } catch (err) {
    console.error('Failed to load requests:', err);
  }
}

async function viewDetails(id: number) {
  try {
    const res = await axios.get(`/api/requests/${id}`);
    selectedRequest.value = res.data;
  } catch (err) {
    console.error('Failed to load request details:', err);
  }
}

function getStatusBadgeClass(status: string) {
  switch (status) {
    case 'APPROVED': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
    case 'REJECTED': return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
    case 'PENDING_APPROVAL': return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    default: return 'bg-slate-800 text-slate-300 border-slate-700';
  }
}

function formatDate(dateStr: string) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' });
}

onMounted(() => {
  loadData();
});
</script>
