import http from '@/api/http'

/**
 * 评论列表
 * 后端：GET /api/articles/{slug}/comments
 * ⚠️ 返回的只有 comments 数组，没有 commentsCount
 *    （见后端 app/models/schemas/comments.py 的 CommentsListInResponse）
 */
export async function fetchComments(slug) {
  const data = await http.get(`/articles/${encodeURIComponent(slug)}/comments`)
  return data.comments
}

/**
 * 发表评论
 * 后端：POST /api/articles/{slug}/comments
 * ⚠️ 请求体要包一层 {"comment": {...}}
 *    （后端用了 Body(..., embed=True, alias="comment")）
 * 校验：body 长度 1～5000
 */
export async function createComment(slug, body) {
  const data = await http.post(`/articles/${encodeURIComponent(slug)}/comments`, {
    comment: { body },
  })
  return data.comment
}

/**
 * 删除评论
 * 后端：DELETE /api/articles/{slug}/comments/{commentId}  → 204 无 body
 * ⚠️ 路径里必须同时有 slug 和 commentId（评论是文章的从属资源）
 * ⚠️ 只有评论作者能删，否则 403
 */
export async function deleteComment(slug, commentId) {
  return http.delete(
    `/articles/${encodeURIComponent(slug)}/comments/${encodeURIComponent(commentId)}`,
  )
}