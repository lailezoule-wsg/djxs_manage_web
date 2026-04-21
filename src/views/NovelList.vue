<template>
  <el-card>
    <div style="margin-bottom: 12px">
      <el-button type="primary" @click="openNovel()">新增小说</el-button>
    </div>
    <el-table v-loading="loading" :data="list" border>
      <el-table-column type="index" label="序号" width="70" :index="rowIndex" />
      <el-table-column prop="title" label="标题" />
      <el-table-column prop="score" label="评分" width="90" />
      <el-table-column prop="total_chapters" label="总章节" width="90" />
      <el-table-column prop="word_count" label="总字数" width="110" />
      <el-table-column prop="read_count" label="阅读量" width="100" />
      <el-table-column prop="whole_bundle_ratio" label="整本比例" width="96">
        <template #default="{ row }">{{ formatRatio(row.whole_bundle_ratio) }}</template>
      </el-table-column>
      <el-table-column prop="price" label="整本价(自动)" width="110" />
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">{{ statusLabel(row.status) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="280">
        <template #default="{ row }">
          <el-button size="small" @click="openNovel(row)">编辑</el-button>
          <el-button size="small" @click="openChapters(row)">章节</el-button>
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
      :page-sizes="[10, 20, 50]"
      layout="total, sizes, prev, pager, next, jumper"
      @current-change="onPageChange"
      @size-change="onSizeChange"
    />
  </el-card>

  <el-dialog v-model="novelDialog" title="小说编辑" width="520px">
    <el-form :model="novelForm" label-width="110px">
      <el-form-item label="标题"><el-input v-model="novelForm.title" /></el-form-item>
      <el-form-item label="简介">
        <el-input
          v-model="novelForm.description"
          type="textarea"
          :rows="3"
          maxlength="500"
          show-word-limit
          placeholder="请输入小说简介"
        />
      </el-form-item>
      <el-form-item label="评分">
        <el-input-number v-model="novelForm.score" :min="0" :max="10" :step="0.1" :precision="1" style="width: 100%" />
      </el-form-item>
      <el-form-item label="整本价比例">
        <el-input-number
          v-model="novelForm.whole_bundle_ratio"
          :min="0.01"
          :max="2"
          :step="0.05"
          :precision="2"
          style="width: 100%"
        />
        <div class="novel-form-tip">整本价 = 所有「上架」章节的标价合计 × 本比例；保存小说或章节后自动写回「整本价」。</div>
      </el-form-item>
      <el-form-item label="整本价(自动)">
        <el-input :model-value="novelWholePriceHint" disabled />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="novelForm.status" placeholder="请选择" style="width: 100%">
          <el-option v-for="o in statusOptions" :key="o.value" :label="o.label" :value="o.value" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="novelDialog = false">取消</el-button>
      <el-button type="primary" @click="saveNovelSubmit">保存</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="chapterDialog" title="章节管理" width="900">
    <div style="margin-bottom: 10px">
      <el-button type="primary" @click="openChapterForm()">新增章节</el-button>
    </div>
    <el-table v-loading="chapterLoading" :data="chapters" border>
      <el-table-column type="index" label="序号" width="70" :index="chapterRowIndex" />
      <el-table-column prop="chapter_number" label="章节" width="100" />
      <el-table-column prop="title" label="标题" />
      <el-table-column prop="price" label="标价" width="88" />
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">{{ statusLabel(row.status) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="220">
        <template #default="{ row }">
          <el-button size="small" @click="openChapterForm(row)">编辑</el-button>
          <el-button size="small" type="danger" @click="removeChapter(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination
      v-if="chapterTotal > 0"
      class="list-pagination"
      background
      :current-page="chapterPage"
      :page-size="chapterPageSize"
      :total="chapterTotal"
      :page-sizes="[10, 20, 50]"
      layout="total, sizes, prev, pager, next, jumper"
      @current-change="onChapterPageChange"
      @size-change="onChapterSizeChange"
    />
  </el-dialog>

  <el-dialog
    v-model="chapterFormDialog"
    title="章节编辑"
    width="960px"
    top="4vh"
    destroy-on-close
    class="chapter-edit-dialog"
  >
    <el-form :model="chapterForm" label-width="100px">
      <el-form-item label="标题"><el-input v-model="chapterForm.title" /></el-form-item>
      <el-form-item label="章节号"><el-input v-model="chapterForm.chapter_number" /></el-form-item>
      <el-form-item label="正文(Markdown)" required>
        <div class="chapter-md-wrap">
          <MdEditor
            v-if="chapterFormDialog"
            :id="chapterMdEditorId"
            v-model="chapterForm.content"
            language="zh-CN"
            theme="light"
            previewTheme="default"
            :toolbars="mdToolbars"
            :style="{ height: 'min(52vh, 520px)', border: '1px solid var(--el-border-color)', borderRadius: '8px' }"
          />
        </div>
        <div class="chapter-form-tip">支持 Markdown；用户端将按现有逻辑渲染正文（含换行）。</div>
      </el-form-item>
      <el-form-item label="价格(元)">
        <el-input v-model="chapterForm.price" placeholder="按章付费价，0 为免费" />
        <div class="chapter-form-tip">章节保存后，按小说的「整本价比例」用上架章节标价合计自动重算整本价。</div>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="chapterForm.status" placeholder="请选择" style="width: 100%">
          <el-option v-for="o in statusOptions" :key="o.value" :label="o.label" :value="o.value" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="chapterFormDialog = false">取消</el-button>
      <el-button type="primary" @click="saveChapterSubmit">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { MdEditor } from 'md-editor-v3'
