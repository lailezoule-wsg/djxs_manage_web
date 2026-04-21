<template>
  <el-card>
    <template #header>
      <span>站内公告</span>
    </template>
    <el-alert
      title="此处编辑的文案会展示在 C 端全站顶部公告条（键名 site_announcement，写入 system_config）。留空则前台不显示公告条。"
      type="info"
      :closable="false"
      style="margin-bottom: 14px"
    />
    <el-form label-position="top" @submit.prevent>
      <el-form-item label="公告正文">
        <el-input
          v-model="announcement"
          type="textarea"
          :rows="5"
          maxlength="500"
          show-word-limit
          placeholder="例如：五一活动说明、停服维护通知等"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
        <el-button plain @click="load">重新加载</el-button>
        <el-button link type="primary" @click="goFullConfig">打开「基础配置」</el-button>
      </el-form-item>
    </el-form>
  </el-card>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { fetchConfigList, updateConfigItems } from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'

const route = useRoute()
const router = useRouter()
const announcement = ref('')
const saving = ref(false)

const load = async () => {
  const data = await fetchConfigList()
  const list = Array.isArray(data) ? data : []
  const row = list.find((item) => String(item?.config_key || '').trim() === 'site_announcement')
  announcement.value = row ? String(row.config_value || '') : ''
}

const save = async () => {
  saving.value = true
  try {
    await updateConfigItems([{ config_key: 'site_announcement', config_value: announcement.value }])
    ElMessage.success('已保存，C 端刷新页面即可看到更新')
    await load()
  } catch (error) {
    ElMessage.error(error?.response?.data?.msg || '保存失败')
  } finally {
    saving.value = false
  }
}

const goFullConfig = () => {
  router.push('/configs')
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
    if (route.path !== '/site-notice') return
    load()
  },
  { flush: 'post' }
)
</script>
