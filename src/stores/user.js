import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

import {
  register as apiRegister,
  login as apiLogin,
  logout as apiLogout,
  fetchMe,
} from '@/api/auth'
import { getToken, setToken, getStoredUser, setStoredUser, clearSession } from '@/api/session'

export const useUserStore = defineStore('user', () => {
  // ===== state =====
  // 初始值从 localStorage 里读 —— 这样刷新页面后还是登录状态
  const currentUser = ref(getStoredUser())
  const loading = ref(false) // 用来禁用提交按钮、显示"登录中..."

  // ===== getters =====
  const isLoggedIn = computed(() => currentUser.value !== null)
  const username = computed(() => currentUser.value?.username ?? '')

  // ===== 内部工具 =====
  // 登录/注册成功后的统一收尾：写 Token、写用户、写存储
  function applyAuth(user) {
    // user 的形状：{ username, email, bio, image, token }
    setToken(user.token)
    currentUser.value = user
    setStoredUser(user)
  }

  // ===== actions =====

  /** 注册 —— 成功后自动登录（后端注册接口直接返回 token） */
  async function register({ username, email, password }) {
    loading.value = true
    try {
      const user = await apiRegister({ username, email, password })
      applyAuth(user)
    } finally {
      loading.value = false
    }
  }

  /** 登录 —— 失败时把错误抛出去，由页面决定怎么显示 */
  async function login(email, password) {
    loading.value = true
    try {
      const user = await apiLogin({ email, password })
      applyAuth(user)
    } finally {
      loading.value = false
    }
  }

  /** 登出 —— 通知后端撤销 Token，然后清本地 */
  async function logout() {
    try {
      // 只有带着 token 才需要通知后端
      if (getToken()) {
        await apiLogout()
      }
    } catch {
      // 后端说这个 token 已经无效了（比如在别处登过、被强制下线）
      // —— 无所谓，本地照样要清干净。登出是「用户想走」，不该因为
      //    后端的问题而走不掉。
    } finally {
      forceLogout()
    }
  }

  /** 只清本地（被 401 踢下线时由 http.js 之外的地方调用） */
  function forceLogout() {
    clearSession()
    currentUser.value = null
  }

  /**
   * 启动时校验：本地存着的 Token 还有效吗？
   *
   * 为什么需要它？因为 Token 可能已经失效了，但 localStorage 不知道：
   *   - 有效期满 7 天了
   *   - 你在别的浏览器又登录了一次（单设备登录，旧 token 被顶掉）
   *   - 被后端强制下线了（POST /api/demo/session/force-logout/{username}）
   * 不校验的话，导航栏会显示"已登录"，但一点收藏就 401 跳登录页 —— 体验很差。
   */
  async function restoreSession() {
    if (!getToken()) return // 压根没登录过，不用校验
    try {
      const user = await fetchMe()
      applyAuth(user)
    } catch {
      // 校验失败（401）—— 存储里的东西过期了，清掉
      // 注意：http.js 的拦截器也会 clearSession 并跳转登录页，
      // 这里再清一次是幂等的，不会出问题
      forceLogout()
    }
  }

  return {
    currentUser,
    loading,
    isLoggedIn,
    username,
    register,
    login,
    logout,
    forceLogout,
    restoreSession,
  }
})
