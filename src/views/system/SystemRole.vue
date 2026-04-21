<template>
  <el-card>
    <template #header>
      <div style="display: flex; justify-content: space-between; align-items: center">
        <span>角色与权限</span>
        <el-button type="primary" @click="openEdit()">新增角色</el-button>
      </div>
    </template>
    <el-table :data="roles" border>
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="code" label="编码" min-width="120" />
      <el-table-column prop="name" label="名称" min-width="120" />
      <el-table-column label="类型" width="100">
        <template #default="{ row }">
          <el-tag v-if="row.is_system" type="danger" size="small">系统内置</el-tag>
          <el-tag v-else type="info" size="small">自定义</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="80" />
      <el-table-column label="操作" width="260" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :disabled="row.code === 'super_admin'" @click="openPerm(row)">分配权限</el-button>
          <el-button link type="primary" :disabled="row.code === 'super_admin'" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" :disabled="row.code === 'super_admin'" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="editDialog" :title="form.id ? '编辑角色' : '新增角色'" width="480px">
      <el-form :model="form" label-width="88px">
        <el-form-item label="编码"
          ><el-input v-model="form.code" :disabled="!!form.id && form.code === 'super_admin'" placeholder="英文标识"
        /></el-form-item>
        <el-form-item label="名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="状态"
          ><el-switch v-model="form.status" :active-value="1" :inactive-value="0"
        /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDialog = false">取消</el-button>
        <el-button type="primary" @click="saveRole">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="permDialog" title="分配权限" width="640px">
      <el-checkbox-group v-model="checkedIds" style="display: flex; flex-direction: column; gap: 8px; max-height: 420px; overflow: auto">
        <el-checkbox v-for="p in allPerms" :key="p.id" :value="p.id">{{ p.code }} — {{ p.name }}</el-checkbox>
      </el-checkbox-group>
      <template #footer>
        <el-button @click="permDialog = false">取消</el-button>
        <el-button type="primary" @click="savePerm">保存</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  createRole,
  deleteRole,
  fetchPermissionList,
  fetchRoleList,
  fetchRolePermissions,
  saveRolePermissions,
  updateRole
} from '../../utils/api'
import { adminViewReloadSeq } from '../../utils/adminViewReload.js'

const route = useRoute()
const roles = ref([])
const allPerms = ref([])
const permDialog = ref(false)
const editDialog = ref(false)
const currentRoleId = ref(0)
const checkedIds = ref([])
const form = reactive({ id: null, code: '', name: '', status: 1 })

const load = async () => {
  const [r, p] = await Promise.all([fetchRoleList(), fetchPermissionList()])
  roles.value = r.list || []
  allPerms.value = p.list || []
}

const openEdit = (row = null) => {
  if (row) {
    if (row.code === 'super_admin') return
    Object.assign(form, { id: row.id, code: row.code, name: row.name, status: row.status })
  } else {
    Object.assign(form, { id: null, code: '', name: '', status: 1 })
  }
  editDialog.value = true
}

const saveRole = async () => {
  if (form.id) {
    await updateRole(form.id, { code: form.code, name: form.name, status: form.status })
  } else {
    await createRole({ code: form.code, name: form.name, status: form.status })
  }
  ElMessage.success('已保存')
  editDialog.value = false
  load()
}

const remove = async (row) => {
  if (row.code === 'super_admin') return
  await ElMessageBox.confirm('确定删除该角色？需确保无管理员绑定。', '提示')
  await deleteRole(row.id)
  ElMessage.success('已删除')
  load()
}

const openPerm = async (row) => {
  if (row.code === 'super_admin') return
  currentRoleId.value = row.id
  const data = await fetchRolePermissions(row.id)
  checkedIds.value = (data.permission_ids || []).slice()
  permDialog.value = true
}

const savePerm = async () => {
  await saveRolePermissions(currentRoleId.value, { permission_ids: checkedIds.value })
  ElMessage.success('已保存')
  permDialog.value = false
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
    if (route.path !== '/system/roles') return
    load()
  },
  { flush: 'post' }
)
</script>
