<template>
  <el-card>
    <div style="margin-bottom: 12px">
      <el-button type="primary" @click="openDrama()">新增短剧</el-button>
    </div>
    <el-table v-loading="loading" :data="list" border>
      <el-table-column type="index" label="序号" width="70" :index="rowIndex" />
      <el-table-column prop="title" label="标题" />
      <el-table-column prop="score" label="评分" width="90" />
      <el-table-column prop="total_episodes" label="总集数" width="90" />
      <el-table-column prop="play_count" label="播放量" width="100" />
      <el-table-column prop="whole_bundle_ratio" label="整剧比例" width="96">
        <template #default="{ row }">{{ formatRatio(row.whole_bundle_ratio) }}</template>
      </el-table-column>
      <el-table-column prop="price" label="整剧价(自动)" width="110" />
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">{{ statusLabel(row.status) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="280">
        <template #default="{ row }">
          <el-button size="small" @click="openDrama(row)">编辑</el-button>
          <el-button size="small" @click="openEpisodes(row)">剧集</el-button>
          <el-button size="small" type="danger" @click="remove(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <div v-if="!loading && list.length === 0" class="drama-list-empty">暂无短剧数据，可点击「新增短剧」创建</div>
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
  </el-card>

  <el-dialog v-model="dramaDialog" title="短剧编辑" width="520px">
    <el-form :model="dramaForm" label-width="100px">
      <el-form-item label="标题"><el-input v-model="dramaForm.title" /></el-form-item>
      <el-form-item label="简介">
        <el-input
          v-model="dramaForm.description"
          type="textarea"
          :rows="3"
          maxlength="500"
          show-word-limit
          placeholder="请输入短剧简介"
        />
      </el-form-item>
      <el-form-item label="评分">
        <el-input-number v-model="dramaForm.score" :min="0" :max="10" :step="0.1" :precision="1" style="width: 100%" />
      </el-form-item>
      <el-form-item label="整剧价比例">
        <el-input-number
          v-model="dramaForm.whole_bundle_ratio"
          :min="0.01"
          :max="2"
          :step="0.05"
          :precision="2"
          style="width: 100%"
        />
        <div class="drama-form-tip">整剧价 = 所有「上架」单集的标价合计 × 本比例，保存短剧或剧集后写回「整剧价」字段；无需再手填整剧价。</div>
      </el-form-item>
      <el-form-item label="整剧价(自动)">
        <el-input :model-value="dramaWholePriceHint" disabled />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="dramaForm.status" placeholder="请选择" style="width: 100%">
          <el-option v-for="o in statusOptions" :key="o.value" :label="o.label" :value="o.value" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dramaDialog = false">取消</el-button>
      <el-button type="primary" @click="saveDramaSubmit">保存</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="episodeDialog" title="剧集管理" width="1100">
    <div style="margin-bottom: 10px">
      <el-button type="primary" @click="openEpisodeForm()">新增剧集</el-button>
    </div>
    <el-table v-loading="episodeLoading" :data="episodes" border>
      <el-table-column type="index" label="序号" width="70" :index="episodeRowIndex" />
      <el-table-column prop="episode_number" label="集数" width="100" />
      <el-table-column prop="title" label="标题" min-width="120" />
      <el-table-column
        prop="video_url"
        label="视频地址"
        min-width="160"
        show-overflow-tooltip
      />
      <el-table-column prop="duration" label="时长(秒)" width="100" />
      <el-table-column prop="price" label="价格" width="90" />
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">{{ statusLabel(row.status) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="220">
        <template #default="{ row }">
          <el-button size="small" @click="openEpisodeForm(row)">编辑</el-button>
          <el-button size="small" type="danger" @click="removeEpisode(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination
      v-if="episodeTotal > 0"
      class="list-pagination"
      background
      :current-page="episodePage"
      :page-size="episodePageSize"
      :total="episodeTotal"
      :page-sizes="[10, 20, 50]"
      layout="total, sizes, prev, pager, next, jumper"
      @current-change="onEpisodePageChange"
      @size-change="onEpisodeSizeChange"
    />
  </el-dialog>

  <el-dialog v-model="episodeFormDialog" title="剧集编辑" width="640px">
    <el-form :model="episodeForm" label-width="100px">
      <el-form-item label="标题"><el-input v-model="episodeForm.title" placeholder="本集标题" /></el-form-item>
      <el-form-item label="集数">
        <el-input v-model.number="episodeForm.episode_number" type="number" min="1" placeholder="第几集" />
      </el-form-item>
      <el-form-item label="视频地址">
        <el-input
          v-model="episodeForm.video_url"
          type="textarea"
          :rows="3"
          maxlength="255"
          show-word-limit
          placeholder="播放地址：直链 m3u8/mp4 或页面 URL（与客户端播放器约定一致）"
        />
      </el-form-item>
      <el-form-item label="时长(秒)">
        <el-input v-model.number="episodeForm.duration" type="number" min="0" placeholder="0 表示未知" />
      </el-form-item>
      <el-form-item label="价格(元)">
        <el-input v-model="episodeForm.price" placeholder="单集付费价，0 为免费" />
        <div class="episode-form-tip">单集保存后，系统按该剧的「整剧价比例」用上架单集标价合计自动重算整剧价；存在有价单集时，重算结果须大于 0。</div>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="episodeForm.status" placeholder="请选择" style="width: 100%">
          <el-option v-for="o in statusOptions" :key="o.value" :label="o.label" :value="o.value" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="episodeFormDialog = false">取消</el-button>
      <el-button type="primary" @click="saveEpisodeSubmit">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { deleteDrama, deleteEpisode, fetchDramaList, fetchEpisodes, saveDrama, saveEpisode } from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'
