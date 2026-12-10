import http from '@/api/http'

/**
 * 四个系列 + 各自篇数
 * 后端：GET /api/collections
 */
export async function fetchCollections() {
  const data = await http.get('/collections')
  return data.collections
}

/**
 * 一个系列 + 排好序的课表
 * 后端：GET /api/collections/{slug}
 * 返回 { collection, lessons }
 */
export async function fetchCollection(slug) {
  return http.get(`/collections/${encodeURIComponent(slug)}`)
}
