<template>
  <div class="page-wrap">
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <el-input v-model="query.task_no" placeholder="任务号" clearable style="width: 220px" @keyup.enter="fetchList" />
        <el-select v-model="query.channel_code" placeholder="渠道" clearable style="width: 160px">
          <el-option label="抖音" value="douyin" />
          <el-option label="快手" value="kuaishou" />
          <el-option label="腾讯视频" value="tencent_video" />
        </el-select>
        <el-button type="primary" @click="fetchList">查询</el-button>
      </div>
    </el-card>
    <el-card shadow="never">
      <template #header>
        <span>回调记录</span>
      </template>
      <el-table v-loading="loading" :data="list" stripe>
        <el-table-column prop="event_id" label="事件ID" min-width="200" />
        <el-table-column prop="channel_code" label="渠道" width="120" />
        <el-table-column prop="event_type" label="事件类型" min-width="150" />
        <el-table-column prop="task_no" label="任务号" min-width="160" />
        <el-table-column prop="channel_content_id" label="渠道内容ID" min-width="180" />
        <el-table-column prop="create_time" label="时间" min-width="160" />
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="viewDetail(row.id)">详情</el-button>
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
    <el-dialog v-model="detailVisible" title="回调详情" width="760px">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="事件ID">{{ detail.event_id || '-' }}</el-descriptions-item>
        <el-descriptions-item label="渠道">{{ detail.channel_code || '-' }}</el-descriptions-item>
        <el-descriptions-item label="事件类型">{{ detail.event_type || '-' }}</el-descriptions-item>
        <el-descriptions-item label="任务号">{{ detail.task_no || '-' }}</el-descriptions-item>
      </el-descriptions>
      <el-divider>原始数据</el-divider>
      <pre class="raw">{{ prettyRaw }}</pre>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { fetchChannelDistributionCallbackDetail, fetchChannelDistributionCallbacks } from '../utils/api'

const loading = ref(false)
const list = ref([])
const total = ref(0)
const detailVisible = ref(false)
const detail = ref({})
const query = reactive({
  task_no: '',
  channel_code: '',
  page: 1,
  page_size: 20
})

const fetchList = async () => {
  loading.value = true
  try {
    const data = await fetchChannelDistributionCallbacks(query)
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

const viewDetail = async (id) => {
  const data = await fetchChannelDistributionCallbackDetail(id)
  detail.value = data || {}
  detailVisible.value = true
}

const prettyRaw = computed(() => {
  const raw = detail.value?.raw_payload
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw
    return JSON.stringify(obj || {}, null, 2)
  } catch {
    return String(raw || '')
  }
})

onMounted(fetchList)
</script>

<style scoped>
.page-wrap { display: flex; flex-direction: column; gap: 12px; }
.toolbar { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.pager { margin-top: 12px; display: flex; justify-content: flex-end; }
.raw {
  margin: 0;
  max-height: 360px;
  overflow: auto;
  background: #0f172a;
  color: #e2e8f0;
  padding: 12px;
  border-radius: 6px;
  font-size: 12px;
}
</style>
