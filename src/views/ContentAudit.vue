<template>
  <el-card v-loading="loading">
    <template v-if="showCardHeader" #header>
      <div style="display: flex; justify-content: space-between; align-items: center">
        <span>{{ pageTitle }}</span>
        <el-tag v-if="showHintTag" type="info" size="small">权限已按短剧/小说拆分</el-tag>
      </div>
    </template>

    <el-tabs v-model="activeType" :class="{ 'audit-tabs--plain': singleScope }">
      <el-tab-pane v-if="showDrama" :label="dramaTabLabel" name="drama">
        <el-alert
          v-if="!sections.drama.enabled"
          type="warning"
          :closable="false"
          show-icon
          title="当前账号无短剧分类/标签/审核权限"
        />
        <template v-else>
          <el-row v-if="showMeta" :gutter="12">
            <el-col v-if="sections.drama.canCategory" :span="12">
              <el-card>
                <template #header>
                  <div style="display:flex;justify-content:space-between">
                    <span>短剧分类</span>
                    <el-button type="primary" @click="openCategory('drama')">新增</el-button>
                  </div>
                </template>
                <el-table :data="sections.drama.categories" border>
                  <el-table-column prop="id" label="ID" width="80" />
                  <el-table-column prop="name" label="名称" />
                  <el-table-column label="操作" width="200">
                    <template #default="{ row }">
                      <el-button size="small" @click="openCategory('drama', row)">编辑</el-button>
                      <el-button size="small" type="danger" @click="removeCategory('drama', row.id)">删除</el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </el-card>
            </el-col>
            <el-col v-if="sections.drama.canTag" :span="12">
              <el-card>
                <template #header>
                  <div style="display:flex;justify-content:space-between">
                    <span>短剧标签</span>
                    <el-button type="primary" @click="openTag('drama')">新增</el-button>
                  </div>
                </template>
                <el-table :data="sections.drama.tags" border>
                  <el-table-column prop="id" label="ID" width="80" />
                  <el-table-column prop="name" label="名称" />
                  <el-table-column label="操作" width="200">
                    <template #default="{ row }">
                      <el-button size="small" @click="openTag('drama', row)">编辑</el-button>
                      <el-button size="small" type="danger" @click="removeTag('drama', row.id)">删除</el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </el-card>
            </el-col>
          </el-row>

          <el-card v-if="showAudit && sections.drama.canAudit" style="margin-top: 12px">
            <template v-if="showAuditBlockHeader" #header>短剧审核</template>
            <el-form inline>
              <el-form-item label="短剧ID"><el-input v-model="sections.drama.auditForm.content_id" /></el-form-item>
              <el-form-item label="状态">
                <el-select v-model="sections.drama.auditForm.status" style="width: 120px">
                  <el-option label="通过" :value="1" />
                  <el-option label="驳回" :value="0" />
                </el-select>
              </el-form-item>
              <el-form-item label="备注"><el-input v-model="sections.drama.auditForm.remark" /></el-form-item>
              <el-form-item><el-button type="primary" @click="submitAudit('drama')">提交审核</el-button></el-form-item>
            </el-form>
          </el-card>
        </template>
      </el-tab-pane>

      <el-tab-pane v-if="showNovel" :label="novelTabLabel" name="novel">
        <el-alert
          v-if="!sections.novel.enabled"
          type="warning"
          :closable="false"
          show-icon
          title="当前账号无小说分类/标签/审核权限"
        />
        <template v-else>
          <el-row v-if="showMeta" :gutter="12">
            <el-col v-if="sections.novel.canCategory" :span="12">
              <el-card>
                <template #header>
                  <div style="display:flex;justify-content:space-between">
                    <span>小说分类</span>
                    <el-button type="primary" @click="openCategory('novel')">新增</el-button>
                  </div>
                </template>
                <el-table :data="sections.novel.categories" border>
                  <el-table-column prop="id" label="ID" width="80" />
                  <el-table-column prop="name" label="名称" />
                  <el-table-column label="操作" width="200">
                    <template #default="{ row }">
                      <el-button size="small" @click="openCategory('novel', row)">编辑</el-button>
                      <el-button size="small" type="danger" @click="removeCategory('novel', row.id)">删除</el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </el-card>
            </el-col>
            <el-col v-if="sections.novel.canTag" :span="12">
              <el-card>
                <template #header>
                  <div style="display:flex;justify-content:space-between">
                    <span>小说标签</span>
                    <el-button type="primary" @click="openTag('novel')">新增</el-button>
                  </div>
                </template>
                <el-table :data="sections.novel.tags" border>
                  <el-table-column prop="id" label="ID" width="80" />
                  <el-table-column prop="name" label="名称" />
                  <el-table-column label="操作" width="200">
                    <template #default="{ row }">
                      <el-button size="small" @click="openTag('novel', row)">编辑</el-button>
                      <el-button size="small" type="danger" @click="removeTag('novel', row.id)">删除</el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </el-card>
            </el-col>
          </el-row>

          <el-card v-if="showAudit && sections.novel.canAudit" style="margin-top: 12px">
            <template v-if="showAuditBlockHeader" #header>小说审核</template>
            <el-form inline>
              <el-form-item label="小说ID"><el-input v-model="sections.novel.auditForm.content_id" /></el-form-item>
              <el-form-item label="状态">
                <el-select v-model="sections.novel.auditForm.status" style="width: 120px">
                  <el-option label="通过" :value="1" />
                  <el-option label="驳回" :value="0" />
                </el-select>
              </el-form-item>
              <el-form-item label="备注"><el-input v-model="sections.novel.auditForm.remark" /></el-form-item>
              <el-form-item><el-button type="primary" @click="submitAudit('novel')">提交审核</el-button></el-form-item>
            </el-form>
          </el-card>
        </template>
      </el-tab-pane>
    </el-tabs>
  </el-card>

  <el-dialog v-model="categoryDialog" :title="`${dialogType === 'drama' ? '短剧' : '小说'}分类编辑`">
    <el-form :model="categoryForm">
      <el-form-item label="名称"><el-input v-model="categoryForm.name" /></el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="categoryDialog = false">取消</el-button>
      <el-button type="primary" @click="submitCategory">保存</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="tagDialog" :title="`${dialogType === 'drama' ? '短剧' : '小说'}标签编辑`">
    <el-form :model="tagForm">
      <el-form-item label="名称"><el-input v-model="tagForm.name" /></el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="tagDialog = false">取消</el-button>
      <el-button type="primary" @click="submitTag">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import {
  auditDramaContent,
  auditNovelContent,
  deleteDramaCategory,
  deleteDramaTag,
  deleteNovelCategory,
  deleteNovelTag,
  fetchAuthPermissions,
  fetchDramaCategories,
  fetchDramaTags,
  fetchNovelCategories,
  fetchNovelTags,
  saveDramaCategory,
  saveDramaTag,
  saveNovelCategory,
  saveNovelTag
} from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'
import { adminPerfLog, isAdminPerfDebugEnabled } from '../utils/perfDebug.js'
import { useRoute } from 'vue-router'

