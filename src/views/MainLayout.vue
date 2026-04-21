<template>
  <el-container class="admin-shell" style="height: 100vh">
    <el-aside width="252px" class="admin-sidenav">
      <div class="admin-sidenav__inner">
        <div class="admin-sidenav__brand">
          <div class="admin-sidenav__mark" aria-hidden="true">
            <span class="admin-sidenav__mark-dot" />
          </div>
          <div class="admin-sidenav__brand-text">
            <span class="admin-sidenav__name">DJXS</span>
            <span class="admin-sidenav__tag">Admin</span>
          </div>
          <p class="admin-sidenav__desc">内容与业务运营控制台</p>
        </div>

        <el-scrollbar class="admin-sidenav__scroll">
          <el-menu
            class="admin-side-menu"
            :default-active="activePath"
            :default-openeds="defaultOpeneds"
            :unique-opened="true"
            @select="onSideMenuSelect"
            background-color="transparent"
            text-color="#94a3b8"
            active-text-color="#5eead4"
          >
            <AdminMenuNode v-for="item in menuTree" :key="item.id" :item="item" />
          </el-menu>
        </el-scrollbar>

        <div class="admin-sidenav__foot">
          <span class="admin-sidenav__ver">v1</span>
          <span class="admin-sidenav__muted">ThinkPHP · Vue</span>
        </div>
      </div>
    </el-aside>

    <el-container direction="vertical">
      <el-header height="56px" class="admin-topbar" style="padding: 0 20px 0 24px">
        <div>
          <div class="admin-topbar__route">{{ pageTitle }}</div>
          <div class="admin-topbar__hint">{{ routeHint }}</div>
        </div>
        <div class="admin-topbar__right">
          <div v-if="currentUser.username" class="admin-topbar__user">
            <el-avatar :size="30" class="admin-topbar__avatar">{{ currentUser.username.slice(0, 1).toUpperCase() }}</el-avatar>
            <div class="admin-topbar__user-meta">
              <div class="admin-topbar__user-name">{{ currentUser.username }}</div>
              <div class="admin-topbar__user-role">{{ currentUser.roles.join(' / ') || '普通管理员' }}</div>
            </div>
          </div>
          <el-button class="admin-btn-exit" round plain @click="logout">
            <el-icon style="margin-right: 6px"><SwitchButton /></el-icon>
            退出登录
          </el-button>
        </div>
      </el-header>
      <el-main class="admin-main">
        <router-view v-slot="{ Component }">
          <!-- 不用 out-in：子路由多为懒加载，离场后再进场会导致右侧长时间空白 -->
          <transition name="admin-fade">
            <component :is="Component" :key="route.fullPath" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { SwitchButton } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AdminMenuNode from '../components/AdminMenuNode.vue'
import { bumpAdminViewReload } from '../utils/adminViewReload'
import { fetchAuthMenus, fetchAdminProfile } from '../utils/api'
import { normalizeAdminMenuTree } from '../utils/normalizeAdminMenus'
import { adminPerfLog, isAdminPerfDebugEnabled } from '../utils/perfDebug.js'

const route = useRoute()
const router = useRouter()
const activePath = computed(() => route.path)
const menuTree = ref([])
const currentUser = ref({ id: 0, username: '', roles: [] })

function menuIndex(node) {
  return `sub-${node?.id}`
}

function findOpeneds(menus, path, trail = []) {
  for (const n of menus || []) {
    const nextTrail = n.children?.length ? [...trail, menuIndex(n)] : trail
    if (n.path === path) return trail
    if (n.children?.length) {
      const got = findOpeneds(n.children, path, nextTrail)
      if (got) return got
    }
  }
  return null
}

function findMenuTitle(menus, path) {
  for (const n of menus || []) {
    if (n.path === path) return n.name
    if (n.children?.length) {
      const t = findMenuTitle(n.children, path)
      if (t) return t
    }
  }
  return ''
}

const pageTitle = computed(() => {
  if (route.path === '/dramas/meta') return '短剧分类与标签'
  if (route.path === '/dramas/audit') return '短剧审核'
  if (route.path === '/novels/meta') return '小说分类与标签'
  if (route.path === '/novels/audit') return '小说审核'
  if (route.path === '/distribution/records') return '分销记录'
  if (route.path === '/distribution/withdraw') return '提现审核'
  if (route.path === '/distribution/config') return '分销配置'
  if (route.path === '/site-notice') return '站内公告'
  const t = findMenuTitle(menuTree.value, route.path)
  return t || '工作台'
})

const defaultOpeneds = computed(() => {
  const got = findOpeneds(menuTree.value, route.path)
  return Array.isArray(got) ? got : []
})

/**
 * 侧栏菜单选中：显式 router.push（不依赖 el-menu 的 router 属性）。
 * 原因：菜单 path 若缺少前导 /，Vue Router 会按「相对路径」解析，导致无法匹配路由、右侧不挂载、无接口请求。
 */
