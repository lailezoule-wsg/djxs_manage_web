import axios from 'axios'
import { ElMessage } from 'element-plus'
import { adminPerfLog, isAdminPerfDebugEnabled } from './perfDebug.js'

const request = axios.create({
  baseURL: '/admin',
  timeout: 15000
})

request.interceptors.request.use((config) => {
  if (isAdminPerfDebugEnabled()) {
    config._perfStart = performance.now()
  }
  const token = localStorage.getItem('admin_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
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
    if (status === 401) {
      localStorage.removeItem('admin_token')
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    } else if (status === 403) {
      ElMessage.error(error?.response?.data?.msg || '暂无权限访问该资源')
    } else {
      ElMessage.error(error?.response?.data?.msg || error.message || '请求失败')
    }
    return Promise.reject(error)
  }
)

export default request
