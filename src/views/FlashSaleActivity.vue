<template>
  <div class="flash-sale-admin">
    <el-card shadow="never" class="card">
      <template #header>
        <div class="card-head">
          <span>秒杀活动管理</span>
          <div class="head-actions">
            <el-button type="primary" @click="openActivityDialog()">新建活动</el-button>
            <el-button type="info" plain :disabled="selectedActivityIds.length === 0" @click="batchCopyActivities">批量复制</el-button>
            <el-button type="success" plain :disabled="selectedActivityIds.length === 0" @click="batchUpdateStatus('publish')">批量发布</el-button>
            <el-button type="danger" plain :disabled="selectedActivityIds.length === 0" @click="batchUpdateStatus('close')">批量关闭</el-button>
          </div>
        </div>
      </template>

      <div class="filters">
        <el-input
          v-model="filters.keyword"
          placeholder="活动名称关键词"
          clearable
          style="width: 220px"
          @keyup.enter="searchActivities"
        />
        <el-select v-model="filters.status" clearable placeholder="活动状态" style="width: 160px" @change="searchActivities">
          <el-option :value="0" label="草稿" />
          <el-option :value="1" label="待开始" />
          <el-option :value="2" label="进行中" />
          <el-option :value="3" label="已结束" />
          <el-option :value="4" label="已关闭" />
        </el-select>
        <el-button type="primary" @click="searchActivities">查询</el-button>
        <el-button @click="resetFilters">重置</el-button>
        <el-select v-model="filters.risk_minutes" style="width: 140px" @change="searchActivities">
          <el-option :value="60" label="风险窗:60分钟" />
          <el-option :value="180" label="风险窗:180分钟" />
          <el-option :value="360" label="风险窗:360分钟" />
          <el-option :value="1440" label="风险窗:24小时" />
        </el-select>
      </div>

      <el-table :data="activities" border stripe @selection-change="handleActivitySelectionChange">
        <el-table-column type="selection" width="44" />
        <el-table-column label="序号" width="72" align="center">
          <template #default="{ $index }">
            {{ (activityPager.page - 1) * activityPager.page_size + $index + 1 }}
          </template>
        </el-table-column>
        <el-table-column prop="name" label="活动名称" min-width="180" />
        <el-table-column prop="start_time" label="开始时间" width="180" />
        <el-table-column prop="end_time" label="结束时间" width="180" />
        <el-table-column prop="status" label="状态" width="110">
          <template #default="{ row }">{{ statusText(row.status) }}</template>
        </el-table-column>
        <el-table-column prop="item_count" label="商品数" width="90" />
        <el-table-column prop="sold_count" label="已售件数" width="100" />
        <el-table-column label="GMV" width="110">
          <template #default="{ row }">￥{{ Number(row.gmv || 0).toFixed(2) }}</template>
        </el-table-column>
        <el-table-column prop="creator_name" label="创建人" width="100" />
        <el-table-column label="风险健康分" width="180">
          <template #default="{ row }">
            <div class="risk-health-cell">
              <el-progress
                :percentage="Number(row.risk_health || 0)"
                :stroke-width="10"
                :status="riskProgressStatus(row.risk_level)"
                :show-text="false"
              />
              <el-tag size="small" :type="riskTagType(row.risk_level)">
                {{ riskLevelText(row.risk_level) }} {{ Number(row.risk_health || 0) }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="80" />
        <el-table-column label="操作" width="520" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" plain @click.stop="openItemsDialog(row)">查看商品</el-button>
            <el-button size="small" @click.stop="openAddItemDialog(row.id)">新增商品</el-button>
            <el-button size="small" @click.stop="openActivityDialog(row)">编辑</el-button>
            <el-button size="small" type="info" @click.stop="copyActivity(row)">复制</el-button>
            <el-button size="small" type="success" @click.stop="publishActivity(row)">发布</el-button>
            <el-button size="small" type="danger" @click.stop="closeActivity(row)">关闭</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="activityPager.page"
          v-model:page-size="activityPager.page_size"
          :total="activityPager.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleActivityPageSizeChange"
          @current-change="loadActivities"
        />
      </div>
    </el-card>

    <el-dialog v-model="itemsDialogVisible" width="960px" top="6vh" @closed="onItemsDialogClosed">
      <template #header>
        <div class="items-dialog-head">
          <span>{{ itemsDialogTitle }}</span>
          <el-button type="primary" size="small" :disabled="!itemsActivityId" @click="openAddItemDialog(itemsActivityId)">新增商品</el-button>
        </div>
      </template>

      <el-table :data="items" border stripe>
        <el-table-column label="序号" width="72" align="center">
          <template #default="{ $index }">
            {{ (itemPager.page - 1) * itemPager.page_size + $index + 1 }}
          </template>
        </el-table-column>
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
            <el-button size="small" @click="openEditItemDialog(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="removeItem(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="itemPager.page"
          v-model:page-size="itemPager.page_size"
          :total="itemPager.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleItemPageSizeChange"
          @current-change="loadItemsForDialog"
        />
      </div>
    </el-dialog>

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
        <el-form-item label="内容ID">
          <el-select
            v-model="itemForm.goods_id"
            filterable
            remote
            clearable
            :remote-method="loadGoodsOptions"
            :loading="goodsLoading"
            placeholder="请输入标题搜索并选择"
            style="width: 100%"
            @change="syncItemSnapshotByGoods"
          >
            <el-option
              v-for="item in goodsOptions"
              :key="item.id"
              :label="item.searchText"
              :value="item.id"
            >
              <div class="related-option" :class="{ 'related-option--off': Number(item.status) === 0 }">
                <img v-if="item.cover" :src="item.cover" class="related-option__cover" alt="" />
                <div v-else class="related-option__cover related-option__cover--placeholder">无图</div>
                <div class="related-option__body">
                  <div class="related-option__title">{{ item.title }}</div>
                  <div class="related-option__meta">
                    <span class="related-option__status" :class="Number(item.status) === 1 ? 'on' : 'off'">
                      {{ Number(item.status) === 1 ? '上架' : '下架' }}
                    </span>
                  </div>
                </div>
              </div>
            </el-option>
          </el-select>
        </el-form-item>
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
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import {
  fetchDramaList,
  fetchNovelList,
  fetchFlashSaleActivities,
  saveFlashSaleActivity,
  copyFlashSaleActivity,
  batchCopyFlashSaleActivity,
  batchFlashSaleActivityStatus,
  publishFlashSaleActivity,
  closeFlashSaleActivity,
  fetchFlashSaleItems,
  saveFlashSaleItem,
  deleteFlashSaleItem
} from '../utils/api'

const activities = ref([])
const items = ref([])
const selectedActivityIds = ref([])
const activityPager = reactive({
  page: 1,
  page_size: 20,
  total: 0
})
const itemsDialogVisible = ref(false)
const itemsActivityId = ref(0)
const itemsActivityName = ref('')
const itemPager = reactive({
  page: 1,
  page_size: 20,
  total: 0
})
const itemContextActivityId = ref(0)
const activityDialogVisible = ref(false)
const itemDialogVisible = ref(false)
const goodsOptions = ref([])
const goodsLoading = ref(false)
const filters = reactive({
  keyword: '',
  status: '',
  risk_minutes: 60
})
let flashSaleSse = null
let sseReloading = false
let flashSaleLastVersion = 0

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
  goods_id: 0,
  title_snapshot: '',
  cover_snapshot: '',
  origin_price: 9.9,
  seckill_price: 4.9,
  total_stock: 100,
  limit_per_user: 1,
  status: 1
})

