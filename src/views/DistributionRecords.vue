<template>
  <el-card>
    <template #header><span>分销记录</span></template>
    <el-table v-loading="loading" :data="records" border>
      <el-table-column type="index" label="序号" width="70" :index="rowIndex" />
      <el-table-column prop="mobile" label="手机号" />
      <el-table-column prop="promotion_code" label="推广码" />
      <el-table-column prop="parent_mobile" label="上级手机号" />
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
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { fetchDistributionRecords } from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'

const route = useRoute()

const records = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const loading = ref(false)

const rowIndex = (index) => (page.value - 1) * pageSize.value + index + 1

const load = async () => {
  loading.value = true
  try {
    const data = await fetchDistributionRecords({ page: page.value, page_size: pageSize.value })
    records.value = data?.list || []
    if (typeof data?.total === 'number') total.value = data.total
    if (typeof data?.page === 'number' && data.page > 0) page.value = data.page
    if (typeof data?.page_size === 'number' && data.page_size > 0) pageSize.value = data.page_size
  } catch {
    records.value = []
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

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/distribution/records') return
    page.value = 1
    load()
  },
  { flush: 'post', immediate: true }
)
watch(
  adminViewReloadSeq,
  () => {
    if (route.path !== '/distribution/records') return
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
