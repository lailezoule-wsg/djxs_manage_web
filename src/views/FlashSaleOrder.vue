<template>
  <div class="flash-sale-order-page">
    <el-card shadow="never">
      <template #header>
        <div class="head">
          <span>秒杀订单列表</span>
        </div>
      </template>

      <div class="filters">
        <el-select v-model="filters.activity_id" clearable filterable placeholder="活动" style="width: 220px" @change="searchOrders">
          <el-option v-for="a in activities" :key="a.id" :label="a.name" :value="a.id" />
        </el-select>
        <el-input v-model="filters.user_id" clearable placeholder="用户ID" style="width: 120px" @keyup.enter="searchOrders" />
        <el-input v-model="filters.item_id" clearable placeholder="商品ID" style="width: 120px" @keyup.enter="searchOrders" />
        <el-input v-model="filters.item_keyword" clearable placeholder="商品名称" style="width: 180px" @keyup.enter="searchOrders" />
        <el-input v-model="filters.order_sn" clearable placeholder="订单号" style="width: 200px" @keyup.enter="searchOrders" />
        <el-select v-model="filters.status" clearable placeholder="秒杀状态" style="width: 160px" @change="searchOrders">
          <el-option :value="0" label="待支付" />
          <el-option :value="1" label="已支付" />
          <el-option :value="2" label="已取消" />
          <el-option :value="3" label="已超时" />
        </el-select>
        <el-select v-model="filters.order_status" clearable placeholder="订单状态" style="width: 160px" @change="searchOrders">
          <el-option :value="0" label="待支付" />
          <el-option :value="1" label="已支付" />
          <el-option :value="2" label="已取消" />
          <el-option :value="3" label="已退款" />
        </el-select>
        <el-select v-model="filters.pay_type" clearable placeholder="支付方式" style="width: 140px" @change="searchOrders">
          <el-option :value="1" label="微信" />
          <el-option :value="2" label="支付宝" />
        </el-select>
        <el-date-picker
          v-model="filters.time_range"
          type="datetimerange"
          range-separator="至"
          start-placeholder="创建开始时间"
          end-placeholder="创建结束时间"
          value-format="YYYY-MM-DD HH:mm:ss"
          style="width: 360px"
        />
        <el-button type="primary" @click="searchOrders">查询</el-button>
        <el-button @click="resetFilters">重置</el-button>
        <el-button type="success" plain @click="exportCsvCurrent">导出当前页</el-button>
        <el-button type="warning" plain :loading="exportingAll" @click="exportCsvAll">导出全部(自动分页)</el-button>
        <el-button type="info" plain :disabled="!canResumeExport || exportingAll" @click="resumeExportFromFailedPage">从失败页继续导出</el-button>
      </div>
      <div v-if="exportingAll || exportProgress.percent > 0" class="export-progress">
        <span class="progress-text">{{ exportProgress.text }}</span>
        <el-progress :percentage="exportProgress.percent" :stroke-width="12" />
      </div>

      <el-table :data="orders" border stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="activity_name" label="活动" min-width="140" />
        <el-table-column prop="item_title" label="商品" min-width="180" />
        <el-table-column prop="order_sn" label="订单号" min-width="180" />
        <el-table-column prop="user_id" label="用户ID" width="90" />
        <el-table-column prop="buy_count" label="数量" width="80" />
        <el-table-column prop="seckill_price" label="单价" width="100" />
        <el-table-column prop="status" label="秒杀状态" width="100">
          <template #default="{ row }">{{ flashOrderStatusText(row.status) }}</template>
        </el-table-column>
        <el-table-column prop="order_status" label="订单状态" width="100">
          <template #default="{ row }">{{ orderStatusText(row.order_status) }}</template>
        </el-table-column>
        <el-table-column prop="create_time" label="创建时间" width="180" />
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="pager.page"
          v-model:page-size="pager.page_size"
          :total="pager.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handlePageSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  createFlashSaleOrderExportTask,
  fetchFlashSaleActivities,
  fetchFlashSaleOrderExportTaskStatus,
  fetchFlashSaleOrders,
  retryFlashSaleOrderExportTask
} from '../utils/api'

const activities = ref([])
const orders = ref([])
const exportingAll = ref(false)
const exportProgress = reactive({
  percent: 0,
  text: ''
})
const pager = reactive({
  page: 1,
  page_size: 20,
  total: 0
})
const exportTaskId = ref('')
const exportTaskStatus = ref('')
const pollStopped = ref(false)
const filters = reactive({
  activity_id: '',
  user_id: '',
  item_id: '',
  item_keyword: '',
  order_sn: '',
  status: '',
  order_status: '',
  pay_type: '',
  time_range: []
})
const canResumeExport = computed(() => !!exportTaskId.value && exportTaskStatus.value === 'failed' && !exportingAll.value)

const flashOrderStatusText = (s) => ({ 0: '待支付', 1: '已支付', 2: '已取消', 3: '已超时' }[Number(s)] || '-')
const orderStatusText = (s) => ({ 0: '待支付', 1: '已支付', 2: '已取消', 3: '已退款' }[Number(s)] || '-')
const loadActivities = async () => {
  const res = await fetchFlashSaleActivities({ page: 1, page_size: 100 })
  activities.value = res.list || []
}

const loadOrders = async () => {
  const res = await fetchFlashSaleOrders({
    page: pager.page,
    page_size: pager.page_size,
    ...buildOrderQueryParams()
  })
  orders.value = res.list || []
  pager.total = Number(res.total || 0)
  pager.page = Number(res.page || pager.page || 1)
  pager.page_size = Number(res.page_size || pager.page_size || 20)
}

