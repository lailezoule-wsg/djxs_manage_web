<template>
  <div class="page-wrap">
    <el-card shadow="never">
      <template #header>
        <div class="head">
          <span>渠道名称管理</span>
          <el-button type="primary" @click="openChannelDialog">新增渠道名称</el-button>
        </div>
      </template>
      <div class="toolbar" style="margin-bottom: 12px">
        <el-input v-model="query.keyword" placeholder="编码/名称" clearable style="width: 220px" @keyup.enter="fetchList" />
        <el-select v-model="query.status" placeholder="状态" clearable style="width: 120px">
          <el-option label="启用" :value="1" />
          <el-option label="停用" :value="0" />
        </el-select>
        <el-button type="primary" @click="fetchList">查询</el-button>
      </div>

      <el-table v-loading="loading" :data="list" stripe>
        <el-table-column prop="channel_code" label="渠道编码" width="180" />
        <el-table-column prop="channel_name" label="渠道名称" min-width="180" />
        <el-table-column prop="sort" label="排序" width="90" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="Number(row.status) === 1 ? 'success' : 'info'">{{ Number(row.status) === 1 ? '启用' : '停用' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="200" show-overflow-tooltip />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-space>
              <el-button link type="primary" @click="editRow(row)">编辑</el-button>
              <el-button link type="warning" @click="toggleRow(row)">{{ Number(row.status) === 1 ? '停用' : '启用' }}</el-button>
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

    <el-dialog v-model="editVisible" :title="form.id ? '编辑渠道名称' : '新增渠道名称'" width="560px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="渠道编码" prop="channel_code">
          <el-input v-model="form.channel_code" :disabled="Boolean(form.id)" placeholder="如 douyin" />
        </el-form-item>
        <el-form-item label="渠道名称" prop="channel_name">
          <el-input v-model="form.channel_name" placeholder="如 抖音" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" :max="9999" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="3" maxlength="255" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ElMessage } from 'element-plus'
import { onMounted, reactive, ref } from 'vue'
import { createChannel, fetchChannelList, toggleChannel, updateChannel } from '../utils/api'

const loading = ref(false)
const saving = ref(false)
const editVisible = ref(false)
const list = ref([])
const total = ref(0)
const formRef = ref()

const query = reactive({
  keyword: '',
  status: '',
  page: 1,
  page_size: 10
})

const defaultForm = () => ({
  id: 0,
  channel_code: '',
  channel_name: '',
  status: 1,
  sort: 100,
  remark: ''
})
const form = reactive(defaultForm())

const rules = reactive({
  channel_code: [
    { required: true, message: '请输入渠道编码', trigger: 'blur' },
    { min: 2, max: 32, message: '编码长度 2-32', trigger: 'blur' }
  ],
  channel_name: [
    { required: true, message: '请输入渠道名称', trigger: 'blur' },
    { min: 2, max: 64, message: '名称长度 2-64', trigger: 'blur' }
  ]
})

const fetchList = async () => {
  loading.value = true
  try {
    const data = await fetchChannelList(query)
    list.value = Array.isArray(data?.list) ? data.list : []
    total.value = Number(data?.total || 0)
  } finally {
    loading.value = false
  }
}

const onPageChange = (page) => {
  query.page = page
  fetchList()
}

const openChannelDialog = () => {
  Object.assign(form, defaultForm())
  editVisible.value = true
  setTimeout(() => formRef.value?.clearValidate?.(), 0)
}

const editRow = (row) => {
  Object.assign(form, {
    id: Number(row.id || 0),
    channel_code: String(row.channel_code || ''),
    channel_name: String(row.channel_name || ''),
    status: Number(row.status || 0),
    sort: Number(row.sort || 100),
    remark: String(row.remark || '')
  })
  editVisible.value = true
  setTimeout(() => formRef.value?.clearValidate?.(), 0)
}

const save = async () => {
  try {
    await formRef.value?.validate?.()
  } catch {
    return
  }
  saving.value = true
  try {
    const payload = {
      channel_code: String(form.channel_code || '').trim(),
      channel_name: String(form.channel_name || '').trim(),
      status: Number(form.status || 0),
      sort: Number(form.sort || 100),
      remark: String(form.remark || '').trim()
    }
    if (form.id) {
      await updateChannel(form.id, payload)
    } else {
      await createChannel(payload)
    }
    ElMessage.success('保存成功')
    editVisible.value = false
    fetchList()
  } finally {
    saving.value = false
  }
}

const toggleRow = async (row) => {
  const next = Number(row.status) === 1 ? 0 : 1
  await toggleChannel(row.id, { status: next })
  ElMessage.success('状态更新成功')
  fetchList()
}

onMounted(fetchList)
</script>

<style scoped>
.page-wrap { display: flex; flex-direction: column; gap: 12px; }
.toolbar { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.head { display: flex; justify-content: space-between; align-items: center; }
.pager { margin-top: 12px; display: flex; justify-content: flex-end; }
</style>
