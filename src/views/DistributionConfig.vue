<template>
  <el-card>
    <template #header><span>分销配置</span></template>
    <el-form label-width="120px" style="max-width: 520px">
      <el-form-item label="比例(%)"><el-input v-model="config.rate" placeholder="如 10" /></el-form-item>
      <el-form-item label="最低提现"><el-input v-model="config.min_withdraw" placeholder="金额" /></el-form-item>
      <el-form-item>
        <el-button type="primary" @click="saveConfig">保存</el-button>
      </el-form-item>
    </el-form>
  </el-card>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { fetchDistributionConfig, updateDistributionConfig } from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'

const route = useRoute()

const config = ref({ rate: '', min_withdraw: '' })

const load = async () => {
  try {
    const configData = await fetchDistributionConfig()
    config.value = { rate: '', min_withdraw: '', ...(configData || {}) }
  } catch {
    config.value = { rate: '', min_withdraw: '' }
  }
}

const saveConfig = async () => {
  await updateDistributionConfig(config.value)
  ElMessage.success('已保存')
}

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/distribution/config') return
    load()
  },
  { flush: 'post', immediate: true }
)
watch(
  adminViewReloadSeq,
  () => {
    if (route.path !== '/distribution/config') return
    load()
  },
  { flush: 'post' }
)
</script>
