import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    // ─── Auth (public) ────────────────────────────────────────
    {
      path: '/login',
      name: 'login',
      component: () => import('@/pages/auth/LoginPage.vue'),
      meta: { requiresGuest: true },
    },
    // Registration disabled - users created by admin only
    // {
    //   path: '/register',
    //   name: 'register',
    //   component: () => import('@/pages/auth/RegisterPage.vue'),
    //   meta: { requiresGuest: true },
    // },
    {
      path: '/verify-email/:token',
      name: 'verify-email',
      component: () => import('@/pages/auth/VerifyEmailPage.vue'),
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: () => import('@/pages/auth/ForgotPasswordPage.vue'),
      meta: { requiresGuest: true },
    },
    {
      path: '/reset-password/:token',
      name: 'reset-password',
      component: () => import('@/pages/auth/ResetPasswordPage.vue'),
      meta: { requiresGuest: true },
    },

    // ─── User Dashboard ───────────────────────────────────────
    {
      path: '/',
      redirect: '/dashboard',
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('@/pages/dashboard/DashboardPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/devices',
      name: 'devices',
      component: () => import('@/pages/devices/DevicesPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/devices/add',
      name: 'devices-add',
      component: () => import('@/pages/devices/AddDevicePage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/devices/:id',
      name: 'device-detail',
      component: () => import('@/pages/devices/DetailedDeviceDashboard.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/history',
      name: 'history',
      component: () => import('@/pages/history/HistoryPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('@/pages/settings/SettingsPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/api-keys',
      name: 'api-keys',
      component: () => import('@/pages/settings/ApiKeysPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/mqtt-settings',
      name: 'mqtt-settings',
      component: () => import('@/pages/settings/MqttSettingsPage.vue'),
      meta: { requiresAuth: true },
    },

    // ─── Admin ────────────────────────────────────────────────
    {
      path: '/admin',
      redirect: '/admin/dashboard',
    },
    {
      path: '/admin/dashboard',
      name: 'admin-dashboard',
      component: () => import('@/pages/admin/AdminDashboardPage.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/users',
      name: 'admin-users',
      component: () => import('@/pages/admin/AdminUsersPage.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/devices',
      name: 'admin-devices',
      component: () => import('@/pages/admin/AdminDevicesPage.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/licenses',
      name: 'admin-licenses',
      component: () => import('@/pages/admin/AdminLicensesPage.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/api-management',
      name: 'admin-api-management',
      component: () => import('@/pages/admin/AdminApiManagementPage.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },

    // ─── 404 ──────────────────────────────────────────────────
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/pages/NotFoundPage.vue'),
    },
  ],
})

// Navigation guards
router.beforeEach(async (to, _from, next) => {
  const authStore = useAuthStore()

  // Initialize auth state on cold start
  if (!authStore.initialized) {
    await authStore.initAuth()
  }

  const isAuthenticated = authStore.isAuthenticated
  const isAdmin = authStore.isAdmin

  if (to.meta.requiresAuth && !isAuthenticated) {
    next({ name: 'login', query: { redirect: to.fullPath } })
    return
  }

  if (to.meta.requiresAdmin && !isAdmin) {
    next({ name: 'dashboard' })
    return
  }

  if (to.meta.requiresGuest && isAuthenticated) {
    next(isAdmin ? { name: 'admin-dashboard' } : { name: 'dashboard' })
    return
  }

  next()
})

export default router
