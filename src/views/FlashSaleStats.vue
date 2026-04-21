<template>
  <div class="flash-sale-stats-page">
    <el-card shadow="never">
      <template #header>
        <div class="head">
          <span>秒杀活动统计</span>
          <div class="head-filters">
            <el-select v-model="activityId" placeholder="请选择活动" style="width: 280px" @change="onActivityChanged">
              <el-option v-for="a in activities" :key="a.id" :label="a.name" :value="a.id" />
            </el-select>
            <el-date-picker
              v-model="timeRange"
              type="datetimerange"
              range-separator="至"
              start-placeholder="统计开始"
              end-placeholder="统计结束"
              value-format="YYYY-MM-DD HH:mm:ss"
              style="width: 360px"
            />
            <el-select v-model="granularity" style="width: 130px">
              <el-option label="按分钟" value="minute" />
              <el-option label="按小时" value="hour" />
              <el-option label="按天" value="day" />
            </el-select>
            <el-button type="primary" @click="loadStats">查询</el-button>
            <el-button @click="resetRange">重置</el-button>
          </div>
        </div>
      </template>

      <el-row v-if="activityId" :gutter="12" class="stat-row">
        <el-col :span="4"><el-statistic title="GMV" :value="stats.gmv || 0" prefix="￥" /></el-col>
        <el-col :span="4"><el-statistic title="下单数" :value="stats.order_count || 0" /></el-col>
        <el-col :span="4"><el-statistic title="支付单数" :value="stats.pay_order_count || 0" /></el-col>
        <el-col :span="4"><el-statistic title="支付率" :value="(stats.pay_rate || 0) * 100" suffix="%" /></el-col>
        <el-col :span="4"><el-statistic title="售罄商品数" :value="stats.sold_out_count || 0" /></el-col>
        <el-col :span="4"><el-statistic :title="peakLabel" :value="stats.peak_qps || 0" /></el-col>
      </el-row>

      <el-table v-if="activityId" :data="stats.timeline || []" border stripe>
        <el-table-column prop="time_bucket" :label="bucketLabel" width="180" />
        <el-table-column prop="order_count" label="下单数" width="100" />
        <el-table-column prop="paid_count" label="支付数" width="100" />
      </el-table>

      <el-empty v-if="!activityId" description="请选择活动查看统计" />
    </el-card>

    <el-card shadow="never" class="risk-card">
      <template #header>
        <div class="head">
          <span>秒杀风控</span>
          <div class="head-filters">
            <el-select v-model="riskTab" style="width: 160px" @change="onRiskTabChanged">
              <el-option label="拦截日志" value="logs" />
              <el-option label="黑名单管理" value="blacklist" />
            </el-select>
            <template v-if="riskTab === 'logs'">
              <el-select v-model="logFilters.target_type" clearable placeholder="对象类型" style="width: 140px">
                <el-option label="用户" value="user" />
                <el-option label="IP" value="ip" />
                <el-option label="设备" value="device" />
              </el-select>
              <el-input v-model="logFilters.target_value" clearable placeholder="对象值" style="width: 220px" />
              <el-select v-model="logFilters.reason" clearable placeholder="原因" style="width: 170px">
                <el-option label="用户限频" value="user_rate_limit" />
                <el-option label="IP限频" value="ip_rate_limit" />
                <el-option label="设备限频" value="device_rate_limit" />
                <el-option label="黑名单拦截" value="blacklist_blocked" />
              </el-select>
              <el-date-picker
                v-model="logFilters.time_range"
                type="datetimerange"
                range-separator="至"
                start-placeholder="开始时间"
                end-placeholder="结束时间"
                value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 320px"
              />
              <el-button type="primary" @click="searchRiskLogs">查询</el-button>
              <el-button @click="resetRiskLogs">重置</el-button>
            </template>
            <template v-else>
              <el-select v-model="blacklistFilters.target_type" clearable placeholder="对象类型" style="width: 140px">
                <el-option label="用户" value="user" />
                <el-option label="IP" value="ip" />
                <el-option label="设备" value="device" />
              </el-select>
              <el-input v-model="blacklistFilters.target_value" clearable placeholder="对象值" style="width: 220px" />
              <el-select v-model="blacklistFilters.scene" clearable placeholder="场景" style="width: 140px">
                <el-option label="全部" value="all" />
                <el-option label="下单" value="create_order" />
              </el-select>
              <el-select v-model="blacklistFilters.status" clearable placeholder="状态" style="width: 120px">
                <el-option label="生效" :value="1" />
                <el-option label="停用" :value="0" />
              </el-select>
              <el-button type="primary" @click="searchBlacklist">查询</el-button>
              <el-button @click="resetBlacklist">重置</el-button>
              <el-button type="success" @click="openBlacklistDialog()">新增黑名单</el-button>
            </template>
          </div>
        </div>
      </template>

      <div v-if="riskTab === 'logs'" class="risk-summary" v-loading="riskSummaryLoading">
        <div class="risk-summary-head">
          <div class="head-filters">
            <span>近</span>
            <el-select v-model="summaryMinutes" style="width: 100px" @change="loadRiskSummary">
              <el-option label="60分钟" :value="60" />
              <el-option label="180分钟" :value="180" />
              <el-option label="360分钟" :value="360" />
              <el-option label="1440分钟" :value="1440" />
            </el-select>
              <el-select v-model="riskGranularity" style="width: 110px" @change="loadRiskSummary">
                <el-option label="按分钟" value="minute" />
                <el-option label="按小时" value="hour" />
                <el-option label="按天" value="day" />
              </el-select>
            <el-button @click="loadRiskSummary">刷新统计</el-button>
          </div>
          <div class="head-filters">
            <span>阈值</span>
            <el-select v-model="riskThresholdScope" style="width: 130px" @change="loadRiskThreshold">
              <el-option label="当前活动" value="activity" />
              <el-option label="全局默认" value="global" />
            </el-select>
            <el-tag v-if="riskThresholdScope === 'activity'" :type="riskThresholdOverridden ? 'success' : 'info'">
              {{ riskThresholdOverridden ? '已启用活动覆盖' : '继承全局默认' }}
            </el-tag>
            <el-input-number v-model="riskThreshold.safe_min" :min="1" :max="100" :step="1" controls-position="right" />
            <el-input-number v-model="riskThreshold.attention_min" :min="1" :max="99" :step="1" controls-position="right" />
            <el-input-number v-model="riskThreshold.warning_min" :min="0" :max="98" :step="1" controls-position="right" />
            <el-button
              v-if="riskThresholdScope === 'activity'"
              :loading="riskThresholdSaving"
              @click="resetActivityRiskThreshold"
            >
              恢复全局默认
            </el-button>
            <el-button type="primary" :loading="riskThresholdSaving" @click="saveRiskThreshold">保存阈值</el-button>
          </div>
          <div class="summary-time">最近命中：{{ riskSummary.latest_block_time || '-' }}</div>
        </div>
        <el-row :gutter="12" class="stat-row">
          <el-col :span="6"><el-statistic title="拦截总数" :value="riskSummary.total_blocked || 0" /></el-col>
          <el-col :span="6"><el-statistic title="原因分类数" :value="(riskSummary.by_reason || []).length" /></el-col>
          <el-col :span="6"><el-statistic title="Top IP数" :value="(riskSummary.top_ips || []).length" /></el-col>
          <el-col :span="6"><el-statistic title="Top 设备数" :value="(riskSummary.top_devices || []).length" /></el-col>
        </el-row>
          <el-table :data="riskSummary.trend || []" size="small" border stripe class="trend-table">
            <el-table-column prop="time_bucket" :label="riskTrendLabel" width="180" />
            <el-table-column prop="count" label="命中数" width="100" />
          </el-table>
        <el-table :data="riskHealthHistory.trend || []" size="small" border stripe class="trend-table" v-loading="riskHealthLoading">
          <el-table-column prop="time_bucket" :label="riskTrendLabel" width="180" />
          <el-table-column prop="health" label="健康分" width="90" />
          <el-table-column label="风险等级" width="110">
            <template #default="{ row }">{{ riskLevelText(row.risk_level) }}</template>
          </el-table-column>
          <el-table-column prop="risk_count" label="命中数" width="90" />
          <el-table-column prop="order_count" label="下单数" width="90" />
        </el-table>
        <div class="risk-grid">
          <el-table :data="riskSummary.by_reason || []" size="small" border stripe>
            <el-table-column prop="reason" label="拦截原因" min-width="120" />
            <el-table-column prop="count" label="次数" width="90" />
          </el-table>
          <el-table :data="riskSummary.top_ips || []" size="small" border stripe>
            <el-table-column prop="client_ip" label="Top IP" min-width="140" />
            <el-table-column prop="count" label="次数" width="90" />
          </el-table>
          <el-table :data="riskSummary.top_devices || []" size="small" border stripe>
            <el-table-column prop="device_id" label="Top 设备" min-width="160" show-overflow-tooltip />
            <el-table-column prop="count" label="次数" width="90" />
          </el-table>
            <el-table :data="riskSummary.top_users || []" size="small" border stripe>
              <el-table-column prop="user_id" label="Top 用户ID" min-width="120" />
              <el-table-column prop="count" label="次数" width="90" />
            </el-table>
        </div>
      </div>

      <el-table v-if="riskTab === 'logs'" :data="riskLogs" border stripe v-loading="riskLogLoading">
        <el-table-column prop="create_time" label="时间" width="170" />
        <el-table-column prop="reason" label="拦截原因" width="140" />
        <el-table-column prop="activity_name" label="活动" min-width="140" />
        <el-table-column prop="item_title" label="商品" min-width="160" />
        <el-table-column prop="user_id" label="用户ID" width="100" />
        <el-table-column prop="client_ip" label="IP" width="140" />
        <el-table-column prop="device_id" label="设备ID" min-width="180" show-overflow-tooltip />
        <el-table-column label="附加信息" min-width="220">
          <template #default="{ row }">
            <span>{{ formatExtra(row.extra_json) }}</span>
          </template>
        </el-table-column>
      </el-table>

      <el-table v-else :data="blacklistRows" border stripe v-loading="blacklistLoading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="scene" label="场景" width="110" />
        <el-table-column prop="target_type" label="对象类型" width="100" />
        <el-table-column prop="target_value" label="对象值" min-width="180" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="Number(row.status) === 1 ? 'success' : 'info'">
              {{ Number(row.status) === 1 ? '生效' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="expire_time" label="过期时间" width="170" />
        <el-table-column prop="note" label="备注" min-width="200" show-overflow-tooltip />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openBlacklistDialog(row)">编辑</el-button>
            <el-button link type="danger" @click="removeBlacklist(row)">移除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager-wrap">
        <el-pagination
          background
          layout="total, sizes, prev, pager, next"
          :total="riskTab === 'logs' ? riskLogPager.total : blacklistPager.total"
          :current-page="riskTab === 'logs' ? riskLogPager.page : blacklistPager.page"
          :page-size="riskTab === 'logs' ? riskLogPager.page_size : blacklistPager.page_size"
          :page-sizes="[10, 20, 50]"
          @current-change="handleRiskPageChange"
          @size-change="handleRiskPageSizeChange"
        />
      </div>
    </el-card>

    <el-dialog v-model="blacklistDialog.visible" :title="blacklistDialog.id ? '编辑黑名单' : '新增黑名单'" width="540px">
      <el-form :model="blacklistDialog.form" label-width="90px">
        <el-form-item label="场景">
          <el-select v-model="blacklistDialog.form.scene" style="width: 100%">
            <el-option label="全部" value="all" />
            <el-option label="下单" value="create_order" />
          </el-select>
        </el-form-item>
        <el-form-item label="对象类型">
          <el-select v-model="blacklistDialog.form.target_type" style="width: 100%">
            <el-option label="用户" value="user" />
            <el-option label="IP" value="ip" />
            <el-option label="设备" value="device" />
          </el-select>
        </el-form-item>
        <el-form-item label="对象值">
          <el-input v-model="blacklistDialog.form.target_value" placeholder="如：123 / 192.168.1.1 / 设备ID" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="blacklistDialog.form.status" style="width: 100%">
            <el-option label="生效" :value="1" />
            <el-option label="停用" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item label="过期时间">
          <el-date-picker
            v-model="blacklistDialog.form.expire_time"
            type="datetime"
            placeholder="可不填，表示长期有效"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="blacklistDialog.form.note" type="textarea" :rows="2" maxlength="255" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="blacklistDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="blacklistDialog.saving" @click="saveBlacklistDialog">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  createFlashSaleRiskBlacklist,
  deleteFlashSaleRiskBlacklist,
  fetchFlashSaleActivities,
  fetchFlashSaleRiskHealthThreshold,
  fetchFlashSaleRiskHealthHistory,
  fetchFlashSaleRiskBlacklist,
  fetchFlashSaleRiskLogs,
  fetchFlashSaleRiskSummary,
  fetchFlashSaleStats,
  updateFlashSaleRiskHealthThreshold,
  updateFlashSaleRiskBlacklist
} from '../utils/api'

const activities = ref([])
const activityId = ref()
const stats = reactive({})
const timeRange = ref([])
const granularity = ref('minute')
const riskTab = ref('logs')
const riskLogs = ref([])
const riskLogLoading = ref(false)
const riskSummaryLoading = ref(false)
const summaryMinutes = ref(60)
const riskGranularity = ref('minute')
const riskSummary = reactive({
  total_blocked: 0,
  latest_block_time: '',
  by_reason: [],
  top_ips: [],
  top_devices: [],
  top_users: [],
  trend: []
})
const riskHealthLoading = ref(false)
const riskHealthHistory = reactive({
  latest_health: 100,
  latest_level: 'safe',
  trend: []
})
const riskThreshold = reactive({
  safe_min: 85,
  attention_min: 60,
  warning_min: 35
})
const riskThresholdOverridden = ref(false)
const riskThresholdSaving = ref(false)
const riskThresholdScope = ref('activity')
const riskLogPager = reactive({ page: 1, page_size: 10, total: 0 })
const logFilters = reactive({ target_type: '', target_value: '', reason: '', time_range: [] })
const blacklistRows = ref([])
const blacklistLoading = ref(false)
const blacklistPager = reactive({ page: 1, page_size: 10, total: 0 })
const blacklistFilters = reactive({ target_type: '', target_value: '', scene: '', status: '', time_range: [] })
const blacklistDialog = reactive({
  visible: false,
  saving: false,
  id: 0,
  form: { scene: 'create_order', target_type: 'user', target_value: '', status: 1, expire_time: '', note: '' }
})

const bucketLabel = computed(() => ({
  minute: '分钟',
  hour: '小时',
  day: '日期'
}[granularity.value] || '时间'))

const peakLabel = computed(() => ({
  minute: '峰值QPS(分钟)',
  hour: '峰值QPS(小时)',
  day: '峰值QPS(天)'
}[granularity.value] || '峰值QPS'))

const riskTrendLabel = computed(() => ({
  minute: '分钟',
  hour: '小时',
  day: '日期'
}[riskGranularity.value] || '时间'))

const riskLevelText = (level) => ({
  safe: '安全',
  attention: '关注',
  warning: '预警',
  critical: '高危'
}[String(level || '')] || '未知')

const loadRiskThreshold = async () => {
  const params = {}
  if (riskThresholdScope.value === 'activity' && activityId.value) {
    params.activity_id = Number(activityId.value)
  }
  const res = await fetchFlashSaleRiskHealthThreshold(params)
  riskThreshold.safe_min = Number(res.safe_min || 85)
  riskThreshold.attention_min = Number(res.attention_min || 60)
  riskThreshold.warning_min = Number(res.warning_min || 35)
  riskThresholdOverridden.value = Number(res.activity_overridden || 0) === 1
}

const loadActivities = async () => {
  const res = await fetchFlashSaleActivities({ page: 1, page_size: 100 })
  activities.value = res.list || []
  if (!activityId.value && activities.value.length > 0) {
    activityId.value = activities.value[0].id
  }
}

const loadStats = async () => {
  if (!activityId.value) return
  const startTime = Array.isArray(timeRange.value) ? timeRange.value[0] : ''
  const endTime = Array.isArray(timeRange.value) ? timeRange.value[1] : ''
  const res = await fetchFlashSaleStats(activityId.value, {
    start_time: startTime || undefined,
    end_time: endTime || undefined,
    granularity: granularity.value
  })
  Object.assign(stats, res || {})
}

const onActivityChanged = async () => {
  await loadStats()
  if (riskTab.value === 'logs') {
    await loadRiskThreshold()
    await loadRiskSummary()
    await loadRiskHealthHistory()
    await loadRiskLogs()
  }
}

const resetRange = async () => {
  timeRange.value = []
  granularity.value = 'minute'
  await loadStats()
}

const formatExtra = (extraJson) => {
  const raw = String(extraJson || '').trim()
  if (!raw) return '-'
  try {
    const parsed = JSON.parse(raw)
    return JSON.stringify(parsed)
  } catch {
    return raw
  }
}

const loadRiskLogs = async () => {
  riskLogLoading.value = true
  try {
    const params = {
      page: riskLogPager.page,
      page_size: riskLogPager.page_size,
      reason: logFilters.reason || undefined,
      target_type: logFilters.target_type || undefined,
      target_value: logFilters.target_value || undefined,
      start_time: Array.isArray(logFilters.time_range) ? logFilters.time_range[0] : undefined,
      end_time: Array.isArray(logFilters.time_range) ? logFilters.time_range[1] : undefined
    }
    const res = await fetchFlashSaleRiskLogs(params)
    riskLogs.value = res.list || []
    riskLogPager.total = Number(res.total || 0)
  } finally {
    riskLogLoading.value = false
  }
}

const loadRiskSummary = async () => {
  riskSummaryLoading.value = true
  try {
    const res = await fetchFlashSaleRiskSummary({
      minutes: summaryMinutes.value,
      activity_id: Number(activityId.value || 0) || undefined,
      granularity: riskGranularity.value
    })
    riskSummary.total_blocked = Number(res.total_blocked || 0)
    riskSummary.latest_block_time = String(res.latest_block_time || '')
    riskSummary.by_reason = Array.isArray(res.by_reason) ? res.by_reason : []
    riskSummary.top_ips = Array.isArray(res.top_ips) ? res.top_ips : []
    riskSummary.top_devices = Array.isArray(res.top_devices) ? res.top_devices : []
    riskSummary.top_users = Array.isArray(res.top_users) ? res.top_users : []
    riskSummary.trend = Array.isArray(res.trend) ? res.trend : []
  } finally {
    riskSummaryLoading.value = false
  }
  await loadRiskHealthHistory()
}

const loadRiskHealthHistory = async () => {
  if (!activityId.value) {
    riskHealthHistory.latest_health = 100
    riskHealthHistory.latest_level = 'safe'
    riskHealthHistory.trend = []
    return
  }
  riskHealthLoading.value = true
  try {
    const res = await fetchFlashSaleRiskHealthHistory({
      activity_id: Number(activityId.value || 0),
      minutes: summaryMinutes.value,
      granularity: riskGranularity.value
    })
    riskHealthHistory.latest_health = Number(res.latest_health || 100)
    riskHealthHistory.latest_level = String(res.latest_level || 'safe')
    riskHealthHistory.trend = Array.isArray(res.trend) ? res.trend : []
  } finally {
    riskHealthLoading.value = false
  }
}

const saveRiskThreshold = async () => {
  const safe = Number(riskThreshold.safe_min || 0)
  const attention = Number(riskThreshold.attention_min || 0)
  const warning = Number(riskThreshold.warning_min || 0)
  if (!(safe > attention && attention > warning)) {
    ElMessage.warning('阈值需满足：安全 > 关注 > 预警')
    return
  }
  riskThresholdSaving.value = true
  try {
    const payload = {
      safe_min: safe,
      attention_min: attention,
      warning_min: warning
    }
    if (riskThresholdScope.value === 'activity' && activityId.value) {
      payload.activity_id = Number(activityId.value)
    }
    const res = await updateFlashSaleRiskHealthThreshold({
      ...payload
    })
    riskThreshold.safe_min = Number(res.safe_min || safe)
    riskThreshold.attention_min = Number(res.attention_min || attention)
    riskThreshold.warning_min = Number(res.warning_min || warning)
    riskThresholdOverridden.value = Number(res.activity_overridden || 0) === 1
    ElMessage.success('阈值已更新')
    await loadRiskSummary()
  } finally {
    riskThresholdSaving.value = false
  }
}

const resetActivityRiskThreshold = async () => {
  if (!activityId.value) {
    ElMessage.warning('请先选择活动')
    return
  }
  try {
    await ElMessageBox.confirm('恢复后将删除当前活动的阈值覆盖，改为使用全局默认阈值，是否继续？', '恢复确认', {
      type: 'warning',
      confirmButtonText: '确认恢复',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }
  riskThresholdSaving.value = true
  try {
    const res = await updateFlashSaleRiskHealthThreshold({
      activity_id: Number(activityId.value),
      reset_to_global: 1
    })
    riskThreshold.safe_min = Number(res.safe_min || 85)
    riskThreshold.attention_min = Number(res.attention_min || 60)
    riskThreshold.warning_min = Number(res.warning_min || 35)
    riskThresholdOverridden.value = Number(res.activity_overridden || 0) === 1
    ElMessage.success('已恢复为全局默认阈值')
    await loadRiskSummary()
  } finally {
    riskThresholdSaving.value = false
  }
}

const loadBlacklist = async () => {
  blacklistLoading.value = true
  try {
    const params = {
      page: blacklistPager.page,
      page_size: blacklistPager.page_size,
      target_type: blacklistFilters.target_type || undefined,
      target_value: blacklistFilters.target_value || undefined,
      scene: blacklistFilters.scene || undefined,
      status: blacklistFilters.status === '' ? undefined : blacklistFilters.status
    }
    const res = await fetchFlashSaleRiskBlacklist(params)
    blacklistRows.value = res.list || []
    blacklistPager.total = Number(res.total || 0)
  } finally {
    blacklistLoading.value = false
  }
}

const onRiskTabChanged = async () => {
  if (riskTab.value === 'logs') {
    riskLogPager.page = 1
    await loadRiskSummary()
    await loadRiskHealthHistory()
    await loadRiskLogs()
  } else {
    blacklistPager.page = 1
    await loadBlacklist()
  }
}

const searchRiskLogs = async () => {
  riskLogPager.page = 1
  await loadRiskLogs()
}

const resetRiskLogs = async () => {
  logFilters.target_type = ''
  logFilters.target_value = ''
  logFilters.reason = ''
  logFilters.time_range = []
  riskLogPager.page = 1
  await loadRiskLogs()
}

const searchBlacklist = async () => {
  blacklistPager.page = 1
  await loadBlacklist()
}

const resetBlacklist = async () => {
  blacklistFilters.target_type = ''
  blacklistFilters.target_value = ''
  blacklistFilters.scene = ''
  blacklistFilters.status = ''
  blacklistPager.page = 1
  await loadBlacklist()
}

const handleRiskPageChange = async (newPage) => {
  if (riskTab.value === 'logs') {
    riskLogPager.page = newPage
    await loadRiskLogs()
    return
  }
  blacklistPager.page = newPage
  await loadBlacklist()
}

const handleRiskPageSizeChange = async (newSize) => {
  if (riskTab.value === 'logs') {
    riskLogPager.page_size = newSize
    riskLogPager.page = 1
    await loadRiskLogs()
    return
  }
  blacklistPager.page_size = newSize
  blacklistPager.page = 1
  await loadBlacklist()
}

const openBlacklistDialog = (row = null) => {
  blacklistDialog.id = Number(row?.id || 0)
  blacklistDialog.form = {
    scene: row?.scene || 'create_order',
    target_type: row?.target_type || 'user',
    target_value: row?.target_value || '',
    status: row ? Number(row.status) : 1,
    expire_time: row?.expire_time || '',
    note: row?.note || ''
  }
  blacklistDialog.visible = true
}

const saveBlacklistDialog = async () => {
  const payload = {
    scene: blacklistDialog.form.scene,
    target_type: blacklistDialog.form.target_type,
    target_value: String(blacklistDialog.form.target_value || '').trim(),
    status: Number(blacklistDialog.form.status || 0),
    expire_time: blacklistDialog.form.expire_time || '',
    note: String(blacklistDialog.form.note || '').trim()
  }
  if (!payload.target_value) {
    ElMessage.warning('对象值不能为空')
    return
  }
  blacklistDialog.saving = true
  try {
    if (blacklistDialog.id > 0) {
      await updateFlashSaleRiskBlacklist(blacklistDialog.id, payload)
      ElMessage.success('更新成功')
    } else {
      await createFlashSaleRiskBlacklist(payload)
      ElMessage.success('创建成功')
    }
    blacklistDialog.visible = false
    await loadBlacklist()
  } finally {
    blacklistDialog.saving = false
  }
}

const removeBlacklist = async (row) => {
  try {
    await ElMessageBox.confirm('确认移除该黑名单？', '提示', { type: 'warning' })
    await deleteFlashSaleRiskBlacklist(row.id)
    ElMessage.success('移除成功')
    await loadBlacklist()
  } catch {
  }
}

onMounted(async () => {
  await loadActivities()
  await loadStats()
  await loadRiskThreshold()
  await loadRiskSummary()
  await loadRiskHealthHistory()
  await loadRiskLogs()
})
</script>

<style scoped>
.head { display: flex; justify-content: space-between; align-items: center; }
.head-filters { display: flex; gap: 10px; align-items: center; }
.stat-row { margin-bottom: 12px; }
.risk-card { margin-top: 14px; }
.pager-wrap { margin-top: 12px; display: flex; justify-content: flex-end; }
.risk-summary { margin-bottom: 14px; }
.risk-summary-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.summary-time { color: #64748b; font-size: 12px; }
.trend-table { margin-bottom: 10px; }
.risk-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 12px; }
</style>

