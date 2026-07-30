<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <Sliders class="w-5 h-5 text-brand-400" />
          <span>Dynamic Form & Running Number Designer</span>
        </h1>
        <p class="text-xs text-slate-400 mt-1">
          ออกแบบหมวดหมู่แบบฟอร์มคำขออนุมัติ กำหนดฟิลด์ข้อมูล Dynamic และตั้งค่ารูปแบบ Running Number (2 Tables : 1 Stored Procedure)
        </p>
      </div>

      <button
        @click="openCategoryModal()"
        class="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-brand-600/30 transition-all flex items-center space-x-2"
      >
        <PlusCircle class="w-4 h-4" />
        <span>Create Form Category</span>
      </button>
    </div>

    <!-- Running Number Config Section -->
    <div class="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-sm font-bold text-white flex items-center space-x-2">
            <Hash class="w-4 h-4 text-emerald-400" />
            <span>Automatic Running Number Generator Config (sp_GenerateRunningNo)</span>
          </h3>
          <p class="text-[11px] text-slate-400 mt-0.5">ตั้งค่า Prefix และความยาวเลขเอกสารรันนิ่ง (1 รูปแบบ : 1 Rows ในตาราง RunningNoTrackers)</p>
        </div>
        <button @click="saveRunningConfig" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl transition-all flex items-center space-x-1">
          <Save class="w-3.5 h-3.5" />
          <span>Save Config</span>
        </button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div>
          <label class="block text-xs font-medium text-slate-300 mb-1">Module Code</label>
          <input v-model="runningConfig.moduleCode" disabled class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-400 font-mono" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-300 mb-1">Prefix Pattern * (e.g. REQ{YY}{MM}-)</label>
          <input v-model="runningConfig.prefixPattern" placeholder="REQ{YY}{MM}-" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-brand-500" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-300 mb-1">Total Number Length (ความยาวรวม) *</label>
          <input v-model.number="runningConfig.numberLength" type="number" min="5" max="20" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500" />
        </div>
        <div>
          <button @click="previewRunningNo" class="w-full py-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-semibold rounded-xl border border-emerald-500/30 transition-all">
            Preview Next No: <span class="font-mono font-bold">{{ previewNo || 'REQ2607-001' }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Form Categories Grid -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div
        v-for="cat in categories"
        :key="cat.id"
        class="glass-panel p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4"
        :class="[selectedCategory?.id === cat.id ? 'border-brand-500 bg-brand-950/10 shadow-xl' : 'border-slate-800 hover:border-slate-700']"
      >
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center space-x-2.5">
              <div class="w-8 h-8 rounded-xl bg-brand-500/20 text-brand-400 flex items-center justify-center border border-brand-500/30 text-xs">
                <FileText class="w-4 h-4" />
              </div>
              <div>
                <h3 class="font-bold text-white text-xs">{{ cat.name }}</h3>
                <p class="text-[10px] text-slate-400 font-mono">Code: {{ cat.code }}</p>
              </div>
            </div>

            <div class="flex items-center space-x-1">
              <button @click="openCategoryModal(cat)" class="p-1 text-slate-400 hover:text-white"><Edit3 class="w-3.5 h-3.5" /></button>
              <button @click="deleteCategory(cat.id)" class="p-1 text-slate-400 hover:text-rose-400"><Trash2 class="w-3.5 h-3.5" /></button>
            </div>
          </div>

          <p class="text-xs text-slate-300 line-clamp-2">{{ cat.description || 'ไม่มีคำอธิบาย' }}</p>
        </div>

        <button
          @click="selectCategory(cat)"
          class="w-full py-2 bg-slate-900 hover:bg-brand-600 text-slate-300 hover:text-white text-xs font-semibold rounded-xl border border-slate-800 transition-all flex items-center justify-center space-x-1.5"
        >
          <Sliders class="w-3.5 h-3.5" />
          <span>Manage Dynamic Fields ({{ cat.id === selectedCategory?.id ? categoryFields.length : 'Fields' }})</span>
        </button>
      </div>
    </div>

    <!-- Selected Category Dynamic Field Designer Panel -->
    <div v-if="selectedCategory" class="glass-panel p-6 rounded-2xl border border-brand-500/30 space-y-6">
      <div class="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h3 class="text-base font-bold text-white flex items-center space-x-2">
            <Sliders class="w-5 h-5 text-brand-400" />
            <span>Dynamic Fields Designer: {{ selectedCategory.name }}</span>
          </h3>
          <p class="text-xs text-slate-400 mt-1">
            กำหนดฟิลด์ข้อมูลที่พนักงานต้องกรอกสำหรับแบบฟอร์ม {{ selectedCategory.code }}
          </p>
        </div>

        <button
          @click="openFieldModal()"
          class="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl transition-all flex items-center space-x-1.5"
        >
          <PlusCircle class="w-4 h-4" />
          <span>Add Custom Field</span>
        </button>
      </div>

      <!-- Fields List -->
      <div class="space-y-3">
        <div v-if="categoryFields.length === 0" class="p-8 text-center text-xs text-slate-400 bg-slate-900/50 rounded-xl border border-slate-800">
          ยังไม่มีฟิลด์ข้อมูลในหมวดหมู่นี้ กดปุ่ม + Add Custom Field เพื่อเริ่มสร้างฟิลด์
        </div>

        <div
          v-for="field in categoryFields"
          :key="field.id"
          class="flex items-center justify-between bg-slate-900/90 p-4 rounded-xl border border-slate-800 hover:border-slate-700 transition-all"
        >
          <div class="flex items-center space-x-4">
            <span class="w-6 h-6 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-mono font-bold flex items-center justify-center">
              #{{ field.sortOrder }}
            </span>
            <div>
              <p class="text-xs font-bold text-white flex items-center space-x-2">
                <span>{{ field.label }}</span>
                <span v-if="field.isRequired" class="text-[9px] bg-rose-500/20 text-rose-300 px-1.5 py-0.5 rounded border border-rose-500/30">Required</span>
              </p>
              <p class="text-[11px] text-slate-400 font-mono">Code: {{ field.code }} • Type: <span class="text-brand-300 font-semibold">{{ field.type }}</span></p>
            </div>
          </div>

          <div class="flex items-center space-x-2">
            <button @click="openFieldModal(field)" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"><Edit3 class="w-4 h-4" /></button>
            <button @click="deleteField(field.id)" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"><Trash2 class="w-4 h-4" /></button>
          </div>
        </div>
      </div>
    </div>

    <!-- Category Modal -->
    <div v-if="showCategoryModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div class="glass-panel w-full max-w-md rounded-2xl p-6 border border-slate-800 shadow-2xl space-y-4">
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 class="text-base font-bold text-white">{{ editingCatId ? 'Edit Form Category' : 'Create Form Category' }}</h3>
          <button @click="showCategoryModal = false" class="text-slate-400 hover:text-white"><X class="w-5 h-5" /></button>
        </div>

        <form @submit.prevent="saveCategory" class="space-y-4">
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Category Code *</label>
            <input v-model="catForm.code" required placeholder="e.g. IT_ACCESS" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Category Name *</label>
            <input v-model="catForm.name" required placeholder="e.g. คำขอสิทธิ์เข้าถึงระบบ IT" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1">Description</label>
            <textarea v-model="catForm.description" rows="3" placeholder="คำอธิบายรายละเอียดแบบฟอร์ม..." class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"></textarea>
          </div>

          <div class="pt-3 border-t border-slate-800 flex justify-end space-x-3">
            <button type="button" @click="showCategoryModal = false" class="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs">Cancel</button>
            <button type="submit" class="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold">Save Category</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Field Modal -->
    <div v-if="showFieldModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div class="glass-panel w-full max-w-lg rounded-2xl p-6 border border-slate-800 shadow-2xl space-y-4">
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 class="text-base font-bold text-white">{{ editingFieldId ? 'Edit Field' : 'Add Custom Field' }}</h3>
          <button @click="showFieldModal = false" class="text-slate-400 hover:text-white"><X class="w-5 h-5" /></button>
        </div>

        <form @submit.prevent="saveField" class="space-y-4">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Field Code *</label>
              <input v-model="fieldForm.code" required placeholder="e.g. system_name" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Field Label *</label>
              <input v-model="fieldForm.label" required placeholder="e.g. ชื่อระบบสารสนเทศ" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Field Type *</label>
              <select v-model="fieldForm.type" required class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
                <option value="TEXT">TEXT (ข้อความสั้น)</option>
                <option value="TEXTAREA">TEXTAREA (ข้อความยาว)</option>
                <option value="NUMBER">NUMBER (ตัวเลข)</option>
                <option value="DATE">DATE (วันที่)</option>
                <option value="SELECT">SELECT (ตัวเลือก Dropdown)</option>
                <option value="RADIO">RADIO (ปุ่มเลือกเดี่ยว)</option>
                <option value="CHECKBOX">CHECKBOX (ตัวเลือกหลายรายการ)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Sort Order (ลำดับแสดงผล)</label>
              <input v-model.number="fieldForm.sortOrder" type="number" min="1" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
          </div>

          <div v-if="['SELECT', 'RADIO', 'CHECKBOX'].includes(fieldForm.type)">
            <label class="block text-xs font-medium text-slate-300 mb-1">Options List (คั่นด้วยเครื่องหมายจุลภาค ,)</label>
            <input v-model="fieldForm.optionsText" placeholder="Option A, Option B, Option C" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
          </div>

          <div class="flex items-center space-x-2">
            <input v-model="fieldForm.isRequired" type="checkbox" id="reqCheck" class="rounded bg-slate-900 border-slate-700 text-brand-600 focus:ring-0" />
            <label for="reqCheck" class="text-xs text-slate-300 font-medium">Is Required Field (จำเป็นต้องกรอก)</label>
          </div>

          <div class="pt-3 border-t border-slate-800 flex justify-end space-x-3">
            <button type="button" @click="showFieldModal = false" class="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs">Cancel</button>
            <button type="submit" class="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold">Save Field</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { Sliders, PlusCircle, Edit3, Trash2, Hash, Save, FileText, X } from 'lucide-vue-next';

const categories = ref<any[]>([]);
const selectedCategory = ref<any | null>(null);
const categoryFields = ref<any[]>([]);
const previewNo = ref('');

const runningConfig = ref({
  moduleCode: 'REQUEST',
  prefixPattern: 'REQ{YY}{MM}-',
  numberLength: 10,
  resetPolicy: 'MONTHLY'
});

const showCategoryModal = ref(false);
const editingCatId = ref<number | null>(null);
const catForm = ref({ code: '', name: '', description: '', iconName: 'file-text' });

const showFieldModal = ref(false);
const editingFieldId = ref<number | null>(null);
const fieldForm = ref({ code: '', label: '', type: 'TEXT', placeholder: '', defaultValue: '', optionsText: '', isRequired: false, sortOrder: 1 });

async function loadData() {
  try {
    const [catsRes, configRes] = await Promise.all([
      axios.get('/api/forms/categories'),
      axios.get('/api/forms/running-configs')
    ]);

    categories.value = catsRes.data;
    if (configRes.data.length > 0) {
      runningConfig.value = configRes.data[0];
    }
    if (categories.value.length > 0 && !selectedCategory.value) {
      selectCategory(categories.value[0]);
    }
    await previewRunningNo();
  } catch (err) {
    console.error('Failed to load form designer data:', err);
  }
}

async function previewRunningNo() {
  try {
    const res = await axios.get(`/api/forms/running-number/preview/${runningConfig.value.moduleCode}`);
    previewNo.value = res.data.generatedNo;
  } catch (err) {
    console.error('Failed to preview running no:', err);
  }
}

async function saveRunningConfig() {
  try {
    await axios.post('/api/forms/running-configs', runningConfig.value);
    await previewRunningNo();
    alert('Running Number Config saved successfully!');
  } catch (err) {
    console.error('Failed to save running config:', err);
  }
}

async function selectCategory(cat: any) {
  selectedCategory.value = cat;
  try {
    const res = await axios.get(`/api/forms/categories/${cat.id}/fields`);
    categoryFields.value = res.data;
  } catch (err) {
    console.error('Failed to load fields:', err);
  }
}

function openCategoryModal(cat?: any) {
  if (cat) {
    editingCatId.value = cat.id;
    catForm.value = { code: cat.code, name: cat.name, description: cat.description || '', iconName: cat.iconName || 'file-text' };
  } else {
    editingCatId.value = null;
    catForm.value = { code: '', name: '', description: '', iconName: 'file-text' };
  }
  showCategoryModal.value = true;
}

async function saveCategory() {
  try {
    if (editingCatId.value) {
      await axios.put(`/api/forms/categories/${editingCatId.value}`, catForm.value);
    } else {
      await axios.post('/api/forms/categories', catForm.value);
    }
    showCategoryModal.value = false;
    await loadData();
  } catch (err) {
    console.error('Failed to save category:', err);
  }
}

async function deleteCategory(id: number) {
  if (!confirm('Are you sure you want to delete this form category?')) return;
  try {
    await axios.delete(`/api/forms/categories/${id}`);
    if (selectedCategory.value?.id === id) selectedCategory.value = null;
    await loadData();
  } catch (err) {
    console.error('Failed to delete category:', err);
  }
}

function openFieldModal(field?: any) {
  if (field) {
    editingFieldId.value = field.id;
    fieldForm.value = {
      code: field.code,
      label: field.label,
      type: field.type,
      placeholder: field.placeholder || '',
      defaultValue: field.defaultValue || '',
      optionsText: field.options ? field.options.join(', ') : '',
      isRequired: Boolean(field.isRequired),
      sortOrder: field.sortOrder || 1
    };
  } else {
    editingFieldId.value = null;
    fieldForm.value = { code: '', label: '', type: 'TEXT', placeholder: '', defaultValue: '', optionsText: '', isRequired: false, sortOrder: categoryFields.value.length + 1 };
  }
  showFieldModal.value = true;
}

async function saveField() {
  if (!selectedCategory.value) return;
  try {
    const options = fieldForm.value.optionsText
      ? fieldForm.value.optionsText.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    const payload = {
      ...fieldForm.value,
      categoryId: selectedCategory.value.id,
      options
    };

    if (editingFieldId.value) {
      await axios.put(`/api/forms/fields/${editingFieldId.value}`, payload);
    } else {
      await axios.post('/api/forms/fields', payload);
    }
    showFieldModal.value = false;
    await selectCategory(selectedCategory.value);
  } catch (err) {
    console.error('Failed to save field:', err);
  }
}

async function deleteField(id: number) {
  if (!confirm('Are you sure you want to delete this field?')) return;
  try {
    await axios.delete(`/api/forms/fields/${id}`);
    if (selectedCategory.value) await selectCategory(selectedCategory.value);
  } catch (err) {
    console.error('Failed to delete field:', err);
  }
}

onMounted(() => {
  loadData();
});
</script>
