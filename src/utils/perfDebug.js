/**
 * 轻量性能埋点（默认关闭）
 *
 * 开启方式（任选其一）：
 * - localStorage.setItem('admin_perf_debug', '1')
 * - window.__DJXS_ADMIN_PERF__ = true
 *
 * 关闭：
 * - localStorage.removeItem('admin_perf_debug')
 */
export function isAdminPerfDebugEnabled() {
  try {
    if (typeof window !== 'undefined' && window.__DJXS_ADMIN_PERF__ === true) return true
    return localStorage.getItem('admin_perf_debug') === '1'
  } catch {
    return false
  }
}

export function adminPerfLog(label, payload = {}) {
  if (!isAdminPerfDebugEnabled()) return
  console.info(`[admin-perf] ${label}`, payload)
}
