import { createRouter, createWebHistory } from 'vue-router'
import { nextTick } from 'vue'
import MainLayout from '../views/MainLayout.vue'
import { adminPerfLog, isAdminPerfDebugEnabled } from '../utils/perfDebug.js'
import { secureStorage } from '../utils/secureStorage'

const routes = [
  { path: '/login', component: () => import('../views/Login.vue') },
  {
    path: '/',
    component: MainLayout,
    children: [
      { path: '', redirect: '/dashboard' },
      { path: 'content', redirect: '/dramas/list' },
      { path: 'user-center', redirect: '/users' },
      { path: 'order-member', redirect: '/orders' },
      { path: 'ad-center', redirect: '/ad-positions' },
      { path: 'system-config', redirect: '/configs' },
      { path: 'dashboard', component: () => import('../views/Dashboard.vue') },
      { path: 'users', component: () => import('../views/UserList.vue') },
      { path: 'dramas', redirect: '/dramas/list' },
      { path: 'dramas/list', name: 'AdminDramaList', component: () => import('../views/DramaList.vue') },
      { path: 'dramas/meta', component: () => import('../views/ContentAudit.vue'), props: { scope: 'drama', mode: 'meta' } },
      { path: 'dramas/audit', component: () => import('../views/ContentAudit.vue'), props: { scope: 'drama', mode: 'audit' } },
      { path: 'novels', redirect: '/novels/list' },
      { path: 'novels/list', component: () => import('../views/NovelList.vue') },
      { path: 'novels/meta', component: () => import('../views/ContentAudit.vue'), props: { scope: 'novel', mode: 'meta' } },
      { path: 'novels/audit', component: () => import('../views/ContentAudit.vue'), props: { scope: 'novel', mode: 'audit' } },
      { path: 'orders', component: () => import('../views/OrderList.vue') },
      { path: 'members', component: () => import('../views/MemberLevel.vue') },
      { path: 'distribution', redirect: '/distribution/records' },
      { path: 'distribution/records', component: () => import('../views/DistributionRecords.vue') },
      { path: 'distribution/withdraw', component: () => import('../views/DistributionWithdraw.vue') },
      { path: 'distribution/config', component: () => import('../views/DistributionConfig.vue') },
      { path: 'ad-positions', component: () => import('../views/AdPosition.vue') },
      { path: 'ads', component: () => import('../views/AdList.vue') },
      { path: 'news', component: () => import('../views/NewsList.vue') },
      { path: 'flash-sale', redirect: '/flash-sale/activities' },
      { path: 'flash-sale/activities', component: () => import('../views/FlashSaleActivity.vue') },
      { path: 'flash-sale/orders', component: () => import('../views/FlashSaleOrder.vue') },
      { path: 'flash-sale/stats', component: () => import('../views/FlashSaleStats.vue') },
      { path: 'channel-distribution', redirect: '/channel-distribution/tasks' },
      { path: 'channel-distribution/tasks', component: () => import('../views/ChannelDistributionTask.vue') },
      { path: 'channel-distribution/callbacks', component: () => import('../views/ChannelDistributionCallback.vue') },
      { path: 'channel-distribution/channels', component: () => import('../views/ChannelDistributionChannel.vue') },
      { path: 'channel-distribution/accounts', component: () => import('../views/ChannelDistributionAccount.vue') },
      { path: 'configs', component: () => import('../views/ConfigList.vue') },
      { path: 'site-notice', component: () => import('../views/SiteNotice.vue') },
      { path: 'content-audit', redirect: '/dramas/meta' },
      { path: 'content-audit/drama', redirect: '/dramas/meta' },
      { path: 'content-audit/novel', redirect: '/novels/meta' },
      { path: 'system/permissions', component: () => import('../views/system/SystemPermission.vue') },
      { path: 'system/menus', component: () => import('../views/system/SystemMenu.vue') },
      { path: 'system/roles', component: () => import('../views/system/SystemRole.vue') },
      { path: 'system/admin-users', component: () => import('../views/system/SystemAdminUser.vue') }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

const perfNav = { startedAt: 0, from: '', to: '' }

router.beforeEach((to, from, next) => {
  if (isAdminPerfDebugEnabled()) {
    perfNav.startedAt = performance.now()
    perfNav.from = from.fullPath
    perfNav.to = to.fullPath
  }
  if (to.path === '/login') return next()
  const token = secureStorage.getToken()
  if (!token) return next('/login')
  next()
})

router.beforeResolve((to, from, next) => {
  if (isAdminPerfDebugEnabled() && perfNav.startedAt) {
    adminPerfLog('route.beforeResolve', {
      to: to.fullPath,
      from: from.fullPath,
      ms: Math.round(performance.now() - perfNav.startedAt)
    })
  }
  next()
})

router.afterEach((to, from) => {
  if (!isAdminPerfDebugEnabled() || !perfNav.startedAt) return
  const committedMs = Math.round(performance.now() - perfNav.startedAt)
  adminPerfLog('route.afterEach', {
    to: to.fullPath,
    from: from.fullPath,
    committedMs
  })
  nextTick(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        adminPerfLog('route.paintApprox', {
          to: to.fullPath,
          from: from.fullPath,
          paintApproxMs: Math.round(performance.now() - perfNav.startedAt)
        })
      })
    })
  })
})

export default router
