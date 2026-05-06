const TOKEN_KEY = 'djxs_admin_secure'
const TOKEN_EXPIRY_KEY = 'djxs_admin_expiry'
const DEFAULT_TOKEN_TTL = 24 * 60 * 60 * 1000

const encode = (data) => {
  try {
    return btoa(unescape(encodeURIComponent(JSON.stringify(data))))
  } catch {
    return null
  }
}

const decode = (str) => {
  try {
    return JSON.parse(decodeURIComponent(escape(atob(str))))
  } catch {
    return null
  }
}

export const secureStorage = {
  setToken(token, ttl = DEFAULT_TOKEN_TTL) {
    const expiry = Date.now() + ttl
    const data = encode({ token, expiry })
    if (data) {
      localStorage.setItem(TOKEN_KEY, data)
      localStorage.setItem(TOKEN_EXPIRY_KEY, String(expiry))
    }
  },

  getToken() {
    const raw = localStorage.getItem(TOKEN_KEY)
    if (!raw) return null

    const decoded = decode(raw)
    if (!decoded) return null

    const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY)
    if (expiry && Date.now() > Number(expiry)) {
      this.removeToken()
      return null
    }

    return decoded.token
  },

  removeToken() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(TOKEN_EXPIRY_KEY)
  },

  refreshToken(newToken, ttl = DEFAULT_TOKEN_TTL) {
    this.setToken(newToken, ttl)
  }
}

export const CSRF_STORAGE_KEY = 'djxs_admin_csrf'

export const csrfStorage = {
  get() {
    return localStorage.getItem(CSRF_STORAGE_KEY)
  },

  set(token) {
    localStorage.setItem(CSRF_STORAGE_KEY, token)
  },

  remove() {
    localStorage.removeItem(CSRF_STORAGE_KEY)
  }
}