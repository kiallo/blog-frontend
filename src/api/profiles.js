import http from '@/api/http'

/**
 * 获取用户资料
 * 后端：GET /api/profiles/{username}
 * ⚠️ 不带 Token 时 following 永远是 false
 *    （后端 get_current_user_authorizer(required=False)，登录后才查关注关系）
 * ⚠️ 用户不存在 → 404 "用户不存在"
 */
export async function fetchProfile(username) {
  const data = await http.get(`/profiles/${encodeURIComponent(username)}`)
  return data.profile
}

/**
 * 关注
 * 后端：POST /api/profiles/{username}/follow     ⚠️ 必须登录（401）
 * ⚠️ 关注自己 → 400 "不能关注自己"
 * ⚠️ 已经关注了 → 400 "你已经关注了该用户"
 *    → 所以调用前一定要先看 profile.following，别盲调
 */
export async function followUser(username) {
  const data = await http.post(`/profiles/${encodeURIComponent(username)}/follow`)
  return data.profile
}

/**
 * 取消关注
 * 后端：DELETE /api/profiles/{username}/follow   ⚠️ 必须登录
 * ⚠️ 没关注过 → 400 "你还没有关注该用户"
 */
export async function unfollowUser(username) {
  const data = await http.delete(`/profiles/${encodeURIComponent(username)}/follow`)
  return data.profile
}