const resetFilters = async () => {
  filters.activity_id = ''
  filters.user_id = ''
  filters.item_id = ''
  filters.item_keyword = ''
  filters.order_sn = ''
  filters.status = ''
  filters.order_status = ''
  filters.pay_type = ''
  filters.time_range = []
  pager.page = 1
  await loadOrders()
}

const searchOrders = async () => {
  pager.page = 1
  await loadOrders()
}

const csvEscape = (value) => {
  if (value === null || value === undefined) return ''
  const text = String(value).replace(/"/g, '""')
  return `"${text}"`
}

const buildOrderQueryParams = () => {
  const startTime = Array.isArray(filters.time_range) ? filters.time_range[0] : ''
  const endTime = Array.isArray(filters.time_range) ? filters.time_range[1] : ''
  return {
    activity_id: filters.activity_id || undefined,
    user_id: filters.user_id || undefined,
    item_id: filters.item_id || undefined,
    item_keyword: filters.item_keyword || undefined,
    order_sn: filters.order_sn || undefined,
    status: filters.status === '' ? undefined : filters.status,
    order_status: filters.order_status === '' ? undefined : filters.order_status,
    pay_type: filters.pay_type === '' ? undefined : filters.pay_type,
    start_time: startTime || undefined,
    end_time: endTime || undefined
  }
}

const exportRowsToCsv = (rows) => {
  if (!rows.length) {
    ElMessage.warning('当前没有可导出的订单数据')
    return
  }
  const headers = ['ID', '活动', '商品', '订单号', '用户ID', '数量', '单价', '秒杀状态', '订单状态', '创建时间']
  const csvRows = rows.map((row) => ([
    row.id,
    row.activity_name,
    row.item_title,
    row.order_sn,
    row.user_id,
    row.buy_count,
    row.seckill_price,
    flashOrderStatusText(row.status),
    orderStatusText(row.order_status),
    row.create_time
  ]))
  const csvContent = [headers, ...csvRows]
    .map((line) => line.map(csvEscape).join(','))
    .join('\n')
  const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `flash-sale-orders-${Date.now()}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}

const exportCsvCurrent = () => {
  exportRowsToCsv(orders.value)
}

const buildExportPayload = () => {
  const params = buildOrderQueryParams()
  return {
    activity_id: params.activity_id || undefined,
    status: params.status === '' ? undefined : params.status,
    start_time: params.start_time || undefined,
    end_time: params.end_time || undefined
  }
}

const triggerDownload = (downloadUrl) => {
  if (!downloadUrl) return
  const finalUrl = downloadUrl.startsWith('http') ? downloadUrl : `${window.location.origin}${downloadUrl}`
  const link = document.createElement('a')
  link.href = finalUrl
  link.target = '_blank'
  link.rel = 'noopener'
  link.click()
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const pollTaskUntilFinished = async (taskId, options = {}) => {
  const { autoDownload = false } = options
  try {
    exportingAll.value = true
    while (true) {
      if (pollStopped.value) return
      const res = await fetchFlashSaleOrderExportTaskStatus(taskId)
      exportTaskStatus.value = res.status || ''
      const progress = Number(res.progress || 0)
      const exported = Number(res.exported || 0)
      const total = Number(res.total || 0)
      exportProgress.percent = progress
      if (res.status === 'failed') {
        const failedPage = Number(res.failed_page || 0)
        exportProgress.text = `导出失败：第 ${failedPage} 页请求异常（${res.error_message || '未知错误'}）`
        ElMessage.error(`导出失败：第 ${failedPage} 页请求异常`)
        return
      }
      if (res.status === 'done') {
        exportProgress.percent = 100
        exportProgress.text = `导出完成：共 ${exported}/${total || exported} 条`
        if (autoDownload && res.download_url) {
          triggerDownload(res.download_url)
        }
        ElMessage.success(`导出完成，共 ${exported} 条`)
        return
      }
      const nextPage = Number(res.next_page || 1)
      exportProgress.text = `后台导出中：第 ${nextPage} 页，已生成 ${exported}/${total || exported} 条`
      await sleep(1200)
    }
  } finally {
    exportingAll.value = false
  }
}

const exportCsvAll = async () => {
  if (exportingAll.value) return
  pollStopped.value = false
  exportProgress.percent = 0
  exportProgress.text = '准备创建后台导出任务...'
  const res = await createFlashSaleOrderExportTask(buildExportPayload())
  exportTaskId.value = res.task_id
  exportTaskStatus.value = res.status || 'pending'
  await pollTaskUntilFinished(exportTaskId.value, { autoDownload: true })
}

const resumeExportFromFailedPage = async () => {
  if (!canResumeExport.value) {
    ElMessage.warning('当前没有可继续的失败导出任务')
    return
  }
  pollStopped.value = false
  exportProgress.text = '正在恢复后台导出任务...'
  const res = await retryFlashSaleOrderExportTask(exportTaskId.value)
  exportTaskStatus.value = res.status || 'running'
  await pollTaskUntilFinished(exportTaskId.value, { autoDownload: true })
}

const handlePageChange = async (page) => {
  pager.page = Number(page || 1)
  await loadOrders()
}

const handlePageSizeChange = async (size) => {
  pager.page_size = Number(size || 20)
  pager.page = 1
  await loadOrders()
}

onMounted(async () => {
  pollStopped.value = false
  await loadActivities()
  await loadOrders()
})

onBeforeUnmount(() => {
  pollStopped.value = true
})
</script>

<style scoped>
.filters { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; }
.export-progress { margin-bottom: 12px; }
.progress-text { display: inline-block; margin-bottom: 6px; color: #606266; font-size: 13px; }
.pagination { display: flex; justify-content: flex-end; margin-top: 12px; }
</style>