const props = defineProps({
  scope: {
    type: String,
    default: 'both' // both | drama | novel
  },
  mode: {
    type: String,
    default: 'all' // all | meta | audit
  }
})

const route = useRoute()
const activeType = ref('drama')
const categoryDialog = ref(false)
const tagDialog = ref(false)
const dialogType = ref('drama')
const categoryForm = ref({})
const tagForm = ref({})

const sections = reactive({
  drama: {
    enabled: true,
    canCategory: true,
    canTag: true,
    canAudit: true,
    categories: [],
    tags: [],
    auditForm: { content_id: '', status: 1, remark: '' }
  },
  novel: {
    enabled: true,
    canCategory: true,
    canTag: true,
    canAudit: true,
    categories: [],
    tags: [],
    auditForm: { content_id: '', status: 1, remark: '' }
  }
})
const loading = ref(false)

const showDrama = computed(() => props.scope !== 'novel')
const showNovel = computed(() => props.scope !== 'drama')
const showMeta = computed(() => props.mode !== 'audit')
const showAudit = computed(() => props.mode !== 'meta')
const singleScope = computed(() => props.scope === 'drama' || props.scope === 'novel')
const showCardHeader = computed(() => !singleScope.value || props.mode === 'all')
const showHintTag = computed(() => !singleScope.value && props.mode === 'all')
const showAuditBlockHeader = computed(() => !singleScope.value || props.mode !== 'audit')
const dramaTabLabel = computed(() => (singleScope.value ? '' : '短剧内容'))
const novelTabLabel = computed(() => (singleScope.value ? '' : '小说内容'))
const pageTitle = computed(() => {
  if (props.scope === 'drama' && props.mode === 'meta') return '短剧分类与标签'
  if (props.scope === 'drama' && props.mode === 'audit') return '短剧审核'
  if (props.scope === 'novel' && props.mode === 'meta') return '小说分类与标签'
  if (props.scope === 'novel' && props.mode === 'audit') return '小说审核'
  return '分类标签与审核'
})

const apis = {
  drama: {
    fetchCategories: fetchDramaCategories,
    saveCategory: saveDramaCategory,
    deleteCategory: deleteDramaCategory,
    fetchTags: fetchDramaTags,
    saveTag: saveDramaTag,
    deleteTag: deleteDramaTag,
    audit: auditDramaContent
  },
  novel: {
    fetchCategories: fetchNovelCategories,
    saveCategory: saveNovelCategory,
    deleteCategory: deleteNovelCategory,
    fetchTags: fetchNovelTags,
    saveTag: saveNovelTag,
    deleteTag: deleteNovelTag,
    audit: auditNovelContent
  }
}

