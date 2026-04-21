<template>
  <el-card>
    <el-row :gutter="12" style="margin-bottom: 10px">
      <el-col :span="6"><el-statistic title="订单总数" :value="stats.total_count || 0" /></el-col>
      <el-col :span="6"><el-statistic title="已支付" :value="stats.paid_count || 0" /></el-col>
      <el-col :span="6"><el-statistic title="待支付" :value="stats.pending_count || 0" /></el-col>
      <el-col :span="6"><el-statistic title="支付金额" :value="stats.paid_amount || 0" /></el-col>
    </el-row>
    <el-alert type="info" :closable="false" style="margin-bottom: 10px">
      <template #title>超时任务最近执行：{{ timeout.executed_at || '-' }}，取消订单：{{ timeout.canceled_count || 0 }}</template>
    </el-alert>

    <el-form :inline="true" class="order-filter" @submit.prevent>
      <el-form-item label="手机号">
        <el-input v-model="filters.mobile" clearable placeholder="模糊匹配" style="width: 140px" @keyup.enter="search" />
      </el-form-item>
      <el-form-item label="订单号">
        <el-input v-model="filters.order_sn" clearable placeholder="模糊匹配" style="width: 180px" @keyup.enter="search" />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="filters.status" clearable placeholder="全部" style="width: 120px">
          <el-option label="待支付" value="0" />
          <el-option label="已支付" value="1" />
          <el-option label="已取消" value="2" />
          <el-option label="已退款" value="3" />
        </el-select>
      </el-form-item>
      <el-form-item label="商品名称">
        <el-input v-model="filters.goods_name" clearable placeholder="模糊匹配" style="width: 180px" @keyup.enter="search" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="resetFilters">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table
      v-loading="loading"
      :data="list"
      border
      :default-sort="{ prop: 'create_time', order: 'descending' }"
      @sort-change="onSortChange"
    >
      <el-table-column type="index" label="序号" width="70" :index="rowIndex" />
      <el-table-column prop="order_sn" label="订单号" min-width="160" />
      <el-table-column prop="goods_names" label="商品名称" min-width="200" show-overflow-tooltip>
        <template #default="{ row }">{{ row.goods_names || '—' }}</template>
      </el-table-column>
      <el-table-column prop="mobile" label="手机号" width="120" />
      <el-table-column label="金额" width="100">
        <template #default="{ row }">{{ row.pay_amount ?? row.total_amount ?? 0 }}</template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="statusTagType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="create_time" label="下单时间" width="170" sortable="custom" />
      <el-table-column label="操作" width="160" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link size="small" @click="openDetail(row.id)">详情</el-button>
          <el-button v-if="Number(row.status) === 1" type="danger" size="small" @click="doRefund(row.id)">退款</el-button>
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
      :page-sizes="[10, 20, 50]"
      layout="total, sizes, prev, pager, next, jumper"
      @current-change="onPageChange"
      @size-change="onSizeChange"
    />

    <el-dialog
      v-model="detailVisible"
      title="订单详情"
      width="720px"
      destroy-on-close
      @closed="detailOrder = null"
    >
      <div v-loading="detailLoading">
        <template v-if="detailOrder">
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="订单ID">{{ detailOrder.id }}</el-descriptions-item>
            <el-descriptions-item label="状态">{{ detailOrder.status_text || statusText(detailOrder.status) }}</el-descriptions-item>
            <el-descriptions-item label="订单号" :span="2">{{ detailOrder.order_sn }}</el-descriptions-item>
            <el-descriptions-item label="用户ID">{{ detailOrder.user_id }}</el-descriptions-item>
            <el-descriptions-item label="手机号">{{ detailOrder.mobile || '-' }}</el-descriptions-item>
            <el-descriptions-item label="昵称" :span="2">{{ detailOrder.nickname || '-' }}</el-descriptions-item>
            <el-descriptions-item label="总金额">¥{{ detailOrder.total_amount }}</el-descriptions-item>
            <el-descriptions-item label="实付金额">¥{{ detailOrder.pay_amount }}</el-descriptions-item>
            <el-descriptions-item label="支付方式">{{ detailOrder.pay_type_text || '-' }}</el-descriptions-item>
            <el-descriptions-item label="下单时间">{{ detailOrder.create_time || '-' }}</el-descriptions-item>
            <el-descriptions-item label="支付时间" :span="2">{{ detailOrder.pay_time || '-' }}</el-descriptions-item>
            <el-descriptions-item v-if="detailOrder.refund_time" label="退款时间" :span="2">{{ detailOrder.refund_time }}</el-descriptions-item>
          </el-descriptions>

          <div style="margin-top: 16px; font-weight: 600; margin-bottom: 8px">商品明细</div>
          <el-table v-if="detailGoods.length" :data="detailGoods" border size="small" max-height="320">
            <el-table-column prop="goods_type_text" label="类型" width="120" />
            <el-table-column prop="goods_id" label="商品ID" width="88" />
            <el-table-column prop="goods_name" label="商品名称" min-width="200" show-overflow-tooltip />
            <el-table-column prop="price" label="单价" width="96">
              <template #default="{ row: g }">¥{{ g.price }}</template>
            </el-table-column>
            <el-table-column prop="quantity" label="数量" width="72" />
          </el-table>
          <el-empty v-else description="暂无商品行" />
        </template>
      </div>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { fetchOrderStats, fetchOrders, fetchOrderDetail, fetchTimeoutStatus, refundOrder } from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'

