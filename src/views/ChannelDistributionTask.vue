<template>
  <div class="page-wrap">
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <el-input v-model="query.task_no" placeholder="任务号" clearable style="width: 220px" @keyup.enter="fetchList" />
        <el-select v-model="query.channel_code" placeholder="渠道" clearable style="width: 160px">
          <el-option v-for="item in channelOptions" :key="item.channel_code" :label="item.channel_name" :value="item.channel_code" />
        </el-select>
        <el-select v-model="query.status" placeholder="状态" clearable style="width: 160px">
          <el-option label="草稿" value="draft" />
          <el-option label="待发布" value="queued" />
          <el-option label="处理中" value="processing" />
          <el-option label="成功" value="success" />
          <el-option label="部分成功" value="partial_success" />
          <el-option label="失败" value="failed" />
        </el-select>
        <el-select v-model="query.audit_status" placeholder="审核" clearable style="width: 160px">
          <el-option label="待审核" value="pending" />
          <el-option label="已通过" value="approved" />
          <el-option label="已驳回" value="rejected" />
        </el-select>
        <el-button type="primary" @click="fetchList">查询</el-button>
      </div>
    </el-card>

    <el-card shadow="never">
      <template #header>
        <div class="head">
          <span>分发任务</span>
          <el-space>
            <el-button :disabled="batchTaskNos.length === 0" @click="batchAudit('approved')">批量通过</el-button>
            <el-button :disabled="batchTaskNos.length === 0" type="warning" plain @click="batchAudit('rejected')">批量驳回</el-button>
            <el-button type="primary" @click="openCreateDialog">新建任务</el-button>
          </el-space>
        </div>
      </template>

      <el-table v-loading="loading" :data="list" stripe @selection-change="onSelectionChange">
        <el-table-column type="selection" width="48" />
        <el-table-column prop="task_no" label="任务号" min-width="180" />
        <el-table-column label="渠道数" width="90">
          <template #default="{ row }">
            <span>{{ Number(row.channel_count || 0) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="渠道列表" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            {{ channelNamesText(row.channel_codes) }}
          </template>
        </el-table-column>
        <el-table-column prop="content_type" label="内容类型" width="100" />
        <el-table-column prop="content_id" label="内容ID" width="100" />
        <el-table-column prop="status" label="状态" width="120" />
        <el-table-column label="审核" width="120">
          <template #default="{ row }">
            <span>{{ auditStatusText(row.audit_status) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="驳回原因" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            {{ rejectRemarkText(row.audit_status, row.audit_remark) }}
          </template>
        </el-table-column>
        <el-table-column prop="retry_count" label="重试" width="80" />
        <el-table-column prop="update_time" label="更新时间" min-width="160" />
        <el-table-column label="操作" width="360" fixed="right">
          <template #default="{ row }">
            <el-space>
              <el-button link @click="viewDetail(row)">详情</el-button>
              <el-button link type="primary" @click="audit(row, 'approved')">通过任务组</el-button>
              <el-button link type="warning" @click="audit(row, 'rejected')">驳回任务组</el-button>
              <el-button link type="primary" @click="retry(row)">重试任务组</el-button>
              <el-button link @click="viewLogs(row)">日志</el-button>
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

    <el-dialog v-model="createVisible" title="新建分发任务" width="560px">
      <el-form :model="createForm" label-width="110px">
        <el-form-item label="内容类型">
          <el-select v-model="createForm.content_type" @change="onContentTypeChange">
            <el-option label="短剧" value="drama" />
            <el-option label="小说" value="novel" />
          </el-select>
        </el-form-item>
        <el-form-item label="关联内容">
          <el-select
            v-model="createForm.content_id"
            filterable
            remote
            clearable
            :remote-method="loadContentOptions"
            :loading="contentOptionsLoading"
            placeholder="请输入标题搜索并选择"
            style="width: 100%"
          >
            <el-option
              v-for="item in contentOptions"
              :key="item.id"
              :label="item.searchText"
              :value="item.id"
            >
              <div class="content-option" :class="{ 'content-option--off': Number(item.status) === 0 }">
                <img v-if="item.cover" :src="item.cover" class="content-option__cover" alt="" />
                <div v-else class="content-option__cover content-option__cover--placeholder">无图</div>
                <div class="content-option__body">
                  <div class="content-option__title">{{ item.title }}</div>
                  <div class="content-option__meta">
                    <span class="content-option__status" :class="Number(item.status) === 1 ? 'on' : 'off'">
                      {{ Number(item.status) === 1 ? '上架' : '下架' }}
                    </span>
                  </div>
                </div>
              </div>
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="渠道">
          <el-checkbox-group v-model="createForm.channels">
            <el-checkbox v-for="item in creatableChannelOptions" :key="item.channel_code" :label="item.channel_code">
              {{ item.channel_name }}
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="creating" @click="createTask">创建</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="logVisible" title="任务日志" width="760px">
      <el-table :data="logs" stripe>
        <el-table-column prop="action" label="动作" width="120" />
        <el-table-column prop="operator_id" label="操作人" width="90" />
        <el-table-column prop="remark" label="说明" min-width="200" />
        <el-table-column prop="create_time" label="时间" min-width="160" />
      </el-table>
    </el-dialog>

    <el-drawer v-model="detailVisible" title="任务详情" size="48%">
      <el-descriptions v-if="detailTaskNo" :column="2" border style="margin-bottom: 12px">
        <el-descriptions-item label="任务号">{{ detailTaskNo }}</el-descriptions-item>
        <el-descriptions-item label="渠道条数">{{ detailItems.length }}</el-descriptions-item>
      </el-descriptions>
      <el-table :data="detailItems" stripe size="small">
        <el-table-column label="渠道" width="160">
          <template #default="{ row }">
            <span>{{ channelNameOf(row.channel_code) }}</span>
            <span class="code-tip">({{ row.channel_code }})</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="120" />
        <el-table-column prop="audit_status" label="审核" width="120" />
        <el-table-column prop="audit_remark" label="驳回原因" min-width="180" show-overflow-tooltip />
        <el-table-column prop="error_msg" label="错误信息" min-width="220" show-overflow-tooltip />
        <el-table-column prop="update_time" label="更新时间" min-width="150" />
      </el-table>
      <el-divider>任务日志</el-divider>
      <el-table :data="detailLogs" stripe size="small">
        <el-table-column prop="action" label="动作" width="110" />
        <el-table-column prop="operator_id" label="操作人" width="90" />
        <el-table-column prop="remark" label="说明" min-width="200" show-overflow-tooltip />
        <el-table-column prop="create_time" label="时间" min-width="150" />
      </el-table>
    </el-drawer>
  </div>
</template>

<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, onMounted, reactive, ref } from 'vue'
import {
  auditChannelDistributionTask,
  createChannelDistributionTask,
  fetchChannelOptions,
  fetchChannelDistributionTaskDetail,
  fetchChannelDistributionTaskLogs,
  fetchChannelDistributionTasks,
  retryChannelDistributionTask,
  fetchDramaList,
  fetchNovelList
} from '../utils/api'

const loading = ref(false)
const creating = ref(false)
const createVisible = ref(false)
const logVisible = ref(false)
const detailVisible = ref(false)
const list = ref([])
const logs = ref([])
const detailLogs = ref([])
const detailItems = ref([])
const detailTaskNo = ref('')
const channelOptions = ref([])
const creatableChannelOptions = computed(
  () => channelOptions.value.filter((item) => Number(item.status) === 1 && Number(item.supported || 0) === 1)
)
const contentOptions = ref([])
const contentOptionsLoading = ref(false)
const total = ref(0)
const selectedRows = ref([])
const batchTaskNos = ref([])
const query = reactive({
  task_no: '',
  channel_code: '',
  status: '',
  audit_status: '',
  page: 1,
  page_size: 20
})
const createForm = reactive({
  content_type: 'drama',
  content_id: 0,
  channels: []
})

const fetchList = async () => {
  loading.value = true
  try {
    const data = await fetchChannelDistributionTasks(query)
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

const onSelectionChange = (rows) => {
  selectedRows.value = Array.isArray(rows) ? rows : []
  const taskNos = selectedRows.value.map((row) => String(row.task_no || '').trim()).filter(Boolean)
  batchTaskNos.value = Array.from(new Set(taskNos))
}

const openCreateDialog = () => {
  createForm.content_id = 0
  createForm.content_type = 'drama'
  createForm.channels = creatableChannelOptions.value.map((item) => item.channel_code)
  contentOptions.value = []
  loadContentOptions('')
  if (createForm.channels.length === 0) {
    ElMessage.warning('当前没有可用于分发的已接入渠道，请先启用已接入渠道')
  }
  createVisible.value = true
}

const createTask = async () => {
  if (!createForm.content_id || createForm.channels.length === 0) {
    ElMessage.warning('请选择关联内容并选择渠道')
    return
  }
  creating.value = true
  try {
    await createChannelDistributionTask({
      content_type: createForm.content_type,
      content_id: Number(createForm.content_id),
      channels: [...createForm.channels]
    })
    ElMessage.success('创建成功，待审核')
    createVisible.value = false
    fetchList()
  } finally {
    creating.value = false
  }
}

const audit = async (row, auditStatus) => {
  try {
    let auditRemark = ''
    if (auditStatus === 'rejected') {
      const { value } = await ElMessageBox.prompt('请输入驳回原因', '审核驳回', {
        inputPlaceholder: '例如：标题含敏感词',
        inputValidator: (v) => (String(v || '').trim() ? true : '驳回原因不能为空')
      })
      auditRemark = String(value || '').trim()
    }
    await auditChannelDistributionTask(row.task_no, { audit_status: auditStatus, audit_remark: auditRemark })
    ElMessage.success(auditStatus === 'approved' ? '任务组已审核通过' : '任务组已驳回')
    fetchList()
  } catch (error) {
    if (error === 'cancel' || error === 'close') {
      return
    }
    throw error
  }
}

const retry = async (row) => {
  await retryChannelDistributionTask(row.task_no)
  ElMessage.success('任务组重试已入队')
  fetchList()
}

const batchAudit = async (auditStatus) => {
  if (batchTaskNos.value.length === 0) {
    return
  }
  try {
    let auditRemark = ''
    if (auditStatus === 'rejected') {
      const { value } = await ElMessageBox.prompt('请输入批量驳回原因', '批量驳回', {
        inputPlaceholder: '例如：素材未过审',
        inputValidator: (v) => (String(v || '').trim() ? true : '驳回原因不能为空')
      })
      auditRemark = String(value || '').trim()
    }
    const selectedMap = new Map(
      selectedRows.value.map((row) => [String(row.task_no || '').trim(), row])
    )
    let successCount = 0
    let skipCount = 0
    const failedList = []
    const skippedList = []

    for (const taskNo of batchTaskNos.value) {
      const row = selectedMap.get(taskNo)
      const currentAudit = String(row?.audit_status || '').trim()
      if (currentAudit !== 'pending') {
        skipCount += 1
        skippedList.push(taskNo)
        continue
      }
      try {
        await auditChannelDistributionTask(taskNo, { audit_status: auditStatus, audit_remark: auditRemark })
        successCount += 1
      } catch (error) {
        failedList.push({
          taskNo,
          message: String(error?.response?.data?.msg || error?.message || '未知错误')
        })
      }
    }

    const actionText = auditStatus === 'approved' ? '批量通过' : '批量驳回'
    if (failedList.length === 0 && skipCount === 0) {
      ElMessage.success(`${actionText}完成：成功 ${successCount} 条`)
    } else {
      const failedSummary = failedList.length > 0 ? `失败 ${failedList.length} 条` : ''
      const skipSummary = skipCount > 0 ? `跳过 ${skipCount} 条` : ''
      ElMessage.warning(
        `${actionText}完成：成功 ${successCount} 条${failedSummary ? `，${failedSummary}` : ''}${skipSummary ? `，${skipSummary}` : ''}`
      )
      if (failedList.length > 0) {
        const tip = failedList
          .slice(0, 5)
          .map((item) => `${item.taskNo}: ${item.message}`)
          .join('\n')
        ElMessageBox.alert(
          `${actionText}存在失败项：\n${tip}${failedList.length > 5 ? '\n...' : ''}`,
          '批量审核结果',
          { type: 'warning' }
        )
      } else if (skippedList.length > 0) {
        const tip = skippedList.slice(0, 10).join('\n')
        ElMessageBox.alert(
          `以下任务已被跳过（非待审核状态）：\n${tip}${skippedList.length > 10 ? '\n...' : ''}`,
          '批量审核结果',
          { type: 'info' }
        )
      }
    }
    fetchList()
  } catch (error) {
    if (error === 'cancel' || error === 'close') {
      return
    }
    throw error
  }
}

const viewLogs = async (row) => {
  const data = await fetchChannelDistributionTaskLogs(row.task_no)
  logs.value = Array.isArray(data?.list) ? data.list : []
  logVisible.value = true
}

const viewDetail = async (row) => {
  const [detailData, logData] = await Promise.all([
    fetchChannelDistributionTaskDetail(row.task_no),
    fetchChannelDistributionTaskLogs(row.task_no)
  ])
  detailTaskNo.value = String(detailData?.task_no || row.task_no || '')
  detailItems.value = Array.isArray(detailData?.items) ? detailData.items : []
  detailLogs.value = Array.isArray(logData?.list) ? logData.list : []
  detailVisible.value = true
}

const loadChannels = async () => {
  const data = await fetchChannelOptions()
  const listData = Array.isArray(data?.list) ? data.list : []
  channelOptions.value = listData
}

const channelNameOf = (code) => {
  const key = String(code || '')
  const hit = channelOptions.value.find((item) => String(item.channel_code) === key)
  return hit?.channel_name || key || '-'
}

const channelNamesText = (channelCodes) => {
  if (!Array.isArray(channelCodes) || channelCodes.length === 0) {
    return '-'
  }
  return channelCodes.map((code) => channelNameOf(code)).join('、')
}

const auditStatusText = (status) => {
  const key = String(status || '').trim()
  if (key === 'pending') return '待审核'
  if (key === 'approved') return '已通过'
  if (key === 'rejected') return '已驳回'
  if (key === 'mixed') return '审核不一致'
  return key || '-'
}

const rejectRemarkText = (status, remark) => {
  const key = String(status || '').trim()
  if (key !== 'rejected') {
    return '-'
  }
  const text = String(remark || '').trim()
  return text || '-'
}

const buildContentOptions = (rows, type) => {
  const typeLabel = type === 'drama' ? '短剧' : '小说'
  return (Array.isArray(rows) ? rows : []).map((item) => ({
    id: Number(item.id || 0),
    title: String(item.title || '未命名'),
    cover: String(item.cover || ''),
    status: Number(item.status || 0),
    searchText: `${typeLabel} #${item.id || 0} - ${item.title || '未命名'}`
  })).filter((item) => item.id > 0)
}

const loadContentOptions = async (keyword = '') => {
  contentOptionsLoading.value = true
  try {
    const params = {
      page: 1,
      page_size: 30,
      title: String(keyword || '').trim() || undefined
    }
    const data = createForm.content_type === 'drama'
      ? await fetchDramaList(params)
      : await fetchNovelList(params)
    contentOptions.value = buildContentOptions(data?.list || [], createForm.content_type)
  } finally {
    contentOptionsLoading.value = false
  }
}

const onContentTypeChange = () => {
  createForm.content_id = 0
  contentOptions.value = []
  loadContentOptions('')
}

onMounted(async () => {
  await loadChannels()
  await fetchList()
})
</script>

<style scoped>
.page-wrap { display: flex; flex-direction: column; gap: 12px; }
.toolbar { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.head { display: flex; justify-content: space-between; align-items: center; }
.pager { margin-top: 12px; display: flex; justify-content: flex-end; }
.content-option {
  display: flex;
  align-items: center;
  gap: 10px;
}
.content-option--off {
  opacity: 0.56;
}
.content-option__cover {
  width: 54px;
  height: 32px;
  border-radius: 6px;
  object-fit: cover;
  border: 1px solid rgba(148, 163, 184, 0.28);
  flex-shrink: 0;
}
.content-option__cover--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #94a3b8;
  background: rgba(148, 163, 184, 0.14);
}
.content-option__body {
  min-width: 0;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.content-option__title {
  color: #0f172a;
  font-size: 13px;
  line-height: 1.2;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.content-option__meta {
  font-size: 12px;
  color: #64748b;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.content-option__status {
  padding: 0 6px;
  border-radius: 999px;
}
.content-option__status.on {
  color: #047857;
  background: rgba(16, 185, 129, 0.16);
}
.content-option__status.off {
  color: #9f1239;
  background: rgba(244, 63, 94, 0.14);
}
.code-tip { color: #94a3b8; margin-left: 6px; font-size: 12px; }
</style>
