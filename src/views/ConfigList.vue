<template>
  <el-card>
    <el-alert
      title="公开配置推荐模板（用于 C 端公告/页脚/客服展示）。仅改顶部公告可到「系统配置 → 站内公告」专页。"
      type="info"
      :closable="false"
      style="margin-bottom: 12px"
    />
    <el-table :data="recommendedConfigs" border style="margin-bottom: 12px">
      <el-table-column prop="config_key" label="推荐键" min-width="220" />
      <el-table-column prop="label" label="用途说明" min-width="220" />
      <el-table-column prop="example" label="示例值" min-width="260" />
      <el-table-column label="当前状态" width="110">
        <template #default="{ row }">
          <el-tag :type="hasConfigKey(row.config_key) ? 'success' : 'warning'" effect="light">
            {{ hasConfigKey(row.config_key) ? '已存在' : '缺失' }}
          </el-tag>
        </template>
      </el-table-column>
    </el-table>
    <div style="margin-bottom: 10px">
      <el-button type="warning" plain @click="addMissingRecommended">一键补齐缺失推荐项</el-button>
      <el-button type="info" plain @click="copyRecommendedTemplate">复制推荐模板(JSON)</el-button>
      <el-button type="primary" @click="addItem">新增配置项</el-button>
      <el-button type="success" @click="saveAll">保存全部</el-button>
    </div>
    <el-table :data="list" border>
      <el-table-column prop="config_key" label="键">
        <template #default="{ row }"><el-input v-model="row.config_key" /></template>
      </el-table-column>
      <el-table-column prop="config_value" label="值">
        <template #default="{ row }"><el-input v-model="row.config_value" /></template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { fetchConfigList, updateConfigItems } from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'

const route = useRoute()

const list = ref([])
const recommendedConfigs = [
  {
    config_key: 'site_announcement',
    label: '站点公告（顶部横幅）',
    example: '五一活动开启：充值满100送20，详见活动页。'
  },
  {
    config_key: 'site_footer_text',
    label: '页脚文案',
    example: 'Copyright © 2026 DJXS All Rights Reserved.'
  },
  {
    config_key: 'customer_service_wechat',
    label: '客服微信',
    example: 'djxs_kefu'
  },
  {
    config_key: 'customer_service_qq',
    label: '客服QQ',
    example: '800012345'
  },
  {
    config_key: 'customer_service_phone',
    label: '客服电话',
    example: '400-800-8888'
  }
]

const load = async () => {
  const data = await fetchConfigList()
  list.value = Array.isArray(data) ? data : []
}

const addItem = () => {
  list.value.push({ config_key: '', config_value: '' })
}

const hasConfigKey = (key) => {
  return list.value.some((item) => String(item?.config_key || '').trim() === key)
}

const addMissingRecommended = () => {
  let added = 0
  for (const item of recommendedConfigs) {
    if (!hasConfigKey(item.config_key)) {
      list.value.push({
        config_key: item.config_key,
        config_value: item.example
      })
      added++
    }
  }
  if (added > 0) {
    ElMessage.success(`已补齐 ${added} 项，记得点击“保存全部”`)
    return
  }
  ElMessage.info('推荐配置项已全部存在')
}

const copyRecommendedTemplate = async () => {
  const template = {}
  for (const item of recommendedConfigs) {
    template[item.config_key] = item.example
  }
  const text = JSON.stringify(template, null, 2)

  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success('推荐模板已复制')
  } catch (error) {
    ElMessage.warning('复制失败，请手动复制')
    console.error('复制推荐模板失败:', error)
  }
}

const saveAll = async () => {
  await updateConfigItems(list.value)
  ElMessage.success('保存成功')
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
    if (route.path !== '/configs') return
    load()
  },
  { flush: 'post' }
)
</script>