import 'md-editor-v3/lib/style.css'
import { deleteChapter, deleteNovel, fetchChapters, fetchNovelList, saveChapter, saveNovel } from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'
import { adminPerfLog, isAdminPerfDebugEnabled } from '../utils/perfDebug.js'

const route = useRoute()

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

const clampRatio = (n) => {
  if (!Number.isFinite(n)) return 1
  return Math.min(2, Math.max(0.01, Math.round(n * 100) / 100))
}

const clampScore = (n) => {
  if (!Number.isFinite(n)) return 0
  return Math.min(10, Math.max(0, Math.round(n * 10) / 10))
}

const novelWholePriceHint = computed(() => {
  if (!novelForm.value?.id) return '保存章节后，按上架章节合计×比例自动计算'
  const p = novelForm.value.price
  if (p == null || p === '') return '—'
  return String(p)
})

const list = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const loading = ref(false)
const novelDialog = ref(false)

const rowIndex = (index) => (page.value - 1) * pageSize.value + index + 1

const onPageChange = (p) => {
  page.value = p
  load()
}
const onSizeChange = (s) => {
  pageSize.value = s
  page.value = 1
  load()
}
const novelForm = ref({})
const chapterDialog = ref(false)
const chapters = ref([])
const chapterPage = ref(1)
const chapterPageSize = ref(10)
const chapterTotal = ref(0)
const chapterLoading = ref(false)
const currentNovelId = ref(0)

const chapterRowIndex = (index) => (chapterPage.value - 1) * chapterPageSize.value + index + 1

const loadChaptersPage = async () => {
  if (!currentNovelId.value) return
  chapterLoading.value = true
  try {
    const data = await fetchChapters(currentNovelId.value, {
      page: chapterPage.value,
      page_size: chapterPageSize.value
    })
    chapters.value = pickList(data)
    if (typeof data?.total === 'number') chapterTotal.value = data.total
    if (typeof data?.page === 'number' && data.page > 0) chapterPage.value = data.page
    if (typeof data?.page_size === 'number' && data.page_size > 0) chapterPageSize.value = data.page_size
  } catch {
    chapters.value = []
    chapterTotal.value = 0
  } finally {
    chapterLoading.value = false
  }
}

const onChapterPageChange = (p) => {
  chapterPage.value = p
  loadChaptersPage()
}
const onChapterSizeChange = (s) => {
  chapterPageSize.value = s
  chapterPage.value = 1
  loadChaptersPage()
}
const chapterFormDialog = ref(false)
const chapterForm = ref({})

/** md-editor-v3 实例 id，避免多弹窗/切换章节时冲突 */
const chapterMdEditorId = computed(
  () => `novel-ch-md-${currentNovelId.value}-${chapterForm.value.id ?? 'new'}-${chapterForm.value.chapter_number ?? 0}`
)

/** 精简工具栏，保留常用编辑能力 */
const mdToolbars = [
  'bold',
  'underline',
  'italic',
  '-',
  'title',
  'strikeThrough',
  'sub',
  'sup',
  'quote',
  'unorderedList',
  'orderedList',
  'task',
  '-',
  'codeRow',
  'code',
  'link',
  'image',
  'table',
  '-',
  'revoke',
  'next',
  '=',
  'preview',
  'fullscreen'
]

