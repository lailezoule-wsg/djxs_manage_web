<template>
  <div class="flash-sale-admin">
    <el-card shadow="never" class="card">
      <template #header>
        <div class="card-head">
          <span>秒杀活动管理</span>
          <el-button type="primary" @click="openActivityDialog()">新建活动</el-button>
        </div>
      </template>

      <el-table :data="activities" border stripe @row-click="handleActivitySelect">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="活动名称" min-width="180" />
        <el-table-column prop="start_time" label="开始时间" width="180" />
        <el-table-column prop="end_time" label="结束时间" width="180" />
        <el-table-column prop="status" label="状态" width="110">
          <template #default="{ row }">{{ statusText(row.status) }}</template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="80" />
        <el-table-column label="操作" width="240" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click.stop="openActivityDialog(row)">编辑</el-button>
            <el-button size="small" type="success" @click.stop="publishActivity(row)">发布</el-button>
            <el-button size="small" type="danger" @click.stop="closeActivity(row)">关闭</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="never" class="card" v-if="selectedActivityId > 0">
      <template #header>
        <div class="card-head">
          <span>活动商品（活动ID：{{ selectedActivityId }}）</span>
          <el-button type="primary" @click="openItemDialog()">新增商品</el-button>
        </div>
      </template>

      <el-table :data="items" border stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="goods_type" label="类型" width="100">
          <template #default="{ row }">{{ row.goods_type === 10 ? '整剧' : '整本' }}</template>
        </el-table-column>
        <el-table-column prop="goods_id" label="内容ID" width="90" />
        <el-table-column prop="title_snapshot" label="标题" min-width="180" />
        <el-table-column prop="origin_price" label="原价" width="100" />
        <el-table-column prop="seckill_price" label="秒杀价" width="100" />
        <el-table-column prop="total_stock" label="库存" width="90" />
        <el-table-column prop="sold_stock" label="已售" width="90" />
        <el-table-column prop="locked_stock" label="锁定" width="90" />
        <el-table-column label="操作" width="170" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="openItemDialog(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="removeItem(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="never" class="card" v-if="selectedActivityId > 0">
      <template #header>
        <div class="card-head">
          <span>秒杀订单</span>
        </div>
      </template>
      <el-table :data="orders" border stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="order_sn" label="订单号" min-width="180" />
        <el-table-column prop="item_title" label="商品" min-width="180" />
        <el-table-column prop="user_id" label="用户ID" width="90" />
        <el-table-column prop="status" label="秒杀状态" width="110">
          <template #default="{ row }">{{ flashOrderStatusText(row.status) }}</template>
        </el-table-column>
        <el-table-column prop="order_status" label="订单状态" width="100">
          <template #default="{ row }">{{ orderStatusText(row.order_status) }}</template>
        </el-table-column>
        <el-table-column prop="create_time" label="创建时间" width="180" />
      </el-table>
    </el-card>

    <el-card shadow="never" class="card" v-if="selectedActivityId > 0">
      <template #header><span>活动统计</span></template>
      <el-row :gutter="12">
        <el-col :span="4"><el-statistic title="GMV" :value="stats.gmv || 0" prefix="￥" /></el-col>
        <el-col :span="4"><el-statistic title="下单数" :value="stats.order_count || 0" /></el-col>
        <el-col :span="4"><el-statistic title="支付单数" :value="stats.pay_order_count || 0" /></el-col>
        <el-col :span="4"><el-statistic title="支付率" :value="(stats.pay_rate || 0) * 100" suffix="%" /></el-col>
        <el-col :span="4"><el-statistic title="售罄商品数" :value="stats.sold_out_count || 0" /></el-col>
        <el-col :span="4"><el-statistic title="峰值QPS(分钟)" :value="stats.peak_qps || 0" /></el-col>
      </el-row>
    </el-card>

    <el-dialog v-model="activityDialogVisible" :title="activityForm.id ? '编辑活动' : '新建活动'" width="620px">
      <el-form :model="activityForm" label-width="100px">
        <el-form-item label="活动名称"><el-input v-model="activityForm.name" /></el-form-item>
        <el-form-item label="封面"><el-input v-model="activityForm.cover" /></el-form-item>
        <el-form-item label="开始时间"><el-date-picker v-model="activityForm.start_time" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" /></el-form-item>
        <el-form-item label="结束时间"><el-date-picker v-model="activityForm.end_time" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" /></el-form-item>
        <el-form-item label="预热时间"><el-date-picker v-model="activityForm.preheat_time" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" /></el-form-item>
        <el-form-item label="排序"><el-input-number v-model="activityForm.sort" :min="0" /></el-form-item>
        <el-form-item label="状态">
          <el-select v-model="activityForm.status">
            <el-option :value="0" label="草稿" />
            <el-option :value="1" label="待开始" />
            <el-option :value="2" label="进行中" />
            <el-option :value="3" label="已结束" />
            <el-option :value="4" label="已关闭" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="activityDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitActivity">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="itemDialogVisible" :title="itemForm.id ? '编辑商品' : '新增商品'" width="620px">
      <el-form :model="itemForm" label-width="100px">
        <el-form-item label="商品类型">
          <el-select v-model="itemForm.goods_type">
            <el-option :value="10" label="整剧" />
            <el-option :value="20" label="整本" />
          </el-select>
        </el-form-item>
        <el-form-item label="内容ID"><el-input-number v-model="itemForm.goods_id" :min="1" /></el-form-item>
        <el-form-item label="标题快照"><el-input v-model="itemForm.title_snapshot" /></el-form-item>
        <el-form-item label="封面快照"><el-input v-model="itemForm.cover_snapshot" /></el-form-item>
        <el-form-item label="原价"><el-input-number v-model="itemForm.origin_price" :min="0.01" :step="0.1" /></el-form-item>
        <el-form-item label="秒杀价"><el-input-number v-model="itemForm.seckill_price" :min="0.01" :step="0.1" /></el-form-item>
        <el-form-item label="总库存"><el-input-number v-model="itemForm.total_stock" :min="1" /></el-form-item>
        <el-form-item label="限购"><el-input-number v-model="itemForm.limit_per_user" :min="1" /></el-form-item>
        <el-form-item label="状态">
          <el-select v-model="itemForm.status">
            <el-option :value="1" label="启用" />
            <el-option :value="0" label="停用" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="itemDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitItem">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { onMounted, reactive, ref } from 'vue'
import {
  fetchFlashSaleActivities,
  saveFlashSaleActivity,
  publishFlashSaleActivity,
  closeFlashSaleActivity,
  fetchFlashSaleItems,
  saveFlashSaleItem,
  deleteFlashSaleItem,
  fetchFlashSaleOrders,
  fetchFlashSaleStats
} from '../utils/api'

const activities = ref([])
const items = ref([])
const orders = ref([])
const stats = reactive({})
const selectedActivityId = ref(0)

const activityDialogVisible = ref(false)
const itemDialogVisible = ref(false)

const activityForm = reactive({
  id: 0,
  name: '',
  cover: '',
  start_time: '',
  end_time: '',
  preheat_time: '',
  sort: 0,
  status: 0
})

const itemForm = reactive({
  id: 0,
  activity_id: 0,
  goods_type: 10,
  goods_id: 1,
  title_snapshot: '',
  cover_snapshot: '',
  origin_price: 9.9,
  seckill_price: 4.9,
  total_stock: 100,
  limit_per_user: 1,
  status: 1
})

const statusText = (s) => ({ 0: '草稿', 1: '待开始', 2: '进行中', 3: '已结束', 4: '已关闭' }[Number(s)] || '-')
const flashOrderStatusText = (s) => ({ 0: '待支付', 1: '已支付', 2: '已取消', 3: '已超时' }[Number(s)] || '-')
const orderStatusText = (s) => ({ 0: '待支付', 1: '已支付', 2: '已取消', 3: '已退款' }[Number(s)] || '-')

const loadActivities = async () => {
  const res = await fetchFlashSaleActivities({ page: 1, page_size: 50 })
  activities.value = res.list || []
  if (!selectedActivityId.value && activities.value.length > 0) {
    await handleActivitySelect(activities.value[0])
  }
}

const loadItems = async () => {
  if (!selectedActivityId.value) return
  const res = await fetchFlashSaleItems(selectedActivityId.value, { page: 1, page_size: 100 })
  items.value = res.list || []
}

const loadOrders = async () => {
  if (!selectedActivityId.value) return
  const res = await fetchFlashSaleOrders({ activity_id: selectedActivityId.value, page: 1, page_size: 50 })
  orders.value = res.list || []
}

const loadStats = async () => {
  if (!selectedActivityId.value) return
  const res = await fetchFlashSaleStats(selectedActivityId.value)
  Object.assign(stats, res || {})
}

const handleActivitySelect = async (row) => {
  selectedActivityId.value = Number(row.id)
  await Promise.all([loadItems(), loadOrders(), loadStats()])
}

const resetActivityForm = () => {
  Object.assign(activityForm, {
    id: 0,
    name: '',
    cover: '',
    start_time: '',
    end_time: '',
    preheat_time: '',
    sort: 0,
    status: 0
  })
}

const openActivityDialog = (row = null) => {
  resetActivityForm()
  if (row) Object.assign(activityForm, row)
  activityDialogVisible.value = true
}

const submitActivity = async () => {
  const payload = { ...activityForm }
  delete payload.id
  await saveFlashSaleActivity(payload, activityForm.id || undefined)
  ElMessage.success('保存成功')
  activityDialogVisible.value = false
  await loadActivities()
}

const publishActivity = async (row) => {
  await publishFlashSaleActivity(row.id)
  ElMessage.success('发布成功')
  await loadActivities()
}

const closeActivity = async (row) => {
  await closeFlashSaleActivity(row.id)
  ElMessage.success('关闭成功')
  await loadActivities()
}

const resetItemForm = () => {
  Object.assign(itemForm, {
    id: 0,
    activity_id: selectedActivityId.value || 0,
    goods_type: 10,
    goods_id: 1,
    title_snapshot: '',
    cover_snapshot: '',
    origin_price: 9.9,
    seckill_price: 4.9,
    total_stock: 100,
    limit_per_user: 1,
    status: 1
  })
}

const openItemDialog = (row = null) => {
  if (!selectedActivityId.value) {
    ElMessage.warning('请先选择活动')
    return
  }
  resetItemForm()
  if (row) Object.assign(itemForm, row)
  itemDialogVisible.value = true
}

const submitItem = async () => {
  const payload = { ...itemForm, activity_id: selectedActivityId.value }
  delete payload.id
  await saveFlashSaleItem(payload, itemForm.id || undefined)
  ElMessage.success('保存成功')
  itemDialogVisible.value = false
  await Promise.all([loadItems(), loadStats()])
}

const removeItem = async (row) => {
  await ElMessageBox.confirm('确认删除该活动商品吗？', '提示', { type: 'warning' })
  await deleteFlashSaleItem(row.id)
  ElMessage.success('删除成功')
  await Promise.all([loadItems(), loadStats()])
}

onMounted(loadActivities)
</script>

<style scoped>
.flash-sale-admin { display: flex; flex-direction: column; gap: 14px; }
.card-head { display: flex; align-items: center; justify-content: space-between; font-weight: 600; }
</style>

