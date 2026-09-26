<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import { useArticleStore } from '@/stores/article'      

const props = defineProps({
  slug: { type: String, required: true },
})

const articleStore = useArticleStore()

// ★ 改成从 store 里找 —— 这样首页收藏/新发布的文章，详情页也能看到
const article = computed(() => articleStore.findBySlug(props.slug))
</script>

<template>
  <!-- 找到了：显示正文 -->
  <article class="detail" v-if="article">
    <div class="meta">
      <img class="avatar" :src="article.author.image" :alt="article.author.username">
      <span>{{ article.author.username }}</span>
      <span class="date">{{ article.createdAt.slice(0, 10) }}</span>
    </div>

    <h1 class="title">{{ article.title }}</h1>
    <p class="desc">{{ article.description }}</p>

    <!-- ★ white-space: pre-wrap 保留 body 里的换行（见下方样式） -->
    <div class="body">{{ article.body }}</div>

    <div class="foot">
      <span class="tag" v-for="t in article.tagList" :key="t">{{ t }}</span>
      <button
        class="fav"
        :class="{ favorited: article.favorited }"
        @click="articleStore.toggleFavorite(article.slug)"
      >
        ♥ {{ article.favoritesCount }}
      </button>
    </div>

    <RouterLink class="back" to="/">← 返回首页</RouterLink>
  </article>

  <!-- 没找到：给出提示而不是白屏 -->
  <div class="notfound" v-else>
    <p>😕 找不到 slug 为「{{ slug }}」的文章</p>
    <RouterLink class="back" to="/">← 返回首页</RouterLink>
  </div>
</template>

<style scoped>
.meta { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #6b7280; }
.avatar { width: 28px; height: 28px; border-radius: 50%; }
.date { margin-left: auto; }
.title { margin: 12px 0 8px; font-size: 26px; line-height: 1.35; }
.desc { margin: 0 0 20px; font-size: 15px; color: #57606a; }

.body {
  font-size: 15px;
  line-height: 1.8;
  white-space: pre-wrap;
  color: #1f2328;
}

.foot {
  display: flex; align-items: center; gap: 6px;
  margin: 24px 0; padding-top: 16px; border-top: 1px solid #eef0f2;
}
.tag {
  font-size: 12px; padding: 2px 8px; border: 1px solid #d0d7de;
  border-radius: 999px; color: #57606a;
}
.fav {
  margin-left: auto;
  font-size: 13px;
  background: none;
  border: 1px solid #d0d7de;
  border-radius: 999px;
  padding: 4px 12px;
  color: #9ca3af;
  cursor: pointer;
}
.fav:hover { border-color: #e0245e; color: #e0245e; }
.fav.favorited {
  background: #e0245e; border-color: #e0245e; color: #fff; font-weight: 600;
}

.back { font-size: 14px; color: #3b82f6; text-decoration: none; }
.back:hover { text-decoration: underline; }
.notfound { padding: 48px 0; color: #6b7280; }
</style>