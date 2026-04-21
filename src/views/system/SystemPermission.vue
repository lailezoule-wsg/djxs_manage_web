<template>
  <el-card>
    <template #header>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span>权限点</span>
        <el-button type="primary" @click="openEdit()">新增</el-button>
      </div>
    </template>
    <el-table :data="list" border stripe>
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="code" label="权限码" min-width="180" />
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="type" label="类型" width="80">
        <template #default="{ row }">{{ row.type === 1 ? '菜单' : row.type === 2 ? '按钮' : '接口' }}</template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="80" />
      <el-table-column label="操作" width="140">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="onDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialog" :title="form.id ? '编辑权限' : '新增权限'" width="520px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="权限码"><el-input v-model="form.code" :disabled="!!form.id" /></el-form-item>
        <el-form-item label="名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="类型">
          <el-select v-model="form.type" style="width:100%"><el-option :value="1" label="菜单" /><el-option :value="2" label="按钮" /><el-option :value="3" label="接口" /></el-select>
        </el-form-item>
        <el-form-item label="排序"><el-input-number v-model="form.sort" /></el-form-item>
        <el-form-item label="状态"><el-switch v-model="form.status" :active-value="1" :inactive-value="0" /></el-form-item>
        <el-form-item label="备注"><el-input v-model="form.remark" type="textarea" /></el-form-item>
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
import { createPermission, deletePermission, fetchPermissionList, updatePermission } from '../../utils/api'
import { adminViewReloadSeq } from '../../utils/adminViewReload.js'

const route = useRoute()

const list = ref([])
const dialog = ref(false)
const form = reactive({ id: null, code: '', name: '', type: 1, parent_id: 0, sort: 0, status: 1, remark: '' })

const load = async () => {
  const data = await fetchPermissionList()
  list.value = data.list || []
}

const openEdit = (row) => {
  if (row) {
    Object.assign(form, { id: row.id, code: row.code, name: row.name, type: row.type, parent_id: row.parent_id, sort: row.sort, status: row.status, remark: row.remark || '' })
  } else {
    Object.assign(form, { id: null, code: '', name: '', type: 1, parent_id: 0, sort: 0, status: 1, remark: '' })
  }
  dialog.value = true
}

const submit = async () => {
  if (form.id) {
    await updatePermission(form.id, { name: form.name, type: form.type, parent_id: form.parent_id, sort: form.sort, status: form.status, remark: form.remark, code: form.code })
  } else {
    await createPermission({ code: form.code, name: form.name, type: form.type, parent_id: form.parent_id, sort: form.sort, status: form.status, remark: form.remark })
  }
  ElMessage.success('保存成功')
  dialog.value = false
  load()
}

const onDelete = async (row) => {
  await ElMessageBox.confirm('确定删除？', '提示')
  await deletePermission(row.id)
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
    if (route.path !== '/system/permissions') return
    load()
  },
  { flush: 'post' }
)
</script>
