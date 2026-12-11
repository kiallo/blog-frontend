import http from '@/api/http'

/**
 * 文章列表（支持服务端筛选 + 分页）
 * 后端：GET /api/articles?tag=&author=&favorited=&limit=&offset=
 *
 * ⚠️ 后端的 articlesCount 是「本页返回了几条」，不是总数！
 *    见 app/api/routes/articles/articles_resource.py 里的 articlesCount=len(articles)
 *    所以本函数也原样返回，由 store 决定怎么用。
 */
export async function fetchArticles({ tag, author, favorited, limit = 20, offset = 0 } = {}) {
  // ★ 只把「有值」的参数发出去。
  //   如果传 tag: undefined，axios 会把它忽略掉 —— 但显式地组一个对象更清楚
  const params = { limit, offset }
  if (tag) params.tag = tag
  if (author) params.author = author
  if (favorited) params.favorited = favorited

  const data = await http.get('/articles', { params })
  return {
    articles: data.articles,
    articlesCount: data.articlesCount,
  }
}

/**
 * 关注流 —— 你关注的人发布的文章
 * 后端：GET /api/articles/feed?limit=&offset=
 * ⚠️⚠️ 这个接口【必须登录】，未登录会 401
 * ⚠️ 不支持 tag / author / favorited 参数
 *    （后端 get_articles_for_user_feed 只接受 limit/offset）
 */
export async function fetchFeed({ limit = 20, offset = 0 } = {}) {
  const data = await http.get('/articles/feed', { params: { limit, offset } })
  return {
    articles: data.articles,
    articlesCount: data.articlesCount,
  }
}

/**
 * 单篇文章
 * 后端：GET /api/articles/{slug}
 */
export async function fetchArticle(slug) {
  // ⚠️ encodeURIComponent：slug 可能包含特殊字符。
  //    你的后端用 python-slugify，中文标题会被转成拼音
  //    （"我的第一篇前端文章" → "wo-de-di-yi-pian-qian-duan-wen-zhang"），
  //    所以实际都是安全的 ASCII。但加上它是好习惯。
  const data = await http.get(`/articles/${encodeURIComponent(slug)}`)
  return data.article
}

/**
 * 创建文章
 * 后端：POST /api/articles
 * ⚠️⚠️ 请求体必须包一层 {"article": {...}}
 *      （后端用了 Body(..., embed=True, alias="article")）
 *      而注册/登录是不包的 —— 这个不一致必须在 API 层消化掉
 */
export async function createArticle({ title, description, body, tagList }) {
  const data = await http.post('/articles', {
    article: { title, description, body, tagList },
  })
  return data.article
}

/**
 * 更新文章
 * 后端：PUT /api/articles/{slug}  同样必须包一层
 */
export async function updateArticle(slug, { title, description, body }) {
  const data = await http.put(`/articles/${encodeURIComponent(slug)}`, {
    article: { title, description, body },
  })
  return data.article
}

/**
 * 删除文章
 * 后端：DELETE /api/articles/{slug}  返回 204 无 body
 */
export async function deleteArticle(slug) {
  return http.delete(`/articles/${encodeURIComponent(slug)}`)
}

/**
 * 收藏
 * 后端：POST /api/articles/{slug}/favorite
 * ⚠️ 已经收藏过会返回 400（后端 strings.ALREADY_FAVORITED）
 *    所以调用方要先判断 article.favorited 再决定调哪个
 */
export async function favoriteArticle(slug) {
  const data = await http.post(`/articles/${encodeURIComponent(slug)}/favorite`)
  return data.article
}

/**
 * 取消收藏
 * 后端：DELETE /api/articles/{slug}/favorite
 * ⚠️ 没收藏过会返回 400
 */
export async function unfavoriteArticle(slug) {
  const data = await http.delete(`/articles/${encodeURIComponent(slug)}/favorite`)
  return data.article
}

/**
 * 读取文章已有的 AI 摘要
 * 后端：GET /api/articles/{slug}/summary
 *
 * ★ 这是**公开接口**，不登录也能调 —— "看摘要"没有身份门槛，
 *   有门槛的是"生成摘要"（POST，仅作者，要花钱）。
 *
 * ⚠️ 404 = 这篇文章还没生成过摘要，属于正常状态，不是错误。
 *    调用方要按 err.status === 404 分流（见 stores/article.js 的 loadSummary）
 */
export async function fetchArticleSummary(slug) {
  return http.get(`/articles/${encodeURIComponent(slug)}/summary`)
}

/**
 * 生成 AI 摘要
 * 后端：POST /api/articles/{slug}/summary
 *
 * ⚠️ 三个和别的接口不一样的地方：
 *    ① 必须登录，而且**只有作者本人**能调 —— 非作者 403，未登录 401
 *    ② 没有请求体，但 axios.post 第二个参数必须占位传 null，否则会被当成 body
 *    ③ 这是全项目唯一一个「慢接口」：后端首次调用 P95 约 3.5s、总 deadline 20s，
 *       而 http 实例的默认 timeout 只有 10s。不放宽的话，前端自己会在第 10 秒掐断，
 *       用户永远看不到后端返回的 504，只会看到「请求超时」。
 *
 * 返回：{ summary: { summary, keywords, difficulty }, model, cached }
 *    cached=true 表示命中了后端 Redis 缓存（后端 p50 15ms）
 */
export async function generateArticleSummary(slug) {
  return http.post(
    `/articles/${encodeURIComponent(slug)}/summary`,
    null,
    { timeout: 25000 }, // 比后端 20s 的总 deadline 多留 5s 给网络和服务端排队
  )
}

/**
 * 当前文章在系列里的位置 + 前后各一篇
 * 后端：GET /api/articles/{slug}/neighbors
 */
export async function fetchNeighbors(slug) {
  return http.get(`/articles/${encodeURIComponent(slug)}/neighbors`)
}