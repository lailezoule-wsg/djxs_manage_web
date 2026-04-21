<template>
  <div class="page-wrap">
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <el-select v-model="query.channel_code" placeholder="渠道" clearable style="width: 180px">
          <el-option
            v-for="item in channelOptions"
            :key="item.channel_code"
            :label="item.channel_name"
            :value="item.channel_code"
          />
        </el-select>
        <el-select v-model="query.status" placeholder="状态" clearable style="width: 120px">
          <el-option label="启用" :value="1" />
          <el-option label="停用" :value="0" />
        </el-select>
        <el-button type="primary" @click="fetchList">查询</el-button>
      </div>
    </el-card>

    <el-card shadow="never">
      <template #header>
        <div class="head">
          <span>渠道账号</span>
          <el-button type="primary" @click="openCreateDialog">新增账号</el-button>
        </div>
      </template>
      <el-table v-loading="loading" :data="list" stripe>
        <el-table-column label="渠道" width="180">
          <template #default="{ row }">
            <span>{{ channelNameOf(row.channel_code) }}</span>
            <span class="code-tip">({{ row.channel_code }})</span>
          </template>
        </el-table-column>
        <el-table-column prop="account_name" label="账号名称" min-width="140" />
        <el-table-column prop="account_key" label="账号标识" min-width="160" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="Number(row.status) === 1 ? 'success' : 'info'">{{ Number(row.status) === 1 ? '启用' : '停用' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="qps_limit" label="QPS" width="90" />
        <el-table-column prop="update_time" label="更新时间" min-width="160" />
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <el-space>
              <el-button link type="primary" @click="editRow(row)">编辑</el-button>
              <el-button link type="warning" @click="toggleStatus(row)">{{ Number(row.status) === 1 ? '停用' : '启用' }}</el-button>
              <el-button link @click="testAccount(row)">测试</el-button>
            </el-space>
          </template>
        </el-table-column>
      </el-table>
      <div class="pager">
        <el-pagination
          background
          layout="total, prev, pager, next"
          :total="total"
          :current-page="query.page"
          :page-size="query.page_size"
          @current-change="onPageChange"
        />
      </div>
    </el-card>

    <el-dialog v-model="editVisible" :title="form.id ? '编辑账号' : '新增账号'" width="640px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="120px">
        <el-form-item label="渠道">
          <el-select v-model="form.channel_code" :disabled="Boolean(form.id)">
            <el-option
              v-for="item in activeChannelOptions"
              :key="item.channel_code"
              :label="item.channel_name"
              :value="item.channel_code"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="账号名称"><el-input v-model="form.account_name" /></el-form-item>
        <el-form-item label="账号标识"><el-input v-model="form.account_key" :disabled="Boolean(form.id)" /></el-form-item>
        <el-form-item label="AppKey"><el-input v-model="form.app_key" /></el-form-item>
        <el-form-item label="AppSecret"><el-input v-model="form.app_secret_enc" show-password /></el-form-item>
        <el-form-item label="回调密钥"><el-input v-model="form.callback_secret_enc" show-password /></el-form-item>
        <el-form-item label="QPS"><el-input-number v-model="form.qps_limit" :min="1" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveAccount">保存</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ElMessage } from 'element-plus'
import { computed, onMounted, reactive, ref } from 'vue'
import {
  createChannelDistributionAccount,
  fetchChannelOptions,
  fetchChannelDistributionAccounts,
  testChannelDistributionAccount,
  toggleChannelDistributionAccount,
  updateChannelDistributionAccount
} from '../utils/api'

const loading = ref(false)
const saving = ref(false)
const editVisible = ref(false)
const list = ref([])
const total = ref(0)
const formRef = ref()
const query = reactive({
  channel_code: '',
  status: '',
  page: 1,
  page_size: 20
})
const channelOptions = ref([])
const activeChannelOptions = computed(() => channelOptions.value.filter((item) => Number(item.status) === 1))

const defaultForm = () => ({
  id: 0,
  channel_code: '',
  account_name: '',
  account_key: '',
  app_key: '',
  app_secret_enc: '',
  callback_secret_enc: '',
  qps_limit: 50
})
const form = reactive(defaultForm())
const rules = reactive({
  channel_code: [{ required: true, message: '请选择渠道', trigger: 'change' }],
  account_name: [
    { required: true, message: '请输入账号名称', trigger: 'blur' },
    { min: 2, max: 64, message: '账号名称长度 2-64', trigger: 'blur' }
  ],
  account_key: [
    { required: true, message: '请输入账号标识', trigger: 'blur' },
    { min: 2, max: 128, message: '账号标识长度 2-128', trigger: 'blur' }
  ],
  app_key: [{ required: true, message: '请输入 AppKey', trigger: 'blur' }],
  qps_limit: [{ type: 'number', min: 1, max: 10000, message: 'QPS范围 1-10000', trigger: 'change' }]
})

const channelNameOf = (code) => {
  const key = String(code || '')
  const row = channelOptions.value.find((item) => String(item.channel_code) === key)
  return row?.channel_name || key || '-'
}

const fetchList = async () => {
  loading.value = true
  try {
    const data = await fetchChannelDistributionAccounts(query)
    list.value = Array.isArray(data?.list) ? data.list : []
    total.value = Number(data?.total || 0)
  } finally {
    loading.value = false
  }
}

const fetchChannelOptionsData = async () => {
  const data = await fetchChannelOptions()
  channelOptions.value = Array.isArray(data?.list) ? data.list : []
}

const onPageChange = (page) => {
  query.page = page
  fetchList()
}

const openCreateDialog = () => {
  Object.assign(form, defaultForm())
  if (activeChannelOptions.value.length > 0) {
    form.channel_code = String(activeChannelOptions.value[0].channel_code)
  }
  editVisible.value = true
  setTimeout(() => formRef.value?.clearValidate?.(), 0)
}

const editRow = (row) => {
  Object.assign(form, {
    id: Number(row.id),
    channel_code: row.channel_code,
    account_name: row.account_name,
    account_key: row.account_key,
    app_key: row.app_key || '',
    app_secret_enc: '',
    callback_secret_enc: '',
    qps_limit: Number(row.qps_limit || 50)
  })
  editVisible.value = true
  setTimeout(() => formRef.value?.clearValidate?.(), 0)
}

const saveAccount = async () => {
  try {
    await formRef.value?.validate?.()
  } catch {
    return
  }
  saving.value = true
  try {
    const payload = {
      channel_code: form.channel_code,
      account_name: form.account_name,
      account_key: form.account_key,
      app_key: form.app_key,
      app_secret_enc: form.app_secret_enc,
      callback_secret_enc: form.callback_secret_enc,
      qps_limit: Number(form.qps_limit || 50)
    }
    if (form.id) {
      await updateChannelDistributionAccount(form.id, payload)
    } else {
      await createChannelDistributionAccount(payload)
    }
    ElMessage.success('保存成功')
    editVisible.value = false
    await fetchList()
  } finally {
    saving.value = false
  }
}

const toggleStatus = async (row) => {
  const next = Number(row.status) === 1 ? 0 : 1
  await toggleChannelDistributionAccount(row.id, { status: next })
  ElMessage.success('状态更新成功')
  fetchList()
}

const testAccount = async (row) => {
  await testChannelDistributionAccount(row.id)
  ElMessage.success('连通性检查通过')
}

onMounted(async () => {
  await Promise.all([fetchChannelOptionsData(), fetchList()])
})
</script>

<style scoped>
.page-wrap { display: flex; flex-direction: column; gap: 12px; }
.toolbar { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.head { display: flex; justify-content: space-between; align-items: center; }
.pager { margin-top: 12px; display: flex; justify-content: flex-end; }
.code-tip { color: #94a3b8; margin-left: 6px; font-size: 12px; }
</style>
