import http from '@/api/http'

/**
 * 注册
 * 后端：POST /api/users  body: {username, email, password}（★ 不包一层）
 * 校验：username >= 3 位，password >= 8 位（后端 UserInCreate 定的）
 * 返回：{ username, email, bio, image, token }
 */
export async function register({ username, email, password }) {
  const data = await http.post('/users', { username, email, password })
  // 后端返回的是 {"user": {...}}，我们只关心里面那个 user
  return data.user
}

/**
 * 登录
 * 后端：POST /api/users/login  body: {email, password}（★ 用邮箱，不包一层）
 * 返回：{ username, email, bio, image, token }
 */
export async function login({ email, password }) {
  const data = await http.post('/users/login', { email, password })
  return data.user
}

/**
 * 获取当前登录用户
 * 后端：GET /api/users/me
 * ⚠️ 这个接口依赖第 0.4 节的路由顺序修复，否则会返回 422
 * 用途：启动时校验本地 Token 还有没有效
 */
export async function fetchMe() {
  const data = await http.get('/users/me')
  return data.user
}

/**
 * 登出
 * 后端：POST /api/users/logout
 * 会从 Redis 里删掉这个用户的 session —— 所以旧 token 立即失效
 */
export async function logout() {
  return http.post('/users/logout')
}