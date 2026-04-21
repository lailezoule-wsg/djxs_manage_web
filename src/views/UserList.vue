<template>
  <el-card>
    <el-form inline>
      <el-form-item label="手机号"><el-input v-model="query.mobile" clearable placeholder="模糊" /></el-form-item>
      <el-form-item label="昵称"><el-input v-model="query.nickname" clearable placeholder="模糊" /></el-form-item>
      <el-form-item label="状态">
        <el-select v-model="query.status" clearable placeholder="全部" style="width: 120px">
          <el-option label="启用" :value="1" />
          <el-option label="禁用" :value="0" />
        </el-select>
      </el-form-item>
      <el-form-item><el-button type="primary" @click="load">查询</el-button></el-form-item>
    </el-form>
    <el-table :data="list" border stripe style="width: 100%" max-height="560">
      <el-table-column prop="id" label="ID" width="72" fixed />
      <el-table-column label="头像" width="80">
        <template #default="{ row }">
          <el-avatar :size="36" :src="avatarUrl(row.avatar)">{{ row.nickname?.slice(0, 1) || 'U' }}</el-avatar>
        </template>
      </el-table-column>
      <el-table-column prop="username" label="用户名" min-width="120" show-overflow-tooltip />
      <el-table-column prop="mobile" label="手机号" width="120" />
      <el-table-column prop="nickname" label="昵称" min-width="120" show-overflow-tooltip />
      <el-table-column label="会员等级" min-width="120">
        <template #default="{ row }">
          <el-tag size="small" :type="row.member_level_name ? 'warning' : 'info'">
            {{ row.member_level_name || '普通用户' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="reg_time" label="注册时间" width="160" />
      <el-table-column label="状态" width="72">
        <template #default="{ row }">{{ row.status === 1 ? '启用' : '禁用' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="240" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="openDetail(row)">详情</el-button>
          <el-button size="small" @click="changeStatus(row, 1)">启用</el-button>
          <el-button size="small" type="danger" @click="changeStatus(row, 0)">禁用</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination
      v-model:current-page="query.page"
      v-model:page-size="query.page_size"
      layout="total, sizes, prev, pager, next"
      :total="total"
      :page-sizes="[10, 20, 50]"
      style="margin-top: 12px"
      @current-change="load"
      @size-change="load"
    />

    <el-dialog v-model="detailDialog" title="用户详情" width="720px">
      <el-descriptions v-if="detail" :column="2" border>
        <el-descriptions-item label="用户ID">{{ detail.id }}</el-descriptions-item>
        <el-descriptions-item label="用户名">{{ detail.username || '-' }}</el-descriptions-item>
        <el-descriptions-item label="头像">
          <el-avatar :size="40" :src="avatarUrl(detail.avatar)">{{ detail.nickname?.slice(0, 1) || 'U' }}</el-avatar>
        </el-descriptions-item>
        <el-descriptions-item label="会员等级">{{ detail.member_level_name || '普通用户' }}</el-descriptions-item>
        <el-descriptions-item label="昵称">{{ detail.nickname || '-' }}</el-descriptions-item>
        <el-descriptions-item label="手机号">{{ detail.mobile || '-' }}</el-descriptions-item>
        <el-descriptions-item label="性别">{{ genderText(detail.gender) }}</el-descriptions-item>
        <el-descriptions-item label="生日">{{ detail.birthday || '-' }}</el-descriptions-item>
        <el-descriptions-item label="注册时间">{{ detail.reg_time || '-' }}</el-descriptions-item>
        <el-descriptions-item label="最后登录">{{ detail.last_login_time || '-' }}</el-descriptions-item>
        <el-descriptions-item label="会员有效期">
          {{ detail.member_start_time && detail.member_end_time ? `${detail.member_start_time} ~ ${detail.member_end_time}` : '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="状态">{{ detail.status === 1 ? '启用' : '禁用' }}</el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button @click="detailDialog = false">关闭</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { fetchUserDetail, fetchUsers, updateUserStatus } from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'

const route = useRoute()

const list = ref([])
const total = ref(0)
const detailDialog = ref(false)
const detail = ref(null)
const query = reactive({ page: 1, page_size: 20, mobile: '', nickname: '', status: '' })

const genderText = (g) => {
  const n = Number(g)
  if (n === 1) return '男'
  if (n === 2) return '女'
  return '未知'
}

const load = async () => {
  const data = await fetchUsers(query)
  list.value = data.list || []
  total.value = data.total || 0
}

const avatarUrl = (avatar) => {
  const src = String(avatar || '').trim()
  if (!src) return ''
  if (/^https?:\/\//i.test(src)) return src
  if (src.startsWith('//')) return `${window.location.protocol}${src}`
  return src.startsWith('/') ? src : `/${src}`
}

const openDetail = async (row) => {
  detail.value = await fetchUserDetail(row.id)
  detailDialog.value = true
}

const changeStatus = async (row, status) => {
  await updateUserStatus(row.id, { status })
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
    if (route.path !== '/users') return
    load()
  },
  { flush: 'post' }
)
</script>
