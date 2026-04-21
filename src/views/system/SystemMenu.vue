<template>
  <el-card>
    <template #header>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span>菜单</span>
        <el-button type="primary" @click="openEdit()">新增</el-button>
      </div>
    </template>
    <el-table :data="flat" border stripe>
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="parent_id" label="父级" width="70" />
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="path" label="路径" min-width="140" />
      <el-table-column prop="component" label="组件" />
      <el-table-column prop="permission_code" label="权限码" min-width="140" />
      <el-table-column prop="sort" label="排序" width="80" />
      <el-table-column label="操作" width="140">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="onDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialog" :title="form.id ? '编辑菜单' : '新增菜单'" width="560px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="父级 ID"><el-input-number v-model="form.parent_id" :min="0" /></el-form-item>
        <el-form-item label="名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="路径"><el-input v-model="form.path" /></el-form-item>
        <el-form-item label="组件"><el-input v-model="form.component" placeholder="可选" /></el-form-item>
        <el-form-item label="图标"><el-input v-model="form.icon" placeholder="可选" /></el-form-item>
        <el-form-item label="权限码"><el-input v-model="form.permission_code" placeholder="目录可留空" /></el-form-item>
        <el-form-item label="排序"><el-input-number v-model="form.sort" /></el-form-item>
        <el-form-item label="显示"><el-switch v-model="form.visible" :active-value="1" :inactive-value="0" /></el-form-item>
        <el-form-item label="状态"><el-switch v-model="form.status" :active-value="1" :inactive-value="0" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialog = false">取消</el-button>
        <el-button type="primary" @click="submit">保存</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { createMenu, deleteMenu, fetchMenuListFlat, updateMenu } from '../../utils/api'
import { adminViewReloadSeq } from '../../utils/adminViewReload.js'

const route = useRoute()

const flat = ref([])
const dialog = ref(false)
const form = reactive({ id: null, parent_id: 0, name: '', path: '', component: '', icon: '', permission_code: '', sort: 0, visible: 1, status: 1 })

const load = async () => {
  const data = await fetchMenuListFlat()
  flat.value = data.list || []
}

const openEdit = (row) => {
  if (row) {
    Object.assign(form, { ...row, permission_code: row.permission_code || '' })
  } else {
    Object.assign(form, { id: null, parent_id: 0, name: '', path: '', component: '', icon: '', permission_code: '', sort: 0, visible: 1, status: 1 })
  }
  dialog.value = true
}

const submit = async () => {
  const payload = { ...form, permission_code: form.permission_code || null }
  if (form.id) {
    await updateMenu(form.id, payload)
  } else {
    await createMenu(payload)
  }
  ElMessage.success('保存成功')
  dialog.value = false
  load()
}

const onDelete = async (row) => {
  await ElMessageBox.confirm('确定删除？', '提示')
  await deleteMenu(row.id)
  ElMessage.success('已删除')
  load()
}

onMounted(load)
watch(
  () => route.fullPath,
  () => {
    load()
  },
  { flush: 'post' }
)
watch(
  adminViewReloadSeq,
  () => {
    if (route.path !== '/system/menus') return
    load()
  },
  { flush: 'post' }
)
</script>
