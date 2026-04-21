<template>
  <div class="dash">
    <header class="dash__hero">
      <div>
        <h2 class="dash__title">数据总览</h2>
        <p class="dash__lead">核心业务指标一目了然 · 数据仅供参考</p>
      </div>
      <div class="dash__decor" aria-hidden="true" />
    </header>

    <el-row :gutter="16" class="dash__row">
      <el-col v-for="item in cards" :key="item.label" :xs="24" :sm="12" :lg="6">
        <div class="dash-card">
          <div class="dash-card__icon" :style="{ background: item.tone }">
            <el-icon :size="22"><component :is="item.icon" /></el-icon>
          </div>
          <div class="dash-card__body">
            <div class="dash-card__label">{{ item.label }}</div>
            <div class="dash-card__value">{{ item.value }}</div>
          </div>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { Coin, ShoppingCart, User, UserFilled } from '@element-plus/icons-vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { fetchDashboard } from '../utils/api'
import { adminViewReloadSeq } from '../utils/adminViewReload.js'

const data = ref({})
const route = useRoute()

const cards = computed(() => [
  {
    label: '用户总数',
    value: data.value.user_total ?? 0,
    icon: User,
    tone: 'linear-gradient(135deg, rgba(45, 212, 191, 0.25), rgba(13, 148, 136, 0.35))'
  },
  {
    label: '今日新增用户',
    value: data.value.user_new_today ?? 0,
    icon: UserFilled,
    tone: 'linear-gradient(135deg, rgba(56, 189, 248, 0.22), rgba(14, 165, 233, 0.32))'
  },
  {
    label: '订单总数',
    value: data.value.order_total ?? 0,
    icon: ShoppingCart,
    tone: 'linear-gradient(135deg, rgba(167, 139, 250, 0.22), rgba(99, 102, 241, 0.32))'
  },
  {
    label: '已支付金额',
    value: data.value.order_paid_amount ?? 0,
    icon: Coin,
    tone: 'linear-gradient(135deg, rgba(251, 191, 36, 0.22), rgba(245, 158, 11, 0.32))'
  }
])

const load = async () => {
  data.value = await fetchDashboard()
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
    if (route.path !== '/dashboard') return
    load()
  },
  { flush: 'post' }
)
</script>

<style scoped>
.dash__hero {
  position: relative;
  margin-bottom: 22px;
  padding: 4px 4px 8px;
  overflow: hidden;
}

.dash__title {
  margin: 0;
  font-family: var(--admin-font-display);
  font-size: 1.35rem;
  font-weight: 700;
  letter-spacing: -0.03em;
  color: #0f172a;
}

.dash__lead {
  margin: 8px 0 0;
  font-size: 13px;
  color: #64748b;
}

.dash__decor {
  position: absolute;
  right: -20px;
  top: -30px;
  width: 200px;
  height: 120px;
  background: radial-gradient(circle at 70% 30%, rgba(45, 212, 191, 0.2), transparent 65%);
  pointer-events: none;
}

.dash__row {
  margin-left: 0 !important;
  margin-right: 0 !important;
}

.dash-card {
  display: flex;
  align-items: stretch;
  gap: 16px;
  padding: 18px 18px;
  margin-bottom: 16px;
  border-radius: 14px;
  background: #fff;
  border: 1px solid var(--admin-card-border);
  box-shadow: var(--admin-card-shadow);
  transition: transform 0.22s ease, box-shadow 0.22s ease;
}

.dash-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 12px 36px rgba(15, 23, 42, 0.1);
}

.dash-card__icon {
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #0f172a;
  border: 1px solid rgba(148, 163, 184, 0.25);
}

.dash-card__label {
  font-size: 12px;
  font-weight: 500;
  color: #64748b;
  letter-spacing: 0.02em;
}

.dash-card__value {
  margin-top: 6px;
  font-family: var(--admin-font-display);
  font-size: 1.65rem;
  font-weight: 700;
  letter-spacing: -0.03em;
  color: #0f172a;
  line-height: 1.15;
}
</style>
