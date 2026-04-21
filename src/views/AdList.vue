<template>
  <el-card>
    <el-form :inline="true" style="margin-bottom: 12px" @submit.prevent>
      <el-form-item label="标题">
        <el-input
          v-model="filters.title"
          clearable
          placeholder="模糊匹配"
          style="width: 180px"
          @keyup.enter="search"
        />
      </el-form-item>
      <el-form-item label="广告位">
        <el-select v-model="filters.position_id" clearable placeholder="全部" style="width: 220px">
          <el-option
            v-for="item in positionOptions"
            :key="item.id"
            :label="`${item.name} (${item.position})`"
            :value="Number(item.id)"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="filters.status" clearable placeholder="全部" style="width: 120px">
          <el-option label="启用" :value="1" />
          <el-option label="停用" :value="0" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="resetFilters">重置</el-button>
      </el-form-item>
    </el-form>
    <div style="margin-bottom: 12px">
      <el-button type="primary" @click="openForm()">新增广告</el-button>
    </div>
    <el-table :data="list" border>
      <el-table-column type="index" label="序号" width="80" :index="rowIndex" />
      <el-table-column label="图片" width="100">
        <template #default="{ row }">
          <el-image
            v-if="row.image_url"
            :src="row.image_url"
            :preview-src-list="[row.image_url]"
            fit="cover"
            style="width: 68px; height: 38px; border-radius: 4px"
            preview-teleported
          />
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column prop="title" label="标题" />
      <el-table-column prop="position_name" label="广告位" />
      <el-table-column prop="link_url" label="跳转链接" min-width="220" show-overflow-tooltip />
      <el-table-column label="投放时间" min-width="260">
        <template #default="{ row }">
          <span>{{ row.start_time }} ~ {{ row.end_time }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="Number(row.status) === 1 ? 'success' : 'info'">
            {{ Number(row.status) === 1 ? '启用' : '停用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="click_count" label="点击数" />
      <el-table-column label="操作" width="200">
        <template #default="{ row }">
          <el-button size="small" @click="openForm(row)">编辑</el-button>
          <el-button size="small" type="danger" @click="remove(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination
      v-if="total > 0"
      class="list-pagination"
      background
      :current-page="page"
      :page-size="pageSize"
      :total="total"
      :page-sizes="[10, 20, 50, 100]"
      layout="total, sizes, prev, pager, next, jumper"
      @current-change="onPageChange"
      @size-change="onSizeChange"
    />
  </el-card>

  <el-dialog v-model="dialog" title="广告编辑">
    <el-form :model="form">
      <el-form-item label="标题"><el-input v-model="form.title" /></el-form-item>
      <el-form-item label="广告位">
        <el-select v-model="form.position_id" placeholder="请选择广告位" style="width: 100%">
          <el-option
            v-for="item in positionOptions"
            :key="item.id"
            :label="`${item.name} (${item.position})`"
            :value="Number(item.id)"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="图片地址"><el-input v-model="form.image_url" placeholder="https://..." /></el-form-item>
      <el-form-item label="跳转链接"><el-input v-model="form.link_url" placeholder="https://..." /></el-form-item>
      <el-form-item label="投放开始">
        <el-date-picker
          v-model="form.start_time"
          type="datetime"
          value-format="YYYY-MM-DD HH:mm:ss"
          placeholder="选择开始时间"
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="投放结束">
        <el-date-picker
          v-model="form.end_time"
          type="datetime"
          value-format="YYYY-MM-DD HH:mm:ss"
          placeholder="选择结束时间"
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="状态">
        <el-switch
          v-model="form.status"
          :active-value="1"
          :inactive-value="0"
          active-text="启用"
          inactive-text="停用"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialog = false">取消</el-button>
      <el-button type="primary" @click="submit">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { deleteAd, fetchAdPositions, fetchAds, saveAd } from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'

const route = useRoute()

const list = ref([])
const positionOptions = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const dialog = ref(false)
const form = ref({})
const filters = ref({
  title: '',
  position_id: '',
  status: ''
})

const load = async () => {
  const data = await fetchAds({
    page: page.value,
    page_size: pageSize.value,
    title: filters.value.title?.trim() || undefined,
    position_id: filters.value.position_id === '' ? undefined : Number(filters.value.position_id),
    status: filters.value.status === '' ? undefined : Number(filters.value.status)
  })
  list.value = data.list || []
  total.value = Number(data.total || 0)
  if (Number(data.page) > 0) page.value = Number(data.page)
  if (Number(data.page_size) > 0) pageSize.value = Number(data.page_size)
}

const rowIndex = (index) => (page.value - 1) * pageSize.value + index + 1

const ensureCurrentPositionOption = (id, label = '') => {
  const targetId = Number(id || 0)
  if (!targetId) return
  if (positionOptions.value.some((item) => Number(item.id) === targetId)) return
  positionOptions.value.push({
    id: targetId,
    name: label || `广告位#${targetId}`,
    position: 'unknown'
  })
}

const loadPositionOptions = async () => {
  const data = await fetchAdPositions({ page: 1, page_size: 100 })
  positionOptions.value = Array.isArray(data?.list) ? data.list : []
  ensureCurrentPositionOption(form.value?.position_id)
}

const formatDateTime = (date) => {
  const d = date instanceof Date ? date : new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const h = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  const s = String(d.getSeconds()).padStart(2, '0')
  return `${y}-${m}-${day} ${h}:${min}:${s}`
}

const openForm = async (row = null) => {
  await loadPositionOptions()

  if (row) {
    form.value = {
      ...row,
      position_id: Number(row.position_id || 0),
      status: Number(row.status ?? 1)
    }
    ensureCurrentPositionOption(form.value.position_id, row.position_name || '')
    dialog.value = true
    return
  }

  const now = new Date()
  const end = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
  form.value = {
    title: '',
    position_id: '',
    image_url: '',
    link_url: '',
    start_time: formatDateTime(now),
    end_time: formatDateTime(end),
    status: 1
  }
  dialog.value = true
}
const submit = async () => {
  if (!String(form.value.title || '').trim()) {
    ElMessage.warning('请填写广告标题')
    return
  }
  if (!Number(form.value.position_id)) {
    ElMessage.warning('请选择广告位')
    return
  }
  if (!String(form.value.image_url || '').trim()) {
    ElMessage.warning('请填写图片地址')
    return
  }
  if (!String(form.value.link_url || '').trim()) {
    ElMessage.warning('请填写跳转链接')
    return
  }
  if (!String(form.value.start_time || '').trim() || !String(form.value.end_time || '').trim()) {
    ElMessage.warning('请选择投放开始/结束时间')
    return
  }
  if (new Date(form.value.start_time).getTime() >= new Date(form.value.end_time).getTime()) {
    ElMessage.warning('结束时间必须晚于开始时间')
    return
  }

  const payload = {
    title: String(form.value.title).trim(),
    position_id: Number(form.value.position_id),
    image_url: String(form.value.image_url).trim(),
    link_url: String(form.value.link_url).trim(),
    start_time: form.value.start_time,
    end_time: form.value.end_time,
    status: Number(form.value.status ?? 1)
  }

  await saveAd(payload, form.value.id)
  dialog.value = false
  ElMessage.success('保存成功')
  load()
}
const remove = async (id) => {
  await ElMessageBox.confirm('确认删除该广告吗？', '提示', { type: 'warning' })
  await deleteAd(id)
  ElMessage.success('删除成功')
  load()
}

const onPageChange = (p) => {
  page.value = Number(p || 1)
  load()
}

const onSizeChange = (s) => {
  pageSize.value = Number(s || 20)
  page.value = 1
  load()
}

const search = () => {
  page.value = 1
  load()
}

const resetFilters = () => {
  filters.value = { title: '', position_id: '', status: '' }
  page.value = 1
  load()
}

onMounted(async () => {
  await Promise.all([load(), loadPositionOptions()])
})
watch(
  () => route.fullPath,
  () => {
    page.value = 1
    load()
    loadPositionOptions()
  },
  { flush: 'post' }
)
watch(
  adminViewReloadSeq,
  () => {
    if (route.path !== '/ads') return
    load()
    loadPositionOptions()
  },
  { flush: 'post' }
)
</script>

<style scoped>
.list-pagination {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