const statusText = (s) => ({ 0: '草稿', 1: '待开始', 2: '进行中', 3: '已结束', 4: '已关闭' }[Number(s)] || '-')
const goodsTypeText = (type) => (Number(type) === 10 ? '短剧' : '小说')
const riskLevelText = (level) => ({
  safe: '安全',
  attention: '关注',
  warning: '预警',
  critical: '高危'
}[String(level || '')] || '未知')
const riskTagType = (level) => ({
  safe: 'success',
  attention: 'info',
  warning: 'warning',
  critical: 'danger'
}[String(level || '')] || 'info')
const riskProgressStatus = (level) => ({
  safe: 'success',
  attention: '',
  warning: 'warning',
  critical: 'exception'
}[String(level || '')] || '')

const itemsDialogTitle = computed(() => {
  const name = String(itemsActivityName.value || '').trim()
  const id = Number(itemsActivityId.value || 0)
  if (name && id > 0) {
    return `活动商品 · ${name}（ID：${id}）`
  }
  if (id > 0) {
    return `活动商品（ID：${id}）`
  }
  return '活动商品'
})

const loadActivities = async () => {
  const res = await fetchFlashSaleActivities({
    page: activityPager.page,
    page_size: activityPager.page_size,
    keyword: filters.keyword || undefined,
    status: filters.status === '' ? undefined : filters.status,
    with_risk: 1,
    risk_minutes: Number(filters.risk_minutes || 60)
  })
  activities.value = res.list || []
  activityPager.total = Number(res.total || 0)
  if (itemsDialogVisible.value && itemsActivityId.value && !activities.value.some((row) => Number(row.id) === Number(itemsActivityId.value))) {
    itemsDialogVisible.value = false
    items.value = []
    itemsActivityId.value = 0
    itemsActivityName.value = ''
  }
}

