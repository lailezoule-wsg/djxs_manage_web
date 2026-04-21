<template>
  <el-card>
    <template #header><span>提现审核</span></template>
    <el-form :inline="true" style="margin-bottom: 12px">
      <el-form-item label="状态">
        <el-select v-model="filters.status" clearable placeholder="全部" style="width: 140px">
          <el-option label="待审核" :value="0" />
          <el-option label="已通过" :value="1" />
          <el-option label="已拒绝" :value="2" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="resetFilters">重置</el-button>
      </el-form-item>
    </el-form>
    <el-table v-loading="loading" :data="withdraws" border>
      <el-table-column type="index" label="序号" width="70" :index="rowIndex" />
      <el-table-column prop="mobile" label="手机号" />
      <el-table-column prop="amount" label="提现金额" />
      <el-table-column prop="create_time" label="申请时间" width="170" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="statusTagType(row.status)" size="small">{{ row.status_text || statusText(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="audit_remark" label="审核备注" min-width="180" show-overflow-tooltip>
        <template #default="{ row }">{{ row.audit_remark || '-' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="200">
        <template #default="{ row }">
          <template v-if="Number(row.status) === 0">
            <el-button size="small" type="success" @click="openAuditDialog(row, 1)">通过</el-button>
            <el-button size="small" type="danger" @click="openAuditDialog(row, 2)">拒绝</el-button>
          </template>
          <span v-else style="color:#999">已审核</span>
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

    <el-dialog v-model="auditDialog.visible" title="提现审核" width="520px" destroy-on-close>
      <el-form label-width="90px">
        <el-form-item label="审核结果">
          <el-tag :type="auditDialog.status === 1 ? 'success' : 'danger'">
            {{ auditDialog.status === 1 ? '通过' : '拒绝' }}
          </el-tag>
        </el-form-item>
        <el-form-item label="审核备注">
          <el-input
            v-model="auditDialog.remark"
            type="textarea"
            :rows="4"
            maxlength="255"
            show-word-limit
            placeholder="请输入审核备注"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="auditDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="auditDialog.submitting" @click="submitAudit">确认</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { auditDistributionWithdraw, fetchDistributionWithdraws } from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'

const route = useRoute()

const withdraws = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const loading = ref(false)
const filters = ref({ status: '' })
const auditDialog = ref({
  visible: false,
  id: 0,
  status: 1,
  remark: '',
  submitting: false
})

const rowIndex = (index) => (page.value - 1) * pageSize.value + index + 1

const statusText = (status) => {
  const map = { 0: '待审核', 1: '已通过', 2: '已拒绝' }
  return map[Number(status)] || '未知'
}

const statusTagType = (status) => {
  const s = Number(status)
  if (s === 0) return 'warning'
  if (s === 1) return 'success'
  if (s === 2) return 'danger'
  return 'info'
}

const queryParams = () => {
  const params = { page: page.value, page_size: pageSize.value }
  if (filters.value.status !== '' && filters.value.status !== null && filters.value.status !== undefined) {
    params.status = filters.value.status
  }
  return params
}

const load = async () => {
  loading.value = true
  try {
    const data = await fetchDistributionWithdraws(queryParams())
    withdraws.value = data?.list || []
    if (typeof data?.total === 'number') total.value = data.total
    if (typeof data?.page === 'number' && data.page > 0) page.value = data.page
    if (typeof data?.page_size === 'number' && data.page_size > 0) pageSize.value = data.page_size
  } catch {
    withdraws.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const onPageChange = (p) => {
  page.value = p
  load()
}
const onSizeChange = (s) => {
  pageSize.value = s
  page.value = 1
  load()
}

const search = () => {
  page.value = 1
  load()
}

const resetFilters = () => {
  filters.value = { status: '' }
  page.value = 1
  load()
}

const openAuditDialog = (row, status) => {
  auditDialog.value = {
    visible: true,
    id: Number(row?.id || 0),
    status: Number(status),
    remark: '',
    submitting: false
  }
}

const submitAudit = async () => {
  const id = Number(auditDialog.value.id || 0)
  const status = Number(auditDialog.value.status || 1)
  const remark = String(auditDialog.value.remark || '').trim()
  if (!id) return
  if (status === 2 && !remark) {
    ElMessage.warning('拒绝时请填写审核备注')
    return
  }

  auditDialog.value.submitting = true
  try {
    await auditDistributionWithdraw(id, { status, remark })
    ElMessage.success('审核成功')
    auditDialog.value.visible = false
    load()
  } finally {
    auditDialog.value.submitting = false
  }
}

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/distribution/withdraw') return
    page.value = 1
    load()
  },
  { flush: 'post', immediate: true }
)
watch(
  adminViewReloadSeq,
  () => {
    if (route.path !== '/distribution/withdraw') return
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
