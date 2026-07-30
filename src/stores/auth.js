import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
export const useAuthStore = defineStore('auth', () => {
    const token = ref(localStorage.getItem('npt_token'));
    const user = ref(localStorage.getItem('npt_user') ? JSON.parse(localStorage.getItem('npt_user')) : null);
    const isAuthenticated = computed(() => !!token.value);
    const currentUser = computed(() => user.value);
    const currentRole = computed(() => user.value?.roleName || 'Guest');
    function setAuth(data) {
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
    function hasPermission(moduleCode, action = 'canView') {
        if (!user.value)
            return false;
        if (user.value.roleCode === 'ADMIN')
            return true; // System Admin has full rights
        const modulePerm = user.value.permissions?.[moduleCode];
        if (!modulePerm)
            return false;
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