const route = useRoute()

const list = ref([])
const stats = ref({})
const timeout = ref({})
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const loading = ref(false)
const sortDir = ref('desc')
const filters = ref({
  mobile: '',
  order_sn: '',
  status: '',
  goods_name: ''
})
const detailVisible = ref(false)
const detailLoading = ref(false)
const detailOrder = ref(null)

const detailGoods = computed(() => {
  const g = detailOrder.value?.goods
  return Array.isArray(g) ? g : []
})

const statusText = (status) => {
  const m = { 0: '待支付', 1: '已支付', 2: '已取消', 3: '已退款' }
  return m[Number(status)] ?? '未知'
}

const statusTagType = (status) => {
  const s = Number(status)
  if (s === 1) return 'success'
  if (s === 0) return 'warning'
  if (s === 2) return 'info'
  if (s === 3) return 'danger'
  return ''
}

const rowIndex = (index) => (page.value - 1) * pageSize.value + index + 1

const openDetail = async (id) => {
  detailVisible.value = true
  detailLoading.value = true
  detailOrder.value = null
  try {
    detailOrder.value = await fetchOrderDetail(id)
  } catch (e) {
    ElMessage.error(e?.message || '加载订单详情失败')
    detailVisible.value = false
  } finally {
    detailLoading.value = false
  }
}

const loadMeta = async () => {
  const [statData, timeoutData] = await Promise.all([fetchOrderStats(), fetchTimeoutStatus()])
  stats.value = statData || {}
  timeout.value = timeoutData || {}
}

const listQueryParams = () => {
  const p = {
    page: page.value,
    page_size: pageSize.value,
    sort_dir: sortDir.value
  }
  const f = filters.value
  if (f.mobile?.trim()) p.mobile = f.mobile.trim()
  if (f.order_sn?.trim()) p.order_sn = f.order_sn.trim()
  if (f.goods_name?.trim()) p.goods_name = f.goods_name.trim()
  if (f.status !== '' && f.status !== null && f.status !== undefined) p.status = f.status
  return p
}

const loadList = async () => {
  loading.value = true
  try {
    const data = await fetchOrders(listQueryParams())
    list.value = data?.list || []
    if (typeof data?.total === 'number') total.value = data.total
    if (typeof data?.page === 'number' && data.page > 0) page.value = data.page
    if (typeof data?.page_size === 'number' && data.page_size > 0) pageSize.value = data.page_size
  } catch {
    list.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const search = () => {
  page.value = 1
  loadList()
}

const resetFilters = () => {
  filters.value = { mobile: '', order_sn: '', status: '', goods_name: '' }
  sortDir.value = 'desc'
  page.value = 1
  loadList()
}

const onSortChange = ({ prop, order }) => {
  if (prop !== 'create_time') return
  if (order === 'ascending') sortDir.value = 'asc'
  else if (order === 'descending') sortDir.value = 'desc'
  else sortDir.value = 'desc'
  page.value = 1
  loadList()
}

const load = async () => {
  await Promise.all([loadMeta(), loadList()])
}

const onPageChange = (p) => {
  page.value = p
  loadList()
}

const onSizeChange = (s) => {
  pageSize.value = s
  page.value = 1
  loadList()
}

const doRefund = async (id) => {
  await refundOrder(id)
  load()
}

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/orders') return
    page.value = 1
    load()
  },
  { flush: 'post', immediate: true }
)
watch(
  adminViewReloadSeq,
  () => {
    if (route.path !== '/orders') return
    load()
  },
  { flush: 'post' }
)
</script>

<style scoped>
.order-filter {
  margin-bottom: 12px;
}
.list-pagination {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
