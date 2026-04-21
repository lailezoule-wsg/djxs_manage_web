<template>
  <el-card>
    <el-form :inline="true" style="margin-bottom: 12px" @submit.prevent>
      <el-form-item label="关键词">
        <el-input
          v-model="filters.keyword"
          clearable
          placeholder="标题/摘要"
          style="width: 220px"
          @keyup.enter="search"
        />
      </el-form-item>
      <el-form-item label="类型">
        <el-select v-model="filters.news_type" clearable placeholder="全部" style="width: 140px">
          <el-option label="短剧资讯" :value="1" />
          <el-option label="小说资讯" :value="2" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="filters.status" clearable placeholder="全部" style="width: 120px">
          <el-option label="草稿" :value="0" />
          <el-option label="已发布" :value="1" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="resetFilters">重置</el-button>
      </el-form-item>
    </el-form>

    <div style="margin-bottom: 12px">
      <el-button type="primary" @click="openForm()">新增资讯</el-button>
    </div>

    <el-table :data="list" border>
      <el-table-column type="index" label="序号" width="80" :index="rowIndex" />
      <el-table-column prop="title" label="标题" min-width="220" show-overflow-tooltip />
      <el-table-column label="类型" width="100">
        <template #default="{ row }">
          <el-tag :type="Number(row.news_type) === 1 ? 'success' : 'warning'">
            {{ Number(row.news_type) === 1 ? '短剧' : '小说' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="关联内容" width="130">
        <template #default="{ row }">
          <span v-if="Number(row.related_type) === 1">短剧 #{{ row.related_id || 0 }}</span>
          <span v-else-if="Number(row.related_type) === 2">小说 #{{ row.related_id || 0 }}</span>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="Number(row.status) === 1 ? 'success' : 'info'">
            {{ Number(row.status) === 1 ? '已发布' : '草稿' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="置顶" width="90">
        <template #default="{ row }">
          <el-tag :type="Number(row.is_top) === 1 ? 'danger' : 'info'">
            {{ Number(row.is_top) === 1 ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="publish_time" label="发布时间" width="180" />
      <el-table-column prop="view_count" label="浏览量" width="100" />
      <el-table-column prop="sort" label="排序" width="90" />
      <el-table-column prop="update_time" label="更新时间" width="180" />
      <el-table-column label="操作" width="200" fixed="right">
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

  <el-dialog
    v-model="dialog"
    width="900px"
    :fullscreen="newsEditorFullscreen"
    @closed="onDialogClosed"
  >
    <template #title>
      <div class="news-dialog-title">
        <span>{{ form.id ? '编辑资讯' : '新增资讯' }}</span>
        <el-button size="small" plain @click="toggleNewsEditorFullscreen">
          {{ newsEditorFullscreen ? '退出全屏' : '全屏编辑正文' }}
        </el-button>
      </div>
    </template>
    <el-form :model="form" label-width="92px">
      <el-form-item label="资讯标题">
        <el-input v-model="form.title" maxlength="180" show-word-limit />
      </el-form-item>
      <el-form-item label="资讯类型">
        <el-radio-group v-model="form.news_type">
          <el-radio :value="1">短剧资讯</el-radio>
          <el-radio :value="2">小说资讯</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="关联内容">
        <el-radio-group v-model="form.related_type">
          <el-radio :value="0">不关联</el-radio>
          <el-radio :value="1">短剧</el-radio>
          <el-radio :value="2">小说</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="关联内容ID" v-if="Number(form.related_type) !== 0">
        <el-select
          v-model="form.related_id"
          filterable
          remote
          clearable
          :remote-method="loadRelatedOptions"
          :loading="relatedLoading"
          placeholder="请输入标题搜索并选择"
          style="width: 100%"
        >
          <el-option
            v-for="item in relatedOptions"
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
      <el-form-item label="封面图">
        <el-input v-model="form.cover" placeholder="https://..." />
      </el-form-item>
      <el-form-item label="资讯摘要">
        <el-input v-model="form.summary" type="textarea" :rows="3" maxlength="500" show-word-limit />
      </el-form-item>
      <el-form-item label="资讯正文(Markdown)">
        <div class="news-md-wrap">
          <MdEditor
            v-if="dialog"
            :id="newsMdEditorId"
            v-model="form.content"
            language="zh-CN"
            theme="light"
            previewTheme="default"
            :toolbars="mdToolbars"
            :onUploadImg="handleMdUploadImg"
            :style="{ height: 'min(52vh, 520px)', border: '1px solid var(--el-border-color)', borderRadius: '8px' }"
          />
        </div>
        <div v-if="mdUploadState.uploading" class="news-upload-progress">
          <span class="news-upload-progress__text">{{ mdUploadState.message }}</span>
          <el-progress :percentage="mdUploadState.percent" :stroke-width="8" />
        </div>
        <div v-if="!mdUploadState.uploading && mdUploadState.failedFiles.length > 0" class="news-upload-retry">
          <span class="news-upload-retry__text">有 {{ mdUploadState.failedFiles.length }} 张图片上传失败</span>
          <el-button size="small" type="warning" plain @click="retryFailedMdUpload">重试失败上传</el-button>
        </div>
        <div class="news-form-tip">支持 Markdown 编辑与预览；C 端详情按现有逻辑渲染（换行保留）。</div>
      </el-form-item>
      <el-form-item label="发布时间">
        <el-date-picker
          v-model="form.publish_time"
          type="datetime"
          value-format="YYYY-MM-DD HH:mm:ss"
          placeholder="不填则发布时自动填充"
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="排序值">
        <el-input-number v-model="form.sort" :min="0" :step="10" controls-position="right" />
      </el-form-item>
      <el-form-item label="是否置顶">
        <el-switch v-model="form.is_top" :active-value="1" :inactive-value="0" />
      </el-form-item>
      <el-form-item label="发布状态">
        <el-switch
          v-model="form.status"
          :active-value="1"
          :inactive-value="0"
          active-text="已发布"
          inactive-text="草稿"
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
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { MdEditor } from 'md-editor-v3'
import 'md-editor-v3/lib/style.css'
import request from '../utils/request'
import { deleteNews, fetchDramaList, fetchNews, fetchNovelList, saveNews } from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'

const route = useRoute()

const list = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const dialog = ref(false)
const newsEditorFullscreen = ref(false)
const form = ref({})
const mdUploadState = ref({
  uploading: false,
  fileName: '',
  percent: 0,
  message: '',
  failedFiles: []
})
const mdRetryContext = ref({
  callback: null
})
const relatedOptions = ref([])
const relatedLoading = ref(false)
const filters = ref({
  keyword: '',
  news_type: '',
  status: ''
})

const rowIndex = (index) => (page.value - 1) * pageSize.value + index + 1

const newsMdEditorId = computed(
  () => `news-md-${form.value.id ?? 'new'}-${form.value.news_type ?? 1}`
)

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

const canCompressImage = (file) => {
  const type = String(file?.type || '').toLowerCase()
  return type === 'image/jpeg' || type === 'image/jpg' || type === 'image/png' || type === 'image/webp'
}

const compressImageIfNeeded = async (file) => {
  const maxSize = 2 * 1024 * 1024
  const maxEdge = 1920
  if (!canCompressImage(file) || Number(file?.size || 0) <= maxSize) {
    return file
  }
  return await new Promise((resolve) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = () => {
      try {
        const width = Number(img.naturalWidth || img.width || 0)
        const height = Number(img.naturalHeight || img.height || 0)
        if (width <= 0 || height <= 0) {
          URL.revokeObjectURL(objectUrl)
          resolve(file)
          return
        }
        const scale = Math.min(1, maxEdge / Math.max(width, height))
        const targetW = Math.max(1, Math.round(width * scale))
        const targetH = Math.max(1, Math.round(height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = targetW
        canvas.height = targetH
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          URL.revokeObjectURL(objectUrl)
          resolve(file)
          return
        }
        ctx.drawImage(img, 0, 0, targetW, targetH)
        const outType = file.type === 'image/png' ? 'image/png' : (file.type || 'image/jpeg')
        canvas.toBlob((blob) => {
          URL.revokeObjectURL(objectUrl)
          if (!blob || blob.size >= file.size) {
            resolve(file)
            return
          }
          resolve(new File([blob], file.name, { type: blob.type || outType, lastModified: Date.now() }))
        }, outType, 0.82)
      } catch {
        URL.revokeObjectURL(objectUrl)
        resolve(file)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(file)
    }
    img.src = objectUrl
  })
}

const uploadOneImage = async (file, onProgress) => {
  const formData = new FormData()
  formData.append('file', file)
  const data = await request.post('/upload/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (evt) => {
      const total = Number(evt?.total || 0)
      const loaded = Number(evt?.loaded || 0)
      if (total > 0 && typeof onProgress === 'function') {
        onProgress(Math.min(99, Math.max(1, Math.round((loaded / total) * 100))))
      }
    }
  })
  return String(data?.url || '')
}

const uploadMarkdownImages = async (files, callback) => {
  if (!Array.isArray(files) || files.length === 0) return
  const urls = []
  const failedFiles = []
  mdUploadState.value = {
    uploading: true,
    fileName: '',
    percent: 0,
    message: '准备上传...',
    failedFiles: []
  }
  try {
    for (const file of files) {
      try {
        const fileName = file?.name || '图片'
        mdUploadState.value.fileName = fileName
        mdUploadState.value.percent = 1
        mdUploadState.value.message = `${fileName} 压缩处理中...`
        const targetFile = await compressImageIfNeeded(file)
        mdUploadState.value.message = `${fileName} 上传中（1%）`
        const url = await uploadOneImage(targetFile, (p) => {
          mdUploadState.value.percent = p
          mdUploadState.value.message = `${fileName} 上传中（${p}%）`
        })
        if (url) {
          urls.push(url)
        } else {
          failedFiles.push(file)
        }
      } catch {
        failedFiles.push(file)
      }
    }
    mdUploadState.value.percent = 100
    mdUploadState.value.failedFiles = failedFiles
    mdUploadState.value.message = failedFiles.length > 0 ? '部分图片上传失败' : '上传完成'
  } finally {
    mdUploadState.value.uploading = false
  }

  if (urls.length > 0) {
    callback(urls)
  }
  if (urls.length > 0 && mdUploadState.value.failedFiles.length === 0) {
    ElMessage.success(`图片上传成功（${urls.length}张）`)
  } else if (urls.length > 0 && mdUploadState.value.failedFiles.length > 0) {
    ElMessage.warning(`成功 ${urls.length} 张，失败 ${mdUploadState.value.failedFiles.length} 张`)
  } else {
    ElMessage.error('图片上传失败')
  }
}

const handleMdUploadImg = async (files, callback) => {
  mdRetryContext.value.callback = callback
  await uploadMarkdownImages(files, callback)
}

const retryFailedMdUpload = async () => {
  if (mdUploadState.value.uploading) return
  const retryFiles = mdUploadState.value.failedFiles || []
  const callback = mdRetryContext.value.callback
  if (!callback || retryFiles.length === 0) return
  await uploadMarkdownImages(retryFiles, callback)
}

const getSelectedRelatedOption = () => {
  const id = Number(form.value.related_id || 0)
  if (id < 1) return null
  return relatedOptions.value.find((item) => Number(item.id) === id) || null
}

const buildRelatedOptions = (rows, type) => {
  const typeLabel = Number(type) === 1 ? '短剧' : '小说'
  return (Array.isArray(rows) ? rows : []).map((item) => ({
    id: Number(item.id || 0),
    title: String(item.title || '未命名'),
    cover: String(item.cover || ''),
    status: Number(item.status || 0),
    typeLabel,
    searchText: `${typeLabel} #${item.id || 0} - ${item.title || '未命名'}`
  })).filter((item) => item.id > 0)
}

const ensureCurrentRelatedOption = () => {
  const id = Number(form.value.related_id || 0)
  if (id < 1) return
  if (relatedOptions.value.some((item) => Number(item.id) === id)) return
  const typeLabel = Number(form.value.related_type || 0) === 1 ? '短剧' : '小说'
  relatedOptions.value.unshift({
    id,
    title: `${typeLabel} #${id}`,
    cover: '',
    status: 1,
    typeLabel,
    searchText: `${typeLabel} #${id}`
  })
}

const loadRelatedOptions = async (keyword = '') => {
  const relatedType = Number(form.value.related_type || 0)
  if (relatedType === 0) {
    relatedOptions.value = []
    return
  }
  relatedLoading.value = true
  try {
    const params = {
      page: 1,
      page_size: 30,
      title: String(keyword || '').trim() || undefined
    }
    const data = relatedType === 1
      ? await fetchDramaList(params)
      : await fetchNovelList(params)
    relatedOptions.value = buildRelatedOptions(data?.list || [], relatedType)
    ensureCurrentRelatedOption()
  } catch (error) {
    console.error('获取关联内容选项失败:', error)
    relatedOptions.value = []
    ensureCurrentRelatedOption()
  } finally {
    relatedLoading.value = false
  }
}

const load = async () => {
  const data = await fetchNews({
    page: page.value,
    page_size: pageSize.value,
    keyword: filters.value.keyword?.trim() || undefined,
    news_type: filters.value.news_type === '' ? undefined : Number(filters.value.news_type),
    status: filters.value.status === '' ? undefined : Number(filters.value.status)
  })
  list.value = data.list || []
  total.value = Number(data.total || 0)
  if (Number(data.page) > 0) page.value = Number(data.page)
  if (Number(data.page_size) > 0) pageSize.value = Number(data.page_size)
}

const openForm = (row = null) => {
  newsEditorFullscreen.value = false
  form.value = row
    ? {
        ...row,
        news_type: Number(row.news_type || 1),
        related_type: Number(row.related_type || 0),
        related_id: Number(row.related_id || 0),
        is_top: Number(row.is_top || 0),
        sort: Number(row.sort || 0),
        status: Number(row.status || 0),
        publish_time: row.publish_time || ''
      }
    : {
        title: '',
        cover: '',
        summary: '',
        content: '',
        news_type: 1,
        related_type: 0,
        related_id: 0,
        is_top: 0,
        sort: 0,
        status: 0,
        publish_time: ''
      }
  relatedOptions.value = []
  if (Number(form.value.related_type || 0) !== 0) {
    loadRelatedOptions('')
  }
  dialog.value = true
}

const toggleNewsEditorFullscreen = () => {
  newsEditorFullscreen.value = !newsEditorFullscreen.value
}

const onDialogClosed = () => {
  newsEditorFullscreen.value = false
  mdUploadState.value = {
    uploading: false,
    fileName: '',
    percent: 0,
    message: '',
    failedFiles: []
  }
  mdRetryContext.value.callback = null
}

const submit = async () => {
  if (!String(form.value.title || '').trim()) {
    ElMessage.warning('请填写资讯标题')
    return
  }
  if (!String(form.value.summary || '').trim()) {
    ElMessage.warning('请填写资讯摘要')
    return
  }
  if (!String(form.value.content || '').trim()) {
    ElMessage.warning('请填写资讯正文')
    return
  }
  if (Number(form.value.related_type || 0) !== 0 && Number(form.value.related_id || 0) < 1) {
    ElMessage.warning('请选择关联内容')
    return
  }
  const selectedRelated = getSelectedRelatedOption()
  if (selectedRelated && Number(selectedRelated.status) === 0) {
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

  const payload = {
    title: String(form.value.title || '').trim(),
    cover: String(form.value.cover || '').trim(),
    summary: String(form.value.summary || '').trim(),
    content: String(form.value.content || '').trim(),
    news_type: Number(form.value.news_type || 1),
    related_type: Number(form.value.related_type || 0),
    related_id: Number(form.value.related_type || 0) === 0 ? 0 : Number(form.value.related_id || 0),
    is_top: Number(form.value.is_top || 0),
    sort: Number(form.value.sort || 0),
    status: Number(form.value.status || 0),
    publish_time: form.value.publish_time || ''
  }

  await saveNews(payload, form.value.id)
  dialog.value = false
  ElMessage.success('保存成功')
  load()
}

const remove = async (id) => {
  await ElMessageBox.confirm('删除后不可恢复，确认删除该资讯吗？', '提示', { type: 'warning' })
  await deleteNews(id)
  ElMessage.success('删除成功')
  load()
}

const search = () => {
  page.value = 1
  load()
}

const resetFilters = () => {
  filters.value = {
    keyword: '',
    news_type: '',
    status: ''
  }
  page.value = 1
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

onMounted(() => {
  load()
})

watch(
  () => route.fullPath,
  (to, from) => {
    if (to === '/news' && to !== from) {
      load()
    }
  },
  { flush: 'post' }
)

watch(
  adminViewReloadSeq,
  () => {
    if (route.path !== '/news') return
    load()
  },
  { flush: 'post' }
)

watch(
  () => Number(form.value.related_type || 0),
  (type, prev) => {
    if (type === prev) return
    if (type === 0) {
      form.value.related_id = 0
      relatedOptions.value = []
      return
    }
    form.value.related_id = 0
    loadRelatedOptions('')
  }
)
</script>

<style scoped>
.list-pagination {
  margin-top: 14px;
  justify-content: flex-end;
}

.news-dialog-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
}

.news-md-wrap {
  width: 100%;
}

.news-form-tip {
  margin-top: 6px;
  color: #64748b;
  font-size: 12px;
}

.news-upload-progress {
  margin-top: 8px;
  width: 100%;
}

.news-upload-progress__text {
  display: inline-block;
  margin-bottom: 4px;
  color: #475569;
  font-size: 12px;
}

.news-upload-retry {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.news-upload-retry__text {
  color: #92400e;
  font-size: 12px;
}

.related-option {
  display: flex;
  align-items: center;
  gap: 10px;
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
</style>