const searchActivities = async () => {
  activityPager.page = 1
  await loadActivities()
}

const resetFilters = async () => {
  filters.keyword = ''
  filters.status = ''
  filters.risk_minutes = 60
  await searchActivities()
}

const handleActivityPageSizeChange = async () => {
  activityPager.page = 1
  await loadActivities()
}

const loadItemsForDialog = async () => {
  const aid = Number(itemsActivityId.value || 0)
  if (aid < 1) return
  const res = await fetchFlashSaleItems(aid, {
    page: itemPager.page,
    page_size: itemPager.page_size
  })
  items.value = res.list || []
  itemPager.total = Number(res.total || 0)
}

const handleItemPageSizeChange = async () => {
  itemPager.page = 1
  await loadItemsForDialog()
}

const openItemsDialog = async (row) => {
  itemsActivityId.value = Number(row.id || 0)
  itemsActivityName.value = String(row.name || '')
  itemPager.page = 1
  itemsDialogVisible.value = true
  await loadItemsForDialog()
}

const onItemsDialogClosed = () => {
  items.value = []
  itemsActivityId.value = 0
  itemsActivityName.value = ''
  itemPager.page = 1
  itemPager.total = 0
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

const copyActivity = async (row) => {
  await copyFlashSaleActivity(row.id)
  ElMessage.success('复制成功')
  await loadActivities()
}

const handleActivitySelectionChange = (rows) => {
  selectedActivityIds.value = (Array.isArray(rows) ? rows : []).map((row) => Number(row.id || 0)).filter((id) => id > 0)
}

const batchUpdateStatus = async (action) => {
  if (!selectedActivityIds.value.length) {
    ElMessage.warning('请先勾选活动')
    return
  }
  const actionLabel = action === 'publish' ? '发布' : '关闭'
  await ElMessageBox.confirm(`确认批量${actionLabel}已选活动？`, '提示', { type: 'warning' })
  await batchFlashSaleActivityStatus({ ids: selectedActivityIds.value, action })
  ElMessage.success(`批量${actionLabel}成功`)
  selectedActivityIds.value = []
  await searchActivities()
}

const batchCopyActivities = async () => {
  if (!selectedActivityIds.value.length) {
    ElMessage.warning('请先勾选活动')
    return
  }
  await ElMessageBox.confirm(`确认批量复制已选 ${selectedActivityIds.value.length} 个活动？`, '提示', { type: 'warning' })
  const res = await batchCopyFlashSaleActivity({ ids: selectedActivityIds.value })
  const newIds = Array.isArray(res?.ids) ? res.ids : []
  ElMessage.success(`批量复制成功，新增 ${newIds.length} 个活动`)
  selectedActivityIds.value = []
  await searchActivities()
}

const resetItemForm = () => {
  Object.assign(itemForm, {
    id: 0,
    activity_id: itemContextActivityId.value || 0,
    goods_type: 10,
    goods_id: 0,
    title_snapshot: '',
    cover_snapshot: '',
    origin_price: 9.9,
    seckill_price: 4.9,
    total_stock: 100,
    limit_per_user: 1,
    status: 1
  })
}

const openAddItemDialog = (activityId) => {
  const aid = Number(activityId || 0)
  if (aid < 1) {
    ElMessage.warning('活动无效')
    return
  }
  itemContextActivityId.value = aid
  resetItemForm()
  goodsOptions.value = []
  loadGoodsOptions('')
  itemDialogVisible.value = true
}

const openEditItemDialog = (row) => {
  const aid = Number(row?.activity_id || itemsActivityId.value || 0)
  if (aid < 1) {
    ElMessage.warning('活动无效')
    return
  }
  itemContextActivityId.value = aid
  resetItemForm()
  if (row) Object.assign(itemForm, row)
  goodsOptions.value = []
  loadGoodsOptions('')
  itemDialogVisible.value = true
}

const buildGoodsOptions = (rows, goodsType) => {
  const typeLabel = goodsTypeText(goodsType)
  return (Array.isArray(rows) ? rows : [])
    .map((item) => ({
      id: Number(item.id || 0),
      title: String(item.title || '未命名'),
      cover: String(item.cover || ''),
      status: Number(item.status || 0),
      typeLabel,
      searchText: `${typeLabel} #${item.id || 0} - ${item.title || '未命名'}`
    }))
    .filter((item) => item.id > 0)
}

const ensureCurrentGoodsOption = () => {
  const goodsId = Number(itemForm.goods_id || 0)
  if (goodsId < 1) return
  if (goodsOptions.value.some((item) => Number(item.id) === goodsId)) return
  const typeLabel = goodsTypeText(itemForm.goods_type)
  goodsOptions.value.unshift({
    id: goodsId,
    title: itemForm.title_snapshot || `${typeLabel} #${goodsId}`,
    cover: itemForm.cover_snapshot || '',
    status: 1,
    typeLabel,
    searchText: `${typeLabel} #${goodsId} - ${itemForm.title_snapshot || `${typeLabel} #${goodsId}`}`
  })
}

const loadGoodsOptions = async (keyword = '') => {
  const goodsType = Number(itemForm.goods_type || 10)
  goodsLoading.value = true
  try {
    const params = {
      page: 1,
      page_size: 30,
      title: String(keyword || '').trim() || undefined
    }
    const data = goodsType === 10
      ? await fetchDramaList(params)
      : await fetchNovelList(params)
    goodsOptions.value = buildGoodsOptions(data?.list || [], goodsType)
    ensureCurrentGoodsOption()
  } catch (error) {
    console.error('获取商品内容选项失败:', error)
    goodsOptions.value = []
    ensureCurrentGoodsOption()
  } finally {
    goodsLoading.value = false
  }
}

const syncItemSnapshotByGoods = () => {
  const selected = goodsOptions.value.find((item) => Number(item.id) === Number(itemForm.goods_id || 0))
  if (!selected) return
  itemForm.title_snapshot = selected.title
  itemForm.cover_snapshot = selected.cover
}

const getSelectedGoodsOption = () => {
  return goodsOptions.value.find((item) => Number(item.id) === Number(itemForm.goods_id || 0)) || null
}

const submitItem = async () => {
  if (Number(itemForm.goods_id || 0) < 1) {
    ElMessage.warning('请选择商品内容ID')
    return
  }
  syncItemSnapshotByGoods()
  const selectedGoods = getSelectedGoodsOption()
  if (selectedGoods && Number(selectedGoods.status) === 0) {
    try {
      await ElMessageBox.confirm(
        '当前关联内容处于下架状态，前台可能无法正常访问，确认继续保存吗？',
        '下架内容提醒',
        { type: 'warning', confirmButtonText: '继续保存', cancelButtonText: '取消' }
      )
    } catch {
      return
    }
  }
  const payload = { ...itemForm, activity_id: itemContextActivityId.value }
  delete payload.id
  await saveFlashSaleItem(payload, itemForm.id || undefined)
  ElMessage.success('保存成功')
  itemDialogVisible.value = false
  await loadActivities()
  if (itemsDialogVisible.value) {
    await loadItemsForDialog()
  }
}

const removeItem = async (row) => {
  await ElMessageBox.confirm('确认删除该活动商品吗？', '提示', { type: 'warning' })
  await deleteFlashSaleItem(row.id)
  ElMessage.success('删除成功')
  await loadActivities()
  if (itemsDialogVisible.value) {
    await loadItemsForDialog()
  }
}

const reloadByRealtime = async () => {
  if (sseReloading) return
  sseReloading = true
  try {
    await loadActivities()
    if (itemsDialogVisible.value && itemsActivityId.value) {
      await loadItemsForDialog()
    }
  } finally {
    sseReloading = false
  }
}

const startFlashSaleSse = () => {
  if (flashSaleSse || typeof EventSource === 'undefined') return
  flashSaleSse = new EventSource('/api/flash-sale/stream?timeout=25')
  flashSaleSse.addEventListener('flash_sale_update', (event) => {
    try {
      const parsed = JSON.parse(String(event?.data || '{}'))
      if (String(parsed.event || '') === 'keepalive') {
        return
      }
      const version = Number(parsed.version || 0)
      if (!Number.isFinite(version) || version <= 0 || version <= flashSaleLastVersion) {
        return
      }
      flashSaleLastVersion = version
      reloadByRealtime()
    } catch {
    }
  })
  flashSaleSse.onerror = () => {
    // 浏览器会自动重连，不需要额外处理
  }
}

const stopFlashSaleSse = () => {
  if (!flashSaleSse) return
  flashSaleSse.close()
  flashSaleSse = null
}

onMounted(async () => {
  await loadActivities()
  startFlashSaleSse()
})

onBeforeUnmount(() => {
  stopFlashSaleSse()
})

watch(
  () => Number(itemForm.goods_type || 10),
  (type, prev) => {
    if (!itemDialogVisible.value || type === prev) return
    itemForm.goods_id = 0
    itemForm.title_snapshot = ''
    itemForm.cover_snapshot = ''
    goodsOptions.value = []
    loadGoodsOptions('')
  }
)
</script>

<style scoped>
.flash-sale-admin { display: flex; flex-direction: column; gap: 14px; }
.card-head { display: flex; align-items: center; justify-content: space-between; font-weight: 600; }
.head-actions { display: flex; align-items: center; gap: 8px; }
.filters { display: flex; gap: 10px; margin-bottom: 12px; }
.pagination { display: flex; justify-content: flex-end; margin-top: 12px; }
.items-dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding-right: 36px;
  box-sizing: border-box;
}
.risk-health-cell { display: flex; flex-direction: column; gap: 6px; min-width: 0; }

.related-option {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 42px;
  padding: 2px 0;
}

.related-option--off {
  opacity: 0.56;
}

.related-option__cover {
  width: 54px;
  height: 32px;
  border-radius: 6px;
  object-fit: cover;
  border: 1px solid rgba(148, 163, 184, 0.28);
  flex-shrink: 0;
}

.related-option__cover--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #94a3b8;
  background: rgba(148, 163, 184, 0.14);
}

.related-option__body {
  min-width: 0;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.related-option__title {
  color: #0f172a;
  font-size: 13px;
  line-height: 1.2;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.related-option__meta {
  margin-top: 0;
  font-size: 12px;
  color: #64748b;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.related-option__status {
  padding: 0 6px;
  border-radius: 999px;
}

.related-option__status.on {
  color: #047857;
  background: rgba(16, 185, 129, 0.16);
}

.related-option__status.off {
  color: #9f1239;
  background: rgba(244, 63, 94, 0.14);
}

:deep(.el-select-dropdown__item) {
  height: auto;
  min-height: 52px;
  line-height: 1.3;
  padding-top: 6px;
  padding-bottom: 6px;
}

:deep(.el-select-dropdown__item span) {
  display: inline-flex;
  width: 100%;
}
</style>

