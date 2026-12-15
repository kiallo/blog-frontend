import { ref, watch } from 'vue'
import { defineStore } from 'pinia'

import { fetchProgress, saveProgress } from '@/api/progress'
import { useUserStore } from '@/stores/user'

// 停下来 2.5 秒才发。滚动时每翻过一节都会触发一次，不防抖等于一篇文章几十个请求。
const DEBOUNCE_MS = 2500

export const useProgressStore = defineStore('progress', () => {
  const user = useUserStore()

  // { 文章 slug: 上次读到的 heading }
  const lessons = ref({})
  // [{ slug, title, read, total }]，由后端算，前端不猜
  const collections = ref([])

  let timer = null
  let pending = null

  async function load() {
    if (!user.isLoggedIn) return
    try {
      const data = await fetchProgress()
      lessons.value = data.lessons || {}
      collections.value = data.collections || []
    } catch {
      // 拉不到就当没读过：进度是锦上添花，不该拦住阅读
    }
  }

  function reset() {
    lessons.value = {}
    collections.value = []
    pending = null
    if (timer) clearTimeout(timer)
    timer = null
  }

  /**
   * 记录「读到这一节」。
   *
   * ★ 只记变化：同一节反复触达不发请求（滚动会重复触发很多次）。
   * ★ 本地先改：界面立刻有反馈，不用等 2.5 秒后那个请求回来。
   */
  function mark(slug, heading) {
    if (!user.isLoggedIn) return
    if (lessons.value[slug] === heading) return

    lessons.value = { ...lessons.value, [slug]: heading }
    pending = { slug, heading }
    if (timer) clearTimeout(timer)
    timer = setTimeout(flush, DEBOUNCE_MS)
  }

  async function flush() {
    timer = null
    const job = pending
    pending = null
    if (!job) return

    const ok = await saveProgress(job.slug, job.heading)
    // ★ 写成功才回头拉一次 n/N：让服务端算，前端不维护第二套计数
    if (ok) load()
  }

  function isRead(slug) {
    return Object.prototype.hasOwnProperty.call(lessons.value, slug)
  }

  function readOf(collectionSlug) {
    const item = collections.value.find((c) => c.slug === collectionSlug)
    return item ? item.read : 0
  }

  function headingOf(slug) {
    return lessons.value[slug] ?? ''
  }

  // ★ 登录状态一变就同步：登录后立刻拉，登出立刻清。
  //   不清的话，换账号还能看到上一个人的勾（进度是账号级数据，不是浏览器级）。
  watch(
    () => user.isLoggedIn,
    (on) => (on ? load() : reset()),
    { immediate: true },
  )

  return { lessons, collections, load, reset, mark, isRead, readOf, headingOf }
})
