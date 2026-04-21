<template>
  <el-card>
    <template #header>
      <div style="display: flex; justify-content: space-between; align-items: center">
        <div style="display: flex; align-items: center; gap: 12px">
          <span>管理员与角色</span>
          <el-switch
            v-model="includeSystemUsers"
            active-text="显示系统管理员"
            inactive-text="隐藏系统管理员"
            inline-prompt
            @change="load"
          />
        </div>
        <el-button type="primary" @click="openUser()">新增管理员</el-button>
      </div>
    </template>
    <el-table :data="users" border>
      <el-table-column label="序号" width="70">
        <template #default="{ $index }">{{ $index + 1 }}</template>
      </el-table-column>
      <el-table-column prop="username" label="账号" min-width="100" />
      <el-table-column prop="real_name" label="姓名" min-width="100" />
      <el-table-column prop="mobile" label="手机" width="120" />
      <el-table-column label="角色" min-width="220">
        <template #default="{ row }">
          <template v-if="row.roles?.length">
            <el-tag v-for="r in row.roles" :key="r.id" size="small" style="margin-right: 4px; margin-bottom: 2px">
              {{ r.name || r.code }}
            </el-tag>
          </template>
          <span v-else style="color: var(--el-text-color-secondary)">—</span>
        </template>
      </el-table-column>
      <el-table-column label="类型" width="100">
        <template #default="{ row }">
          <el-tag v-if="row.is_protected" type="danger" size="small">系统管理员</el-tag>
          <el-tag v-else type="info" size="small">普通</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="80">
        <template #default="{ row }">
          <el-tag :type="Number(row.status) === 1 ? 'success' : 'info'" size="small">
            {{ Number(row.status) === 1 ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="last_login_time" label="最近登录" width="160" />
      <el-table-column label="操作" width="260" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :disabled="row.is_protected" @click="openRoles(row)">分配角色</el-button>
          <el-button link type="primary" :disabled="row.is_protected" @click="openUser(row)">编辑</el-button>
          <el-button link type="danger" :disabled="row.is_protected" @click="removeUser(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="userDialog" :title="userForm.id ? '编辑管理员' : '新增管理员'" width="480px">
      <el-form :model="userForm" label-width="96px">
        <el-form-item label="账号"><el-input v-model="userForm.username" :disabled="!!userForm.id" /></el-form-item>
        <el-form-item :label="userForm.id ? '新密码' : '密码'">
          <el-input v-model="userForm.password" type="password" show-password placeholder="编辑时留空表示不修改" />
        </el-form-item>
        <el-form-item label="姓名"><el-input v-model="userForm.real_name" /></el-form-item>
        <el-form-item label="手机"><el-input v-model="userForm.mobile" /></el-form-item>
        <el-form-item label="状态"
          ><el-switch v-model="userForm.status" :active-value="1" :inactive-value="0"
        /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="userDialog = false">取消</el-button>
        <el-button type="primary" @click="saveUser">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="roleDialog" title="分配角色" width="480px">
      <el-alert
        v-if="roleTargetProtected"
        type="warning"
        :closable="false"
        show-icon
        style="margin-bottom: 12px"
        title="系统管理员的角色不可在此修改"
      />
      <el-checkbox-group v-model="checkedRoleIds" style="display: flex; flex-direction: column; gap: 8px">
        <el-checkbox v-for="r in allRoles" :key="r.id" :label="r.id" :disabled="roleTargetProtected">{{ r.code }} — {{ r.name }}</el-checkbox>
      </el-checkbox-group>
      <template #footer>
        <el-button @click="roleDialog = false">取消</el-button>
        <el-button type="primary" :disabled="roleTargetProtected" @click="saveRoles">保存</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  createAdminUser,
  deleteAdminUser,
  fetchAdminUserList,
  fetchAdminUserRoles,
  fetchRoleList,
  saveAdminUserRoles,
  updateAdminUser
} from '../../utils/api'
import { adminViewReloadSeq } from '../../utils/adminViewReload.js'

const route = useRoute()
const users = ref([])
const allRoles = ref([])
const roleDialog = ref(false)
const userDialog = ref(false)
const currentUserId = ref(0)
const checkedRoleIds = ref([])
const roleTargetProtected = ref(false)
const includeSystemUsers = ref(false)
const userForm = reactive({ id: null, username: '', password: '', real_name: '', mobile: '', status: 1 })

const load = async () => {
  const [u, r] = await Promise.allSettled([
    fetchAdminUserList({ page: 1, page_size: 20, include_system: includeSystemUsers.value ? 1 : 0 }),
    fetchRoleList()
  ])
  users.value = u.status === 'fulfilled' ? u.value.list || [] : []
  allRoles.value = r.status === 'fulfilled' ? r.value.list || [] : []
}

const openUser = (row = null) => {
  if (row?.is_protected) return
  if (row) {
    Object.assign(userForm, {
      id: row.id,
      username: row.username,
      password: '',
      real_name: row.real_name || '',
      mobile: row.mobile || '',
      status: row.status
    })
  } else {
    Object.assign(userForm, { id: null, username: '', password: '', real_name: '', mobile: '', status: 1 })
  }
  userDialog.value = true
}

const saveUser = async () => {
  if (userForm.id) {
    const payload = {
      real_name: userForm.real_name,
      mobile: userForm.mobile,
      status: userForm.status
    }
    if (userForm.password) payload.password = userForm.password
    await updateAdminUser(userForm.id, payload)
  } else {
    if (!userForm.password || userForm.password.length < 6) {
      ElMessage.warning('请设置至少 6 位密码')
      return
    }
    await createAdminUser({
      username: userForm.username,
      password: userForm.password,
      real_name: userForm.real_name || undefined,
      mobile: userForm.mobile || undefined,
      status: userForm.status
    })
  }
  ElMessage.success('已保存')
  userDialog.value = false
  load()
}

const removeUser = async (row) => {
  if (row.is_protected) return
  await ElMessageBox.confirm('确定删除该管理员？', '提示')
  await deleteAdminUser(row.id)
  ElMessage.success('已删除')
  load()
}

const openRoles = async (row) => {
  currentUserId.value = row.id
  const data = await fetchAdminUserRoles(row.id)
  checkedRoleIds.value = (data.role_ids || []).map((id) => Number(id))
  roleTargetProtected.value = !!data.is_protected
  roleDialog.value = true
}

const saveRoles = async () => {
  if (roleTargetProtected.value) return
  await saveAdminUserRoles(currentUserId.value, { role_ids: checkedRoleIds.value })
  ElMessage.success('已保存')
  roleDialog.value = false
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
    if (route.path !== '/system/admin-users') return
    load()
  },
  { flush: 'post' }
)
</script>
