import axios from 'axios'

import { getToken, clearSession } from '@/api/session'

// ===== ① 创建实例 =====
const http = axios.create({
  // ★ baseURL 只写 /api —— 前面没有 http://127.0.0.1:18000
  //   因为第二部分配的 Vite 代理会把它转发到后端。
  //   这样部署时换成 Nginx 转发，这一行也不用改。
  baseURL: '/api',

  // 超时。后端挂了的时候，用户最多等 10 秒就会看到错误提示，
  // 而不是一直转圈。
  timeout: 10000,
})

// ===== ② 请求拦截器：出去之前做点什么 =====
http.interceptors.request.use((config) => {
  const token = getToken()

  if (token) {
    // ★★ 这里是最容易写错的地方：前缀是 "Token "，不是 "Bearer "
    //    对应后端 app/core/settings/app.py 里的 jwt_token_prefix = "Token"
    //    以及 app/api/dependencies/authentication.py 里的
    //    token_prefix = f"{settings.jwt_token_prefix} "
    config.headers.Authorization = `Token ${token}`
  }

  return config
})

// ===== ③ 响应拦截器：回来之后做点什么 =====
http.interceptors.response.use(
  // ---- 成功（HTTP 2xx）----
  (response) => {
    // ★ 直接返回 response.data，省掉后面每一处都写 res.data
    //   所以 api/articles.js 里可以直接 const data = await http.get(...)
    return response.data
  },

  // ---- 失败 ----
  (error) => {
    const status = error.response?.status

    // ★ 401 = 「没身份 / 身份无效」→ 会话过期，踢回登录页
    //   注意：403 不在这里处理！403 是「有身份但权限不够」，
    //   应该由页面显示"你没有权限"，不能把用户登出。
    if (status === 401) {
      clearSession()

      // 用整页跳转（location.href）而不是 router.push：
      //   ① 这里拿不到 router（会加剧循环依赖）
      //   ② 整页重载会把 Pinia 的内存状态全部重置，
      //      从存储里重新读起点就是干净的 —— 比手工清理每个 store 更不容易漏
      //   代价：未保存的表单内容会丢。对"登录过期"这个场景可以接受。
      if (!location.pathname.startsWith('/login')) {
        const back = encodeURIComponent(location.pathname + location.search)
        location.href = `/login?redirect=${back}`
      }
    }

    // ★ 把 axios 那个复杂的 error 对象，换成一个 message 是「人话」的普通 Error
    //   这样页面里只需要写 err.message
    //
    // ★ 顺带把 status 挂上去：有些接口要按状态码分流 ——
    //   比如「读取摘要」把 404 当成「这篇文章还没生成过摘要」这个正常状态，
    //   而不是当成失败。只加属性、不改 message，对现有调用方零影响。
    const normalized = new Error(extractMessage(error))
    normalized.status = status
    return Promise.reject(normalized)
  },
)

// ===== ④ 从后端的错误响应里挑出一句人话 =====
function extractMessage(error) {
  // 后端统一格式：{"errors": {"body": ["消息1", "消息2"]}}
  // 见后端 app/api/errors/http_error.py 和 validation_error.py
  const body = error.response?.data?.errors?.body
  if (Array.isArray(body) && body.length > 0) {
    return body.join('；')       // 多条错误用中文分号拼起来
  }

  // FastAPI 默认格式（有些接口没走统一处理器时会用到）
  if (error.response?.data?.detail) {
    return error.response.data.detail
  }

  // 超时（axios 在 timeout 时给 code = 'ECONNABORTED'）
  if (error.code === 'ECONNABORTED') {
    return '请求超时，请确认后端已启动'
  }

  // 压根没收到响应 = 网络层就失败了
  // ⚠️ 这个提示在你忘记启动 uvicorn / Docker 没起时会频繁看到
  if (!error.response) {
    return '连不上服务器，请确认后端已在 18000 端口运行'
  }

  return `请求失败（HTTP ${error.response.status}）`
}

export default http