const onSideMenuSelect = (index) => {
  const raw = String(index || '').trim()
  if (!raw || raw.startsWith('sub-')) {
    if (isAdminPerfDebugEnabled()) {
      adminPerfLog('menu.select.ignored', { raw, reason: 'submenu-node-or-empty', currentPath: route.path })
    }
    return
  }
  let idx = raw
  if (!idx.startsWith('/')) idx = `/${idx}`
  if (isAdminPerfDebugEnabled()) {
    adminPerfLog('menu.select', { raw, normalized: idx, currentPath: route.path })
  }
  if (idx === route.path) {
    if (isAdminPerfDebugEnabled()) {
      adminPerfLog('menu.select.reload-current', { path: idx })
    }
    bumpAdminViewReload()
    return
  }
  const resolved = router.resolve(idx)
  if (!resolved.matched.length) {
    ElMessage.error('该菜单路径未匹配到页面，请在「系统管理-菜单」中检查路径（需与路由一致，如 /dramas/list）')
    return
  }
  if (isAdminPerfDebugEnabled()) {
    adminPerfLog('menu.select.push.start', { to: idx, from: route.path })
  }
  router.push(idx).catch((e) => {
    if (isAdminPerfDebugEnabled()) {
      adminPerfLog('menu.select.push.error', {
        to: idx,
        from: route.path,
        name: e?.name,
        message: e?.message || ''
      })
    }
    if (e?.name === 'NavigationDuplicated') {
      bumpAdminViewReload()
    }
  })
}

watch(
  () => route.fullPath,
  (to, from) => {
    // 路由确认切换后统一发一次刷新信号，兜底页面内 watch/onMounted 时序问题
    if (to !== from && to !== '/login') {
      bumpAdminViewReload()
    }
    if (!isAdminPerfDebugEnabled()) return
    adminPerfLog('menu.route.changed', { from, to })
  }
)

const routeHint = computed(() => {
  const p = route.path
  if (p.startsWith('/system')) return '系统 · 权限与账号安全'
  if (p.startsWith('/users') || p.startsWith('/members')) return '用户列表 · 会员等级配置'
  if (p.startsWith('/content') || p.startsWith('/dramas') || p.startsWith('/novels') || p.startsWith('/news')) return '内容资产与审核'
  if (p.startsWith('/orders')) return '交易与售后'
  if (p.startsWith('/distribution')) return '分销 · 记录与提现'
  if (p === '/dashboard') return '数据总览 · 实时指标'
  return '业务管理'
})

const loadMenus = async () => {
  try {
    const raw = localStorage.getItem('admin_menus')
    if (raw) {
      try {
        menuTree.value = normalizeAdminMenuTree(JSON.parse(raw))
      } catch {
        menuTree.value = []
      }
    }
    const data = await fetchAuthMenus()
    if (data.menus && data.menus.length) {
      menuTree.value = normalizeAdminMenuTree(data.menus)
      localStorage.setItem('admin_menus', JSON.stringify(menuTree.value))
    }
  } catch {
    /* 未登录等由 request 拦截 */
  }
}

const loadCurrentUser = async () => {
  try {
    const profile = await fetchAdminProfile()
    currentUser.value = {
      id: Number(profile?.id || 0),
      username: String(profile?.username || ''),
      roles: Array.isArray(profile?.roles) ? profile.roles.map((x) => String(x)) : []
    }
  } catch {
    currentUser.value = { id: 0, username: '', roles: [] }
  }
}

onMounted(() => {
  loadMenus()
  loadCurrentUser()
})

const logout = () => {
  localStorage.removeItem('admin_token')
  localStorage.removeItem('admin_menus')
  router.replace('/login')
}
</script>

<style scoped>
.admin-shell {
  background: var(--admin-main-bg);
}

.admin-sidenav__brand {
  padding: 22px 18px 18px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
}

.admin-sidenav__mark {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(45, 212, 191, 0.35), rgba(56, 189, 248, 0.25));
  border: 1px solid rgba(94, 234, 212, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.35);
}

.admin-sidenav__mark-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: linear-gradient(180deg, #5eead4, #38bdf8);
  box-shadow: 0 0 18px rgba(94, 234, 212, 0.75);
}

.admin-sidenav__brand-text {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.admin-sidenav__name {
  font-family: var(--admin-font-display);
  font-size: 1.35rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #f1f5f9;
}

.admin-sidenav__tag {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #5eead4;
  opacity: 0.9;
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(45, 212, 191, 0.12);
  border: 1px solid rgba(45, 212, 191, 0.25);
}

.admin-sidenav__desc {
  margin: 10px 0 0;
  font-size: 12px;
  line-height: 1.45;
  color: #64748b;
}

.admin-sidenav__scroll {
  flex: 1;
  padding: 10px 0 16px;
}

.admin-sidenav__foot {
  padding: 12px 18px 16px;
  border-top: 1px solid rgba(148, 163, 184, 0.1);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  color: #475569;
}

.admin-sidenav__ver {
  font-family: var(--admin-font-display);
  font-weight: 600;
  color: #64748b;
}

.admin-sidenav__muted {
  opacity: 0.85;
}

.admin-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.admin-topbar__right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.admin-topbar__user {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px 4px 4px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.3);
  background: rgba(255, 255, 255, 0.55);
}

.admin-topbar__avatar {
  background: linear-gradient(135deg, rgba(45, 212, 191, 0.9), rgba(56, 189, 248, 0.9));
  color: #fff;
  font-weight: 700;
}

.admin-topbar__user-meta {
  min-width: 0;
}

.admin-topbar__user-name {
  font-size: 12px;
  font-weight: 600;
  color: #0f172a;
  line-height: 1.2;
}

.admin-topbar__user-role {
  font-size: 11px;
  color: #64748b;
  line-height: 1.2;
  max-width: 220px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.admin-btn-exit {
  border-color: rgba(148, 163, 184, 0.45) !important;
  color: #475569 !important;
}

.admin-btn-exit:hover {
  border-color: #f87171 !important;
  color: #dc2626 !important;
  background: rgba(254, 226, 226, 0.5) !important;
}

.admin-fade-enter-active,
.admin-fade-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.admin-fade-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.admin-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
