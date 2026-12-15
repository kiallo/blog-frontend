import http from '@/api/http'
import { getToken } from '@/api/session'

const ENDPOINT = '/api/progress'

/**
 * 一次拿全：每个系列读了几篇 + 每篇读到哪一节。
 * 后端：GET /api/progress（需要登录）
 */
export async function fetchProgress() {
  return http.get('/progress')
}

/**
 * 上报「读到哪一节」。
 *
 * ★ 这里为什么不用 http.js 那个 axios 实例，是本课最该讲清的一处：
 *   ① keepalive：用户点「下一课」或关标签页时，普通请求会被浏览器取消掉，
 *      最后一次进度就丢了。fetch 的 keepalive: true 允许它在页面卸载后继续发
 *      （和 sendBeacon 是同一套机制；但 sendBeacon 不能带请求头，
 *       而我们的鉴权是 `Authorization: Token …`，不是 Cookie，所以只能用 fetch）。
 *   ② 401 不该踢人：axios 的响应拦截器遇到 401 会 clearSession + 整页跳登录页。
 *      阅读进度上报失败，不该把正在读文章的人赶走。
 */
export async function saveProgress(slug, heading) {
  const token = getToken()
  if (!token) return false

  try {
    const response = await fetch(`${ENDPOINT}/${encodeURIComponent(slug)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Token ${token}`,
      },
      body: JSON.stringify({ heading }),
      keepalive: true,
    })
    return response.ok
  } catch {
    // 断网 / 后端没起：这一次就算了，下次滚动还会再报
    return false
  }
}
