/**
 * 与后端 RbacService::normalizeMenuDisplayName 一致，修复缓存里的旧菜单名
 */

/** 必须与 Vue Router 绝对路径一致，否则 router.push('a/b') 会按相对路径解析导致无法匹配路由 */
function normalizeMenuPath(p) {
  const s = String(p || '').trim()
  if (!s) return ''
  return s.startsWith('/') ? s : `/${s}`
}

export function normalizeAdminMenuTree(nodes) {
  if (!Array.isArray(nodes)) return []
  const seenPath = new Set()
  const normalized = nodes
    .filter((n) => Number(n?.status ?? 1) !== 0 && Number(n?.visible ?? 1) !== 0)
    .filter((n) => {
      const path = normalizeMenuPath(n?.path)
      // 清理旧版“分类标签与审核”路径，避免层级显示混乱
      if (path === '/content-audit' || path === '/content-audit/drama' || path === '/content-audit/novel') {
        return false
      }
      if (!path) return true
      if (seenPath.has(path)) return false
      seenPath.add(path)
      return true
    })
    .map((n) => {
    const id = Number(n.id)
    const path = normalizeMenuPath(n.path)
    let name = n.name

    if (id === 20 || path === '/user-center') {
      name = '用户管理'
    } else if (id === 7 || path === '/members') {
      name = '会员等级'
    } else if (name === '用户与会员') {
      name = '用户管理'
    } else if (name === '会员管理' && path === '/members') {
      name = '会员等级'
    }

      const children = n.children?.length ? normalizeAdminMenuTree(n.children) : n.children
      return { ...n, path, name, children }
    })

  return normalized
}
