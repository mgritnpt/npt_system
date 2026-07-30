import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/login',
            name: 'Login',
            component: () => import('@/views/auth/LoginView.vue'),
            meta: { requiresAuth: false },
        },
        {
            path: '/',
            component: () => import('@/components/layout/AppLayout.vue'),
            meta: { requiresAuth: true },
            children: [
                {
                    path: '',
                    redirect: '/dashboard',
                },
                {
                    path: 'dashboard',
                    name: 'Dashboard',
                    component: () => import('@/views/DashboardView.vue'),
                },
                // Request Management
                {
                    path: 'requests/create',
                    name: 'CreateRequest',
                    component: () => import('@/views/requests/CreateRequestView.vue'),
                },
                {
                    path: 'requests/my',
                    name: 'MyRequests',
                    component: () => import('@/views/requests/MyRequestsView.vue'),
                },
                {
                    path: 'requests/pending',
                    name: 'PendingTasks',
                    component: () => import('@/views/requests/PendingTasksView.vue'),
                },
                {
                    path: 'requests/history',
                    name: 'AllHistory',
                    component: () => import('@/views/requests/AllHistoryView.vue'),
                },
                // Organization & Master Data
                {
                    path: 'organization/structure',
                    name: 'OrganizationMaster',
                    component: () => import('@/views/organization/OrganizationMasterView.vue'),
                },
                {
                    path: 'organization/users',
                    name: 'UserManagement',
                    component: () => import('@/views/organization/UserManagementView.vue'),
                },
                // System Settings
                {
                    path: 'settings/forms',
                    name: 'FormDesignerSettings',
                    component: () => import('@/views/settings/FormDesignerSettingsView.vue'),
                },
                {
                    path: 'settings/roles',
                    name: 'RolesPermissions',
                    component: () => import('@/views/settings/RolesPermissionsView.vue'),
                },
                {
                    path: 'settings/delegations',
                    name: 'Delegations',
                    component: () => import('@/views/settings/DelegationManagementView.vue'),
                },
                {
                    path: 'settings/ldap',
                    name: 'LDAPConfig',
                    component: () => import('@/views/settings/LDAPConfigView.vue'),
                },
                {
                    path: 'settings/smtp',
                    name: 'SMTPConfig',
                    component: () => import('@/views/settings/SMTPConfigView.vue'),
                },
                {
                    path: 'settings/database',
                    name: 'DBConfig',
                    component: () => import('@/views/settings/DBConfigView.vue'),
                },
                {
                    path: 'logs/audit',
                    name: 'AuditLogs',
                    component: () => import('@/views/logs/AuditLogsView.vue'),
                },
            ],
        },
    ],
});
router.beforeEach((to, from, next) => {
    const authStore = useAuthStore();
    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
        next('/login');
    }
    else if (to.path === '/login' && authStore.isAuthenticated) {
        next('/dashboard');
    }
    else {
        next();
    }
});
export default router;