const pickList = (payload) => {
  const raw = payload?.list ?? payload?.data ?? payload
  if (Array.isArray(raw)) return raw
  if (raw && typeof raw === 'object') return Object.values(raw)
  return []
}

const load = async () => {
  if (isAdminPerfDebugEnabled()) {
    adminPerfLog('novelList.load.start', { path: route.path, fullPath: route.fullPath })
  }
  loading.value = true
  try {
    const data = await fetchNovelList({ page: page.value, page_size: pageSize.value })
    list.value = pickList(data)
    if (typeof data?.total === 'number') total.value = data.total
    if (typeof data?.page === 'number' && data.page > 0) page.value = data.page
    if (typeof data?.page_size === 'number' && data.page_size > 0) pageSize.value = data.page_size
    if (isAdminPerfDebugEnabled()) {
      adminPerfLog('novelList.load.done', { count: list.value.length })
    }
  } catch {
    list.value = []
    total.value = 0
    ElMessage.error('小说列表加载失败')
    if (isAdminPerfDebugEnabled()) {
      adminPerfLog('novelList.load.error', { path: route.path })
    }
  } finally {
    loading.value = false
  }
}
const openNovel = (row = null) => {
  if (row) {
    novelForm.value = {
      ...row,
      status: Number(row.status ?? 1),
      description: String(row.description ?? ''),
      score: clampScore(Number(row.score ?? 0)),
      whole_bundle_ratio: clampRatio(Number(row.whole_bundle_ratio ?? 1))
    }
  } else {
    novelForm.value = { title: '', description: '', score: 0, status: 1, whole_bundle_ratio: 1 }
  }
  novelDialog.value = true
}
const saveNovelSubmit = async () => {
  novelForm.value.status = Number(novelForm.value.status ?? 1)
  novelForm.value.score = clampScore(Number(novelForm.value.score ?? 0))
  novelForm.value.whole_bundle_ratio = clampRatio(Number(novelForm.value.whole_bundle_ratio ?? 1))
  const payload = { ...novelForm.value }
  delete payload.price
  await saveNovel(payload, novelForm.value.id)
  novelDialog.value = false
  load()
}
const remove = async (id) => {
  await deleteNovel(id)
  load()
}
const openChapters = async (row) => {
  currentNovelId.value = row.id
  chapterPage.value = 1
  chapterPageSize.value = 10
  await loadChaptersPage()
  chapterDialog.value = true
}
const openChapterForm = (row = null) => {
  if (row) {
    chapterForm.value = {
      ...row,
      status: Number(row.status ?? 1),
      price: row.price != null && row.price !== '' ? String(row.price) : '0',
      content: row.content != null ? String(row.content) : ''
    }
  } else {
    chapterForm.value = {
      novel_id: currentNovelId.value,
      status: 1,
      title: '',
      chapter_number: 1,
      price: '0',
      content: ''
    }
  }
  chapterFormDialog.value = true
}
const saveChapterSubmit = async () => {
  chapterForm.value.novel_id = currentNovelId.value
  chapterForm.value.status = Number(chapterForm.value.status ?? 1)
  const p = String(chapterForm.value.price ?? '').trim()
  chapterForm.value.price = p === '' || Number.isNaN(Number(p)) ? 0 : Number(p)
  chapterForm.value.chapter_number = Math.max(1, Number(chapterForm.value.chapter_number) || 1)
  chapterForm.value.content = String(chapterForm.value.content ?? '')
  const title = String(chapterForm.value.title ?? '').trim()
  if (!title) {
    ElMessage.warning('请填写章节标题')
    return
  }
  if (!chapterForm.value.content.trim()) {
    ElMessage.warning('请填写章节正文（Markdown）')
    return
  }
  await saveChapter(chapterForm.value, chapterForm.value.id)
  chapterFormDialog.value = false
  await loadChaptersPage()
}
const removeChapter = async (id) => {
  await deleteChapter(id)
  await loadChaptersPage()
}

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/novels/list') return
    load()
  },
  { flush: 'post', immediate: true }
)
watch(
  adminViewReloadSeq,
  () => {
    if (route.path !== '/novels/list') return
    load()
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

.novel-form-tip,
.chapter-form-tip {
  margin-top: 6px;
  font-size: 12px;
  color: #64748b;
  line-height: 1.45;
}

.chapter-md-wrap {
  width: 100%;
}

.chapter-edit-dialog :deep(.el-dialog__body) {
  padding-top: 8px;
}
</style>
