<template>
  <el-card>
    <template #header>
      <div style="display:flex;justify-content:space-between">
        <span>会员等级</span>
        <el-button type="primary" @click="openLevel()">新增</el-button>
      </div>
    </template>
    <el-table :data="levels" border>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="price" label="价格" />
      <el-table-column prop="duration" label="时长(天)" width="110" />
      <el-table-column
        prop="description"
        label="套餐描述"
        min-width="220"
        show-overflow-tooltip
      />
      <el-table-column label="操作" width="200">
        <template #default="{ row }">
          <el-button size="small" @click="openLevel(row)">编辑</el-button>
          <el-button size="small" type="danger" @click="removeLevel(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>

  <el-dialog v-model="dialog" title="会员等级编辑" width="560px">
    <el-form :model="form" label-width="100px">
      <el-form-item label="名称"><el-input v-model="form.name" placeholder="等级名称" /></el-form-item>
      <el-form-item label="价格"><el-input v-model="form.price" placeholder="售价（元）" /></el-form-item>
      <el-form-item label="时长(天)"><el-input v-model.number="form.duration" type="number" min="1" /></el-form-item>
      <el-form-item label="套餐描述">
        <el-input
          v-model="form.description"
          type="textarea"
          :rows="4"
          maxlength="2000"
          show-word-limit
          placeholder="用户端「开通会员」套餐卡片中展示的说明，可与各等级权益对应"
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
import { deleteMemberLevel, fetchMemberLevels, saveMemberLevel } from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'

const route = useRoute()

const levels = ref([])
const dialog = ref(false)
const form = ref({})

const load = async () => {
  const levelData = await fetchMemberLevels({ page: 1, page_size: 20 })
  levels.value = levelData.list || []
}
const openLevel = (row = null) => {
  form.value = row
    ? { ...row, description: row.description ?? '' }
    : { name: '', price: 0, duration: 30, description: '' }
  dialog.value = true
}
const submit = async () => {
  await saveMemberLevel(form.value, form.value.id)
  dialog.value = false
  load()
}
const removeLevel = async (id) => {
  await deleteMemberLevel(id)
  load()
}

onMounted(load)
watch(
  () => route.fullPath,
  () => {
    load()
  },
  { flush: 'post' }
)
watch(
  adminViewReloadSeq,
  () => {
    if (route.path !== '/members') return
    load()
  },
  { flush: 'post' }
)
</script>
