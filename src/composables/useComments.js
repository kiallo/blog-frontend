import { ref, watch } from 'vue'

import { fetchComments, createComment, deleteComment } from '@/api/comments'

/**
 * 一篇文章的评论 —— 加载 / 发表 / 删除
 *
 * @param {Function|String} slugSource
 *   推荐传「函数」：() => props.slug
 *   这样 slug 变了（从 /article/a 跳到 /article/b）会自动重新加载。
 *   传普通字符串也行，但组件复用时就失效了 —— 和第 17 课详情页那个坑同源。
 */
export function useComments(slugSource) {
  const comments = ref([])
  const loading = ref(false) // 首次加载中
  const error = ref('') // 加载/删除的错误
  const submitting = ref(false) // 发表中（用来禁用按钮）

  // 把「函数或字符串」统一成一个取值函数
  const readSlug = () => (typeof slugSource === 'function' ? slugSource() : slugSource)

  /** 拉评论列表 */
  async function load() {
    const slug = readSlug()
    if (!slug) return

    loading.value = true
    error.value = ''
    try {
      comments.value = await fetchComments(slug)
    } catch (err) {
      error.value = err.message
      comments.value = []
    } finally {
      loading.value = false
    }
  }

  /**
   * 发表评论
   * ⚠️ 这里【故意把错误抛出去】—— 由调用方（表单）决定怎么显示。
   *    因为"评论失败"的提示应该出现在输入框旁边，而不是整个评论区。
   */
  async function submit(body) {
    submitting.value = true
    try {
      const comment = await createComment(readSlug(), body)

      // ★ 直接追加到数组，不重新拉整个列表 ——
      //   发表接口已经把新评论完整返回了，没必要多一次网络往返
      comments.value.push(comment)
      return comment
    } finally {
      submitting.value = false
    }
  }

  /**
   * 删除评论
   * ⚠️ 同样把错误抛出去，让调用方显示
   */
  async function remove(commentId) {
    await deleteComment(readSlug(), commentId)

    // ★ 本地过滤掉那一条，不重新拉列表
    comments.value = comments.value.filter((c) => c.id !== commentId)
  }

  // slug 变化时自动重新加载。
  // immediate: true 让它首次进入就加载（相当于 onMounted）
  watch(readSlug, load, { immediate: true })

  return { comments, loading, error, submitting, load, submit, remove }
}