import { adminPerfLog, isAdminPerfDebugEnabled } from '../utils/perfDebug.js'

const route = useRoute()

/** 与库表一致：0 下架，1 上架 */
const statusOptions = [
  { label: '下架', value: 0 },
  { label: '上架', value: 1 }
]

const statusLabel = (v) => {
  const n = Number(v)
  const o = statusOptions.find((x) => x.value === n)
  return o ? o.label : '—'
}

const formatRatio = (v) => {
  const n = Number(v)
  if (!Number.isFinite(n)) return '—'
  return n.toFixed(2)
}

const dramaWholePriceHint = computed(() => {
  if (!dramaForm.value?.id) return '保存剧集后，按上架单集合计×比例自动计算'
  const p = dramaForm.value.price
  if (p == null || p === '') return '—'
  return String(p)
})

const list = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const loading = ref(false)

const onPageChange = (p) => {
  page.value = p
  load()
}
const onSizeChange = (s) => {
  pageSize.value = s
  page.value = 1
  load()
}

const rowIndex = (index) => (page.value - 1) * pageSize.value + index + 1
const dramaDialog = ref(false)
const dramaForm = ref({})
const episodeDialog = ref(false)
const episodes = ref([])
const episodePage = ref(1)
const episodePageSize = ref(10)
const episodeTotal = ref(0)
const episodeLoading = ref(false)
const currentDramaId = ref(0)

const episodeRowIndex = (index) => (episodePage.value - 1) * episodePageSize.value + index + 1

const loadEpisodesPage = async () => {
  if (!currentDramaId.value) return
  episodeLoading.value = true
  try {
    const data = await fetchEpisodes(currentDramaId.value, {
      page: episodePage.value,
      page_size: episodePageSize.value
    })
    episodes.value = pickList(data)
    if (typeof data?.total === 'number') episodeTotal.value = data.total
    if (typeof data?.page === 'number' && data.page > 0) episodePage.value = data.page
    if (typeof data?.page_size === 'number' && data.page_size > 0) episodePageSize.value = data.page_size
  } catch {
    episodes.value = []
    episodeTotal.value = 0
  } finally {
    episodeLoading.value = false
  }
}

const onEpisodePageChange = (p) => {
  episodePage.value = p
  loadEpisodesPage()
}
const onEpisodeSizeChange = (s) => {
  episodePageSize.value = s
  episodePage.value = 1
  loadEpisodesPage()
}
const episodeFormDialog = ref(false)
const episodeForm = ref({})

const pickList = (payload) => {
  const raw = payload?.list ?? payload?.data ?? payload
  if (Array.isArray(raw)) return raw
  if (raw && typeof raw === 'object') return Object.values(raw)
  return []
}

