<template>
  <div class="login-page">
    <div class="login-page__ambient" aria-hidden="true" />
    <div class="login-page__grid" aria-hidden="true" />

    <div class="login-page__panel">
      <header class="login-page__head">
        <div class="login-page__logo">
          <span class="login-page__logo-pulse" />
        </div>
        <h1 class="login-page__title">DJXS 管理后台</h1>
        <p class="login-page__sub">安全登录 · 运营与内容一体化控制台</p>
      </header>

      <el-form class="login-page__form" :model="form" size="large" @submit.prevent="onSubmit">
        <el-form-item>
          <el-input v-model="form.username" placeholder="账号" autocomplete="username" clearable>
            <template #prefix>
              <el-icon><User /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item>
          <el-input
            v-model="form.password"
            type="password"
            placeholder="密码"
            show-password
            autocomplete="current-password"
            @keyup.enter="onSubmit"
          >
            <template #prefix>
              <el-icon><Lock /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        <el-button class="login-page__submit" type="primary" :loading="loading" native-type="submit" @click="onSubmit">
          进入控制台
        </el-button>
      </el-form>

      <footer class="login-page__foot">仅限授权管理员访问</footer>
    </div>
  </div>
</template>

<script setup>
import { Lock, User } from '@element-plus/icons-vue'
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { adminLogin } from '../utils/api'
import { normalizeAdminMenuTree } from '../utils/normalizeAdminMenus'
import { Validator } from '../utils/validator'
import { secureStorage } from '../utils/secureStorage'

const router = useRouter()
const loading = ref(false)
const form = reactive({ username: '', password: '' })

const firstMenuPath = (menus) => {
  if (!Array.isArray(menus) || menus.length === 0) return '/dashboard'
  for (const item of menus) {
    if (Array.isArray(item?.children) && item.children.length > 0) {
      const childPath = firstMenuPath(item.children)
      if (childPath) return childPath
    }
    const path = String(item?.path || '')
    if (
      path &&
      path.startsWith('/') &&
      !['/content', '/user-center', '/order-member', '/ad-center', '/system-config', '/system', '/distribution'].includes(path)
    ) {
      return path
    }
  }
  return '/dashboard'
}

const onSubmit = async () => {
  if (Validator.isEmpty(form.username)) {
    ElMessage.warning('请输入账号')
    return
  }
  if (!Validator.isUsername(form.username)) {
    ElMessage.warning('账号格式不正确')
    return
  }
  if (Validator.isEmpty(form.password)) {
    ElMessage.warning('请输入密码')
    return
  }
  if (!Validator.isPassword(form.password)) {
    ElMessage.warning('密码长度不能少于6位')
    return
  }
  loading.value = true
  try {
    const data = await adminLogin(form)
    secureStorage.setToken(data.token)
    let target = '/dashboard'
    if (data.menus?.length) {
      const normalizedMenus = normalizeAdminMenuTree(data.menus)
      localStorage.setItem('admin_menus', JSON.stringify(normalizedMenus))
      target = firstMenuPath(normalizedMenus)
    }
    router.replace(target)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  background: #05080d;
}

.login-page__ambient {
  position: absolute;
  inset: -40%;
  background:
    radial-gradient(ellipse 50% 45% at 20% 30%, rgba(45, 212, 191, 0.18), transparent),
    radial-gradient(ellipse 45% 40% at 80% 20%, rgba(56, 189, 248, 0.14), transparent),
    radial-gradient(ellipse 60% 50% at 50% 100%, rgba(14, 165, 233, 0.1), transparent);
  animation: login-shift 18s ease-in-out infinite alternate;
}

@keyframes login-shift {
  0% {
    transform: translate(0, 0) scale(1);
  }
  100% {
    transform: translate(3%, -2%) scale(1.04);
  }
}

.login-page__grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(148, 163, 184, 0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgba(148, 163, 184, 0.06) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: radial-gradient(ellipse 70% 60% at 50% 40%, black 20%, transparent 70%);
  pointer-events: none;
}

.login-page__panel {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 420px;
  margin: 24px;
  padding: 36px 36px 28px;
  border-radius: 20px;
  background: rgba(15, 23, 42, 0.55);
  border: 1px solid rgba(148, 163, 184, 0.2);
  box-shadow:
    0 24px 80px rgba(0, 0, 0, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}

.login-page__head {
  text-align: center;
  margin-bottom: 28px;
}

.login-page__logo {
  width: 52px;
  height: 52px;
  margin: 0 auto 16px;
  border-radius: 16px;
  background: linear-gradient(145deg, rgba(45, 212, 191, 0.35), rgba(56, 189, 248, 0.2));
  border: 1px solid rgba(94, 234, 212, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 12px 40px rgba(15, 23, 42, 0.5);
}

.login-page__logo-pulse {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: linear-gradient(180deg, #5eead4, #38bdf8);
  box-shadow: 0 0 24px rgba(94, 234, 212, 0.85);
  animation: pulse 2.2s ease-in-out infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.85;
    transform: scale(1.08);
  }
}

.login-page__title {
  margin: 0;
  font-family: var(--admin-font-display);
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #f8fafc;
}

.login-page__sub {
  margin: 10px 0 0;
  font-size: 13px;
  color: #94a3b8;
  line-height: 1.5;
}

.login-page__form :deep(.el-input__wrapper) {
  border-radius: 12px;
  box-shadow: none;
  background: rgba(15, 23, 42, 0.65);
  border: 1px solid rgba(100, 116, 139, 0.35);
}

.login-page__form :deep(.el-input__inner) {
  color: #e2e8f0;
}

.login-page__submit {
  width: 100%;
  margin-top: 8px;
  height: 46px;
  border-radius: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
}

.login-page__foot {
  margin-top: 22px;
  text-align: center;
  font-size: 12px;
  color: #64748b;
}

@media (max-width: 520px) {
  .login-page__panel {
    padding: 28px 22px;
  }
}
</style>
