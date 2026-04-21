import { ref } from 'vue'

/** 侧栏重复点击当前菜单时递增，用于强制刷新右侧页面数据 */
export const adminViewReloadSeq = ref(0)

export function bumpAdminViewReload() {
  adminViewReloadSeq.value += 1
}
