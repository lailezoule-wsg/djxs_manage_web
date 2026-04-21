<template>
  <el-card>
    <el-form :inline="true" style="margin-bottom: 12px" @submit.prevent>
      <el-form-item label="关键字">
        <el-input
          v-model="filters.keyword"
          clearable
          placeholder="名称/标识"
          style="width: 200px"
          @keyup.enter="search"
        />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="filters.status" clearable placeholder="全部" style="width: 120px">
          <el-option label="启用" :value="1" />
          <el-option label="停用" :value="0" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="resetFilters">重置</el-button>
      </el-form-item>
    </el-form>
    <div style="margin-bottom: 12px">
      <el-button type="primary" @click="openForm()">新增广告位</el-button>
    </div>
    <el-table :data="list" border>
      <el-table-column type="index" label="序号" width="80" :index="rowIndex" />
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="position" label="标识" min-width="160" />
      <el-table-column prop="width" label="宽(px)" width="100" />
      <el-table-column prop="height" label="高(px)" width="100" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="Number(row.status) === 1 ? 'success' : 'info'">
            {{ Number(row.status) === 1 ? '启用' : '停用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200">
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

  <el-dialog v-model="dialog" title="广告位">
    <el-form :model="form">
      <el-form-item label="名称"><el-input v-model="form.name" /></el-form-item>
      <el-form-item label="标识">
        <el-input v-model="form.position" placeholder="例如：home、drama_detail" />
      </el-form-item>
      <el-form-item label="宽度(px)">
        <el-input-number v-model="form.width" :min="1" :step="10" controls-position="right" style="width: 100%" />
      </el-form-item>
      <el-form-item label="高度(px)">
        <el-input-number v-model="form.height" :min="1" :step="10" controls-position="right" style="width: 100%" />
      </el-form-item>
      <el-form-item label="状态">
        <el-switch
          v-model="form.status"
          :active-value="1"
          :inactive-value="0"
          active-text="启用"
          inactive-text="停用"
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
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { deleteAdPosition, fetchAdPositions, saveAdPosition } from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'

const route = useRoute()

const list = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const dialog = ref(false)
const form = ref({})
const filters = ref({
  keyword: '',
  status: ''
})

const load = async () => {
  const data = await fetchAdPositions({
    page: page.value,
    page_size: pageSize.value,
    keyword: filters.value.keyword?.trim() || undefined,
    status: filters.value.status === '' ? undefined : Number(filters.value.status)
  })
  list.value = data.list || []
  total.value = Number(data.total || 0)
  if (Number(data.page) > 0) page.value = Number(data.page)
  if (Number(data.page_size) > 0) pageSize.value = Number(data.page_size)
}

const rowIndex = (index) => (page.value - 1) * pageSize.value + index + 1
const openForm = (row = null) => {
  form.value = row
    ? { ...row, width: Number(row.width || 0), height: Number(row.height || 0), status: Number(row.status ?? 1) }
    : { name: '', position: '', width: 1200, height: 120, status: 1 }
  dialog.value = true
}
const submit = async () => {
  if (!String(form.value.name || '').trim()) {
    ElMessage.warning('请填写广告位名称')
    return
  }
  if (!String(form.value.position || '').trim()) {
    ElMessage.warning('请填写广告位标识')
    return
  }
  if (!Number(form.value.width) || !Number(form.value.height)) {
    ElMessage.warning('请填写有效的宽高')
    return
  }

  const payload = {
    name: String(form.value.name).trim(),
    position: String(form.value.position).trim(),
    width: Number(form.value.width),
    height: Number(form.value.height),
    status: Number(form.value.status ?? 1)
  }
  await saveAdPosition(payload, form.value.id)
  dialog.value = false
  ElMessage.success('保存成功')
  load()
}
const remove = async (id) => {
  await ElMessageBox.confirm('删除后该广告位下广告将失去关联展示，确认删除？', '提示', { type: 'warning' })
  await deleteAdPosition(id)
  ElMessage.success('删除成功')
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

const search = () => {
  page.value = 1
  load()
}

const resetFilters = () => {
  filters.value = { keyword: '', status: '' }
  page.value = 1
  load()
}

onMounted(load)
watch(
  () => route.fullPath,
  () => {
    page.value = 1
    load()
  },
  { flush: 'post' }
)
watch(
  adminViewReloadSeq,
  () => {
    if (route.path !== '/ad-positions') return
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
</style>
