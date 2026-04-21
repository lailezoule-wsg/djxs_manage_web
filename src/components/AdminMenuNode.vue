<template>
  <el-sub-menu v-if="item.children && item.children.length" :index="subIndex">
    <template #title>
      <el-icon class="admin-menu-ico"><component :is="iconComp" /></el-icon>
      <span>{{ item.name }}</span>
    </template>
    <AdminMenuNode v-for="c in item.children" :key="c.id" :item="c" />
  </el-sub-menu>
  <el-menu-item v-else :index="leafIndex">
    <el-icon class="admin-menu-ico"><component :is="iconComp" /></el-icon>
    <span>{{ item.name }}</span>
  </el-menu-item>
</template>

<script setup>
import { computed } from 'vue'
import { getMenuIcon } from '../utils/menu-icons'
import AdminMenuNode from './AdminMenuNode.vue'

const props = defineProps({
  item: {
    type: Object,
    required: true
  }
})

const iconComp = computed(() => getMenuIcon(props.item.icon))

/** 子菜单索引不使用路由 path，避免与 router 模式冲突导致层级高亮异常 */
const subIndex = computed(() => `sub-${props.item.id}`)

/** 叶子菜单 index 必须与 Vue Router 绝对路径一致（含前导 /） */
const leafIndex = computed(() => {
  const p = String(props.item.path || '').trim()
  if (!p) return ''
  return p.startsWith('/') ? p : `/${p}`
})
</script>
