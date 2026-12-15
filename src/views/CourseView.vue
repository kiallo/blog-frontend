<script setup>
import { lessonLabel } from '@/utils/lesson'
import { computed, onMounted, ref } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { useProgressStore } from '@/stores/progress'
import { useUserStore } from '@/stores/user'

import { fetchCollection } from '@/api/collections'

const route = useRoute()

const progress = useProgressStore()
const user = useUserStore()

// 这个系列已读几篇。数字是后端 group by 算的，前端不维护第二套计数
const readCount = computed(() => progress.readOf(route.params.slug))

// 拼成一句话放 script 里，模板行就不会超 100 列
const progressText = computed(() => {
  if (!collection.value || !user.isLoggedIn) return ''
  return `· 已读 ${readCount.value} / ${collection.value.lessonCount}`
})

// 已读的课行首加勾，未读不加
function lessonText(item) {
  return (progress.isRead(item.slug) ? '✓ ' : '') + lessonLabel(item)
}

const collection = ref(null)
const lessons = ref([])
const loading = ref(false)
const error = ref('')


async function load(slug) {
  loading.value = true
  error.value = ''
  try {
    const data = await fetchCollection(slug)
    collection.value = data.collection
    lessons.value = data.lessons
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(() => load(route.params.slug))
</script>

<template>
  <div class="course">
    <p v-if="loading" class="status">加载中...</p>
    <p v-else-if="error" class="status error">{{ error }}</p>

    <template v-else-if="collection">
      <header class="head">
        <h1>{{ collection.title }}</h1>
        <p class="intro">{{ collection.intro }}</p>
        <p class="count">
          共 {{ collection.lessonCount }} 篇
          <span v-if="progressText">{{ progressText }}</span>
        </p>
      </header>

      <ol class="lessons">
        <li v-for="item in lessons" :key="item.slug" class="lesson">
          <RouterLink :to="`/article/${item.slug}`" class="row">
            <span class="no">{{ lessonText(item) }}</span>
            <span class="ttl">{{ item.title }}</span>
          </RouterLink>
          <p class="desc">{{ item.description }}</p>
        </li>
      </ol>
    </template>
  </div>
</template>

<style scoped>
.status { font-size: 13px; color: #9ca3af; }
.status.error { color: #e0245e; }

.head h1 { font-size: 22px; margin: 8px 0 6px; color: #1f2328; }
.intro { font-size: 14px; color: #4b5563; margin: 0 0 6px; }
.count { font-size: 12px; color: #9ca3af; margin: 0 0 16px; }

.lessons { list-style: none; padding: 0; margin: 0; }
.lesson { padding: 10px 0; border-bottom: 1px solid #eef0f2; }
.row {
  display: flex;
  gap: 12px;
  align-items: baseline;
  text-decoration: none;
  color: #1f2328;
}
.row:hover .ttl { color: #3b82f6; }
.no {
  flex: none;
  min-width: 64px;
  font-size: 12px;
  color: #6b7280;
}
.ttl { font-size: 15px; }
.desc {
  margin: 4px 0 0 76px;
  font-size: 12px;
  color: #9ca3af;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>