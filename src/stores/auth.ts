import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export interface PermissionItem {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApprove: boolean;
  canExport: boolean;
}

export interface User {
  id: number;
  username: string;
  employeeCode: string;
  fullName: string;
  email: string;
  companyName: string;
  departmentName: string;
  positionName: string;
  roleCode: string;
  roleName: string;
  permissions: Record<string, PermissionItem>;
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('npt_token'));
  const user = ref<User | null>(
    localStorage.getItem('npt_user') ? JSON.parse(localStorage.getItem('npt_user')!) : null
  );

  const isAuthenticated = computed(() => !!token.value);
  const currentUser = computed(() => user.value);
  const currentRole = computed(() => user.value?.roleName || 'Guest');

  function setAuth(data: { token: string; user: User }) {
    token.value = data.token;
    user.value = data.user;
    localStorage.setItem('npt_token', data.token);
    localStorage.setItem('npt_user', JSON.stringify(data.user));
  }

  function logout() {
    token.value = null;
    user.value = null;
    localStorage.removeItem('npt_token');
    localStorage.removeItem('npt_user');
  }

  function hasPermission(moduleCode: string, action: 'canView' | 'canCreate' | 'canEdit' | 'canDelete' | 'canApprove' | 'canExport' = 'canView'): boolean {
    if (!user.value) return false;
    if (user.value.roleCode === 'ADMIN') return true; // System Admin has full rights
    const modulePerm = user.value.permissions?.[moduleCode];
    if (!modulePerm) return false;
    return !!modulePerm[action];
  }

  return {
    token,
    user,
    isAuthenticated,
    currentUser,
    currentRole,
    setAuth,
    logout,
    hasPermission,
  };
});
