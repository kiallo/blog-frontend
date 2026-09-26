import http from '@/api/http'

/**
 * 所有标签
 * 后端：GET /api/tags → {"tags": ["FastAPI", "Redis"]}
 * 注意：数据库里没文章时返回空数组，这是正常的
 */
export async function fetchTags() {
  const data = await http.get('/tags')
  return data.tags
}
