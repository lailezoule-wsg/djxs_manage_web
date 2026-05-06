export const Validator = {
  isEmpty(value) {
    return !value || value.trim() === ''
  },

  isUsername(value) {
    if (this.isEmpty(value)) return false
    const usernameRegex = /^[a-zA-Z0-9_]{4,20}$/
    return usernameRegex.test(value)
  },

  isPassword(value) {
    if (this.isEmpty(value)) return false
    return value.length >= 6
  },

  isStrongPassword(value) {
    if (value.length < 6) return false
    const hasLetter = /[a-zA-Z]/.test(value)
    const hasNumber = /\d/.test(value)
    return hasLetter && hasNumber
  },

  isPhone(value) {
    if (this.isEmpty(value)) return false
    const phoneRegex = /^1[3-9]\d{9}$/
    return phoneRegex.test(value)
  },

  isEmail(value) {
    if (this.isEmpty(value)) return false
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(value)
  },

  isCaptcha(value) {
    if (this.isEmpty(value)) return false
    const captchaRegex = /^[a-zA-Z0-9]{4,6}$/
    return captchaRegex.test(value)
  }
}

export const LoginRules = {
  username: [
    { validator: 'isEmpty', message: '请输入账号' },
    { validator: 'isUsername', message: '账号格式不正确' }
  ],
  password: [
    { validator: 'isEmpty', message: '请输入密码' },
    { validator: 'isPassword', message: '密码长度不能少于6位' }
  ]
}