// 只管一件事：Token 和用户信息在 localStorage 里怎么存、怎么读、怎么清。
// 为什么单独一个文件？因为 http.js（拦截器）和 stores/user.js 都要用它，
// 而它们互相不能 import（会形成循环依赖）。
// 把它抽出来，两边都依赖它，依赖关系变成一条直线。

const TOKEN_KEY = 'blog-frontend:token'
const USER_KEY = 'blog-frontend:user'

// ===== Token =====

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

// ===== 用户信息 =====

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    // localStorage 里的内容被人手动改坏了，当没登录
    return null
  }
}

export function setStoredUser(user) {
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  } else {
    localStorage.removeItem(USER_KEY)
  }
}

// ===== 一起清掉 =====

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}