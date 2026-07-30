<template>
  <div class="max-w-4xl mx-auto space-y-6">
    <!-- Header -->
    <div>
      <h1 class="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
        <PlusCircle class="w-5 h-5 text-brand-400" />
        <span>Create E-Form Request (ยื่นคำขออนุมัติใหม่)</span>
      </h1>
      <p class="text-xs text-slate-400 mt-1">
        เลือกประเภทแบบฟอร์มคำขอ กรอกข้อมูลตามฟิลด์ Dynamic และตรวจสอบสายการอนุมัติอัตโนมัติก่อนส่งคำขอ
      </p>
    </div>

    <!-- Category Selector Card -->
    <div class="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
      <label class="block text-xs font-bold text-white uppercase tracking-wider">1. Select Request Form Category (เลือกประเภทแบบฟอร์มคำขอ):</label>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          v-for="cat in categories"
          :key="cat.id"
          @click="selectCategory(cat)"
          class="p-4 rounded-xl border text-left transition-all flex flex-col justify-between space-y-2"
          :class="[selectedCat?.id === cat.id ? 'border-brand-500 bg-brand-600/10 text-white shadow-lg' : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700']"
        >
          <div class="flex items-center space-x-3">
            <div class="w-8 h-8 rounded-lg bg-brand-500/20 text-brand-400 flex items-center justify-center font-bold text-xs shrink-0">
              <FileText class="w-4 h-4" />
            </div>
            <div>
              <p class="font-bold text-xs">{{ cat.name }}</p>
              <p class="text-[10px] text-slate-400 font-mono">{{ cat.code }}</p>
            </div>
          </div>
          <p class="text-[11px] text-slate-400 line-clamp-2">{{ cat.description }}</p>
        </button>
      </div>
    </div>

    <!-- Dynamic Form Controls Section -->
    <div v-if="selectedCat" class="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
      <div class="border-b border-slate-800 pb-3 flex items-center justify-between">
        <div>
          <h3 class="text-sm font-bold text-white flex items-center space-x-2">
            <Sliders class="w-4 h-4 text-brand-400" />
            <span>2. Form Field Inputs: {{ selectedCat.name }}</span>
          </h3>
          <p class="text-[11px] text-slate-400 mt-0.5">กรอกข้อมูลรายละเอียดคำขอในแต่ละฟิลด์</p>
        </div>
        <span class="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-lg font-mono">
          Auto No: {{ previewNo }}
        </span>
      </div>

      <form @submit.prevent="submitRequest" class="space-y-4">
        <!-- Requester Info Read-only Card -->
        <div class="bg-slate-900/90 p-4 rounded-xl border border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <span class="text-slate-400 block text-[11px]">Requester Name:</span>
            <select v-model="selectedUserId" @change="loadRequesterApprovalChain" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white font-bold">
              <option v-for="u in sampleUsers" :key="u.id" :value="u.id">{{ u.fullName }} ({{ u.positionName || 'Staff' }})</option>
            </select>
          </div>
          <div>
            <span class="text-slate-400 block text-[11px]">Department / Unit:</span>
            <span class="font-bold text-white">{{ currentUser?.unitName || 'NPT' }}</span>
          </div>
          <div>
            <span class="text-slate-400 block text-[11px]">Position Rank:</span>
            <span class="font-bold text-brand-300">{{ currentUser?.positionName || 'Staff' }}</span>
          </div>
        </div>

        <!-- Request Subject -->
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Subject (หัวข้อเรื่องคำขอ) *</label>
          <input v-model="formSubject" required placeholder="e.g. ขอสิทธิ์ใช้งาน SAP ERP และ NPT Portal สำหรับพนักงานใหม่" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500" />
        </div>

        <!-- Dynamic Form Fields Loop -->
        <div class="space-y-4 pt-2">
          <div v-for="field in fields" :key="field.id" class="space-y-1">
            <label class="block text-xs font-semibold text-slate-300">
              {{ field.label }} <span v-if="field.isRequired" class="text-rose-400">*</span>
            </label>

            <!-- Field Type: TEXT -->
            <input
              v-if="field.type === 'TEXT'"
              v-model="fieldValues[field.id]"
              :required="field.isRequired"
              :placeholder="field.placeholder || ''"
              class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500"
            />

            <!-- Field Type: TEXTAREA -->
            <textarea
              v-else-if="field.type === 'TEXTAREA'"
              v-model="fieldValues[field.id]"
              :required="field.isRequired"
              rows="3"
              :placeholder="field.placeholder || ''"
              class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500"
            ></textarea>

            <!-- Field Type: NUMBER -->
            <input
              v-else-if="field.type === 'NUMBER'"
              v-model.number="fieldValues[field.id]"
              type="number"
              :required="field.isRequired"
              class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500"
            />

            <!-- Field Type: DATE -->
            <input
              v-else-if="field.type === 'DATE'"
              v-model="fieldValues[field.id]"
              type="date"
              :required="field.isRequired"
              class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500"
            />

            <!-- Field Type: SELECT -->
            <select
              v-else-if="field.type === 'SELECT'"
              v-model="fieldValues[field.id]"
              :required="field.isRequired"
              class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500"
            >
              <option value="">-- {{ field.placeholder || 'Select Option' }} --</option>
              <option v-for="opt in field.options" :key="opt" :value="opt">{{ opt }}</option>
            </select>

            <!-- Field Type: RADIO -->
            <div v-else-if="field.type === 'RADIO'" class="flex flex-wrap gap-4 pt-1">
              <label v-for="opt in field.options" :key="opt" class="flex items-center space-x-2 text-xs text-slate-300">
                <input type="radio" :name="'field_'+field.id" :value="opt" v-model="fieldValues[field.id]" class="text-brand-600 focus:ring-0" />
                <span>{{ opt }}</span>
              </label>
            </div>
          </div>
        </div>

        <!-- Auto-Calculated Approval Chain Preview Card -->
        <div class="pt-6 border-t border-slate-800 space-y-3">
          <label class="block text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
            <GitMerge class="w-4 h-4 text-emerald-400" />
            <span>3. Auto-Calculated Approval Chain Snapshot Preview (จากสถาปัตยกรรม Phase 1)</span>
          </label>

          <div v-if="approvalChain.length" class="space-y-2">
            <div
              v-for="(step, index) in approvalChain"
              :key="step.id"
              class="flex items-center justify-between bg-slate-950/80 p-3 rounded-xl border border-slate-800 text-xs"
            >
              <div class="flex items-center space-x-3">
                <span class="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center text-[10px]">
                  Step {{ index + 1 }}
                </span>
                <div>
                  <p class="font-bold text-white">{{ step.fullName }}</p>
                  <p class="text-[10px] text-slate-400">{{ step.positionName }} • {{ step.unitName }}</p>
                </div>
              </div>
              <span class="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">Job Level {{ step.jobLevel }}</span>
            </div>
          </div>
        </div>

        <!-- Submit Button -->
        <div class="pt-4 border-t border-slate-800 flex justify-end">
          <button
            type="submit"
            :disabled="submitting"
            class="px-6 py-2.5 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-brand-600/30 transition-all flex items-center space-x-2"
          >
            <Send class="w-4 h-4" />
            <span>{{ submitting ? 'Submitting...' : 'Submit Request & Snapshot Approval Chain' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';
import { PlusCircle, FileText, Sliders, GitMerge, Send } from 'lucide-vue-next';

const router = useRouter();
const categories = ref<any[]>([]);
const selectedCat = ref<any | null>(null);
const fields = ref<any[]>([]);
const fieldValues = ref<Record<number, any>>({});
const formSubject = ref('');
const previewNo = ref('REQ2607-001');
const sampleUsers = ref<any[]>([]);
const selectedUserId = ref<number | null>(null);
const currentUser = ref<any | null>(null);
const approvalChain = ref<any[]>([]);
const submitting = ref(false);

async function loadInitialData() {
  try {
    const [catsRes, usersRes, previewRes] = await Promise.all([
      axios.get('/api/forms/categories'),
      axios.get('/api/users'),
      axios.get('/api/forms/running-number/preview/REQUEST')
    ]);

    categories.value = catsRes.data;
    sampleUsers.value = usersRes.data;
    previewNo.value = previewRes.data.generatedNo;

    if (sampleUsers.value.length > 0) {
      selectedUserId.value = sampleUsers.value[0].id;
    }

    if (categories.value.length > 0) {
      selectCategory(categories.value[0]);
    }
  } catch (err) {
    console.error('Failed to load initial data:', err);
  }
}

async function selectCategory(cat: any) {
  selectedCat.value = cat;
  fieldValues.value = {};
  formSubject.value = `${cat.name} - ${new Date().toLocaleDateString('th-TH')}`;
  try {
    const res = await axios.get(`/api/forms/categories/${cat.id}/fields`);
    fields.value = res.data;
    fields.value.forEach(f => {
      fieldValues.value[f.id] = f.defaultValue || '';
    });
    await loadRequesterApprovalChain();
  } catch (err) {
    console.error('Failed to load category fields:', err);
  }
}

async function loadRequesterApprovalChain() {
  if (!selectedUserId.value) return;
  try {
    const res = await axios.get(`/api/org/approval-chain/${selectedUserId.value}`);
    currentUser.value = res.data.requester;
    approvalChain.value = res.data.approvalChain;
  } catch (err) {
    console.error('Failed to load approval chain:', err);
  }
}

async function submitRequest() {
  if (!selectedCat.value || !selectedUserId.value) return;
  submitting.value = true;
  try {
    const payload = {
      categoryId: selectedCat.value.id,
      requesterId: selectedUserId.value,
      subject: formSubject.value,
      fieldValues: fieldValues.value,
      createdBy: currentUser.value?.fullName || 'system'
    };

    const res = await axios.post('/api/requests', payload);
    alert(`Success! Generated Request No: ${res.data.requestNo}`);
    router.push('/requests/my');
  } catch (err: any) {
    console.error('Failed to submit request:', err);
    alert('Error submitting request: ' + (err.response?.data?.error || err.message));
  } finally {
    submitting.value = false;
  }
}

onMounted(() => {
  loadInitialData();
});
</script>