const load = async () => {
  if (isAdminPerfDebugEnabled()) {
    adminPerfLog('dramaList.load.start', { path: route.path, fullPath: route.fullPath })
  }
  loading.value = true
  try {
    const data = await fetchDramaList({ page: page.value, page_size: pageSize.value })
    list.value = pickList(data)
    if (typeof data?.total === 'number') total.value = data.total
    if (typeof data?.page === 'number' && data.page > 0) page.value = data.page
    if (typeof data?.page_size === 'number' && data.page_size > 0) pageSize.value = data.page_size
    if (isAdminPerfDebugEnabled()) {
      adminPerfLog('dramaList.load.done', { count: list.value.length })
    }
  } catch {
    list.value = []
    total.value = 0
    ElMessage.error('短剧列表加载失败')
    if (isAdminPerfDebugEnabled()) {
      adminPerfLog('dramaList.load.error', { path: route.path })
    }
  } finally {
    loading.value = false
  }
}
const openDrama = (row = null) => {
  if (row) {
    dramaForm.value = {
      ...row,
      status: Number(row.status ?? 1),
      description: String(row.description ?? ''),
      score: clampScore(Number(row.score ?? 0)),
      whole_bundle_ratio: clampRatio(Number(row.whole_bundle_ratio ?? 1))
    }
  } else {
    dramaForm.value = { title: '', description: '', score: 0, status: 1, whole_bundle_ratio: 1 }
  }
  dramaDialog.value = true
}

const clampRatio = (n) => {
  if (!Number.isFinite(n)) return 1
  return Math.min(2, Math.max(0.01, Math.round(n * 100) / 100))
}

const clampScore = (n) => {
  if (!Number.isFinite(n)) return 0
  return Math.min(10, Math.max(0, Math.round(n * 10) / 10))
}

const saveDramaSubmit = async () => {
  dramaForm.value.status = Number(dramaForm.value.status ?? 1)
  dramaForm.value.score = clampScore(Number(dramaForm.value.score ?? 0))
  dramaForm.value.whole_bundle_ratio = clampRatio(Number(dramaForm.value.whole_bundle_ratio ?? 1))
  const payload = { ...dramaForm.value }
  delete payload.price
  await saveDrama(payload, dramaForm.value.id)
  dramaDialog.value = false
  load()
}
const remove = async (id) => {
  await deleteDrama(id)
  load()
}

const openEpisodes = async (row) => {
  currentDramaId.value = row.id
  episodePage.value = 1
  episodePageSize.value = 10
  await loadEpisodesPage()
  episodeDialog.value = true
}
const openEpisodeForm = (row = null) => {
  if (row) {
    episodeForm.value = {
      ...row,
      status: Number(row.status ?? 1),
      video_url: row.video_url ?? '',
      duration: Number(row.duration ?? 0),
      price: row.price != null && row.price !== '' ? String(row.price) : '0'
    }
  } else {
    episodeForm.value = {
      drama_id: currentDramaId.value,
      title: '',
      episode_number: 1,
      status: 1,
      video_url: '',
      duration: 0,
      price: '0'
    }
  }
  episodeFormDialog.value = true
}
const saveEpisodeSubmit = async () => {
  const url = String(episodeForm.value.video_url ?? '').trim()
  if (!url) {
    ElMessage.warning('请填写视频地址')
    return
  }
  episodeForm.value.drama_id = currentDramaId.value
  episodeForm.value.status = Number(episodeForm.value.status ?? 1)
  episodeForm.value.video_url = url
  episodeForm.value.episode_number = Math.max(1, Number(episodeForm.value.episode_number) || 1)
  episodeForm.value.duration = Math.max(0, Number(episodeForm.value.duration) || 0)
  const p = String(episodeForm.value.price ?? '').trim()
  episodeForm.value.price = p === '' || Number.isNaN(Number(p)) ? 0 : Number(p)
  await saveEpisode(episodeForm.value, episodeForm.value.id)
  episodeFormDialog.value = false
  await loadEpisodesPage()
}
const removeEpisode = async (id) => {
  await deleteEpisode(id)
  await loadEpisodesPage()
}

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/dramas/list') return
    load()
  },
  { flush: 'post', immediate: true }
)
watch(
  adminViewReloadSeq,
  () => {
    if (route.path !== '/dramas/list') return
    load()
  },
  { flush: 'post' }
)
</script>

<style scoped>
.drama-list-empty {
  margin-top: 16px;
  padding: 20px;
  text-align: center;
  color: #64748b;
  font-size: 14px;
  background: rgba(148, 163, 184, 0.08);
  border-radius: 10px;
}

.list-pagination {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}

.episode-form-tip {
  margin-top: 6px;
  font-size: 12px;
  color: #64748b;
  line-height: 1.45;
}

.drama-form-tip {
  margin-top: 6px;
  font-size: 12px;
  color: #64748b;
  line-height: 1.45;
}
</style>
