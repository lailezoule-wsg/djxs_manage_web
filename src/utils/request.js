import axios from 'axios'
import { ElMessage } from 'element-plus'
import { adminPerfLog, isAdminPerfDebugEnabled } from './perfDebug.js'
import { secureStorage, csrfStorage } from './secureStorage'

const CSRF_HEADER_NAME = 'X-CSRF-Token'
const HTTP_CSRF_ERROR = 419

const request = axios.create({
  baseURL: '/admin',
  timeout: 15000
})

request.interceptors.request.use((config) => {
  if (isAdminPerfDebugEnabled()) {
    config._perfStart = performance.now()
  }
  const token = secureStorage.getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  const csrfToken = csrfStorage.get()
  if (csrfToken) {
    config.headers[CSRF_HEADER_NAME] = csrfToken
  }
  return config
}, (error) => {
  return Promise.reject(error)
})

request.interceptors.response.use(
  (response) => {
    if (isAdminPerfDebugEnabled() && response?.config?._perfStart) {
      adminPerfLog('http.ok', {
        method: String(response.config.method || 'get').toUpperCase(),
        url: String(response.config.url || ''),
        ms: Math.round(performance.now() - response.config._perfStart)
      })
    }
    const payload = response.data || {}
    const csrfToken = response.headers['x-csrf-token'] || payload.csrf_token
    if (csrfToken) {
      csrfStorage.set(csrfToken)
    }
    if (Number(payload.code) === 200 && Number(payload.biz_code ?? 0) === 0) {
      return payload.data
    }
    const error = new Error(payload.msg || '请求失败')
    error.response = response
    throw error
  },
  (error) => {
    if (isAdminPerfDebugEnabled() && error?.config?._perfStart) {
      adminPerfLog('http.error', {
        method: String(error.config.method || 'get').toUpperCase(),
        url: String(error.config.url || ''),
        status: error?.response?.status,
        ms: Math.round(performance.now() - error.config._perfStart)
      })
    }
    const status = error?.response?.status
    const payload = error?.response?.data || {}
    if (status === 401) {
      secureStorage.removeToken()
      csrfStorage.remove()
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    } else if (status === 403) {
      ElMessage.error(error?.response?.data?.msg || '暂无权限访问该资源')
    } else if (status === HTTP_CSRF_ERROR || payload?.biz_code === 41901) {
      csrfStorage.remove()
      ElMessage.error('会话已过期，请刷新页面重试')
      setTimeout(() => { window.location.reload() }, 1500)
      return Promise.reject(new Error('CSRF Token 失效'))
    } else {
      ElMessage.error(error?.response?.data?.msg || error.message || '请求失败')
    }
    return Promise.reject(error)
  }
)

export default request