import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

// localStorage 的 key —— 抽成常量，避免写错
const STORAGE_KEY = 'blog-frontend:user'

// 从 localStorage 读初始值（刷新页面后还能保持登录）
function loadUserFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    // localStorage 里的内容被手动改坏了，忽略掉，当没登录
    return null
  }
}

// ★ defineStore 的第一个参数是 store 的「唯一名字」，必须全局唯一
export const useUserStore = defineStore('user', () => {
  // ===== state =====
  const currentUser = ref(loadUserFromStorage())

  // ===== getters =====
  const isLoggedIn = computed(() => currentUser.value !== null)
  const username = computed(() => currentUser.value?.username ?? '')

  // ===== actions =====
  function login(email, password) {
    // ⚠️ 第 17 课这里会换成：POST /api/users/login
    //    到时候 password 会真的发出去，现在先不用它（所以下面这行只是个占位）
    void password

    currentUser.value = {
      email,
      username: email.split('@')[0],
      bio: '正在转 Python 后端',
      // pravatar 支持用 ?u= 指定不同的头像
      image: `https://i.pravatar.cc/100?u=${encodeURIComponent(email)}`,
      token: `fake-token-${Date.now()}`,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(currentUser.value))
  }

  function logout() {
    currentUser.value = null
    localStorage.removeItem(STORAGE_KEY)
  }

  return { currentUser, isLoggedIn, username, login, logout }
})