const loadType = async (type) => {
  if (!sections[type].enabled) {
    sections[type].categories = []
    sections[type].tags = []
    return
  }
  if (sections[type].canCategory) {
    const c = await apis[type].fetchCategories({ page: 1, page_size: 20 })
    sections[type].categories = c.list || []
  } else {
    sections[type].categories = []
  }
  if (sections[type].canTag) {
    const t = await apis[type].fetchTags({ page: 1, page_size: 20 })
    sections[type].tags = t.list || []
  } else {
    sections[type].tags = []
  }
}

const openCategory = (type, row = null) => {
  if (!sections[type].canCategory) return
  dialogType.value = type
  categoryForm.value = row ? { ...row } : { name: '' }
  categoryDialog.value = true
}

const openTag = (type, row = null) => {
  if (!sections[type].canTag) return
  dialogType.value = type
  tagForm.value = row ? { ...row } : { name: '' }
  tagDialog.value = true
}

const submitCategory = async () => {
  const type = dialogType.value
  if (!sections[type].canCategory) return
  await apis[type].saveCategory(categoryForm.value, categoryForm.value.id)
  categoryDialog.value = false
  await loadType(type)
}

const submitTag = async () => {
  const type = dialogType.value
  if (!sections[type].canTag) return
  await apis[type].saveTag(tagForm.value, tagForm.value.id)
  tagDialog.value = false
  await loadType(type)
}

const removeCategory = async (type, id) => {
  if (!sections[type].canCategory) return
  await apis[type].deleteCategory(id)
  await loadType(type)
}

const removeTag = async (type, id) => {
  if (!sections[type].canTag) return
  await apis[type].deleteTag(id)
  await loadType(type)
}

const submitAudit = async (type) => {
  if (!sections[type].canAudit) return
  const payload = { ...sections[type].auditForm }
  if (!payload.content_id) {
    ElMessage.warning('请填写内容ID')
    return
  }
  await apis[type].audit(payload)
  ElMessage.success('审核已提交')
}

const resolvePermissionScope = async () => {
  const data = await fetchAuthPermissions()
  const codes = new Set(Array.isArray(data.permissions) ? data.permissions : [])
  const all = codes.has('*')
  sections.drama.canCategory = all || codes.has('content:drama:category:manage')
  sections.drama.canTag = all || codes.has('content:drama:tag:manage')
  sections.drama.canAudit = all || codes.has('content:drama:audit')
  sections.novel.canCategory = all || codes.has('content:novel:category:manage')
  sections.novel.canTag = all || codes.has('content:novel:tag:manage')
  sections.novel.canAudit = all || codes.has('content:novel:audit')

  sections.drama.enabled = sections.drama.canCategory || sections.drama.canTag || sections.drama.canAudit
  sections.novel.enabled = sections.novel.canCategory || sections.novel.canTag || sections.novel.canAudit

  if (!sections.drama.enabled && sections.novel.enabled) {
    activeType.value = 'novel'
  }
}

const initView = async () => {
  loading.value = true
  const t0 = performance.now()
  if (isAdminPerfDebugEnabled()) {
    adminPerfLog('contentAudit.init.start', { scope: props.scope, mode: props.mode })
  }
  if (!showDrama.value && showNovel.value) {
    activeType.value = 'novel'
  } else {
    activeType.value = 'drama'
  }

  try {
    await resolvePermissionScope()
  } catch {
    // 权限拉取失败时按默认都可见，交由接口层进一步校验
  }
  if (isAdminPerfDebugEnabled()) {
    adminPerfLog('contentAudit.init.permissions', {
      scope: props.scope,
      mode: props.mode,
      ms: Math.round(performance.now() - t0)
    })
  }
  await Promise.all([
    showDrama.value && sections.drama.enabled ? loadType('drama') : Promise.resolve(),
    showNovel.value && sections.novel.enabled ? loadType('novel') : Promise.resolve()
  ])
  loading.value = false
  if (isAdminPerfDebugEnabled()) {
    adminPerfLog('contentAudit.init.done', {
      scope: props.scope,
      mode: props.mode,
      ms: Math.round(performance.now() - t0)
    })
  }
}

watch(
  () => [props.scope, props.mode],
  async () => {
    await initView()
  },
  { immediate: true }
)

watch(
  adminViewReloadSeq,
  async () => {
    const p = route.path
    if (p !== '/dramas/meta' && p !== '/dramas/audit' && p !== '/novels/meta' && p !== '/novels/audit') return
    await initView()
  },
  { flush: 'post' }
)
</script>

<style scoped>
.audit-tabs--plain :deep(.el-tabs__header) {
  display: none;
}
</style>
