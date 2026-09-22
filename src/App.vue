<script setup>
import { ref, computed } from 'vue'
import { articles as rawArticles, tags } from './mock/articles'

// ===== 状态 =====
const articles = ref(rawArticles)      // ⚠️ 必须包 ref，否则改它页面不会更新
const keyword = ref('')                // 搜索关键词
const activeTag = ref('')              // 当前标签（'' = 全部）

// ===== 计算属性 =====
const filteredArticles = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  const tag = activeTag.value

  return articles.value.filter((a) => {
    const matchTag = tag === '' || a.tagList.includes(tag)
    const matchKeyword =
      kw === '' ||
      a.title.toLowerCase().includes(kw) ||
      a.description.toLowerCase().includes(kw)
    return matchTag && matchKeyword
  })
})


// ===== 方法 =====
function toggleTag(tag) {
  activeTag.value = activeTag.value === tag ? '' : tag
}

function toggleFavorite(article) {
  article.favorited = !article.favorited
  article.favoritesCount += article.favorited ? 1 : -1
}

function resetFilters() {
  keyword.value = ''
  activeTag.value = ''
}
</script>

<template>
  <div class="page">
    <h1>📝 我的博客</h1>

    <input class="search" v-model="keyword" placeholder="🔍 搜索文章标题或摘要...">

    <div class="tag-bar">
      <button class="tag-btn" :class="{ active: activeTag === '' }" @click="activeTag = ''">
        全部
      </button>
      <button
        class="tag-btn"
        v-for="t in tags"
        :key="t"
        :class="{ active: activeTag === t }"
        @click="toggleTag(t)"
      >
        {{ t }}
      </button>
    </div>

    <p class="count">共 {{ filteredArticles.length }} 篇</p>

    <div class="list" v-if="filteredArticles.length > 0">
      <article class="card" v-for="a in filteredArticles" :key="a.slug">
        <div class="card-head">
          <img class="avatar" :src="a.author.image" :alt="a.author.username">
          <span>{{ a.author.username }}</span>
          <span class="date">{{ a.createdAt.slice(0, 10) }}</span>
        </div>

        <h2 class="title">{{ a.title }}</h2>
        <p class="desc">{{ a.description }}</p>

        <div class="card-foot">
          <span class="tags">
            <span
              class="tag"
              v-for="t in a.tagList"
              :key="t"
              :class="{ active: activeTag === t }"
              @click="toggleTag(t)"
            >
              {{ t }}
            </span>
          </span>
          <button
            class="fav-btn"
            :class="{ favorited: a.favorited }"
            @click="toggleFavorite(a)"
          >
            ♥ {{ a.favoritesCount }}
          </button>
        </div>
      </article>
    </div>

    <div class="empty" v-else>
      <p>😶 没有找到匹配的文章</p>
      <button class="tag-btn" @click="resetFilters">清空筛选条件</button>
    </div>
  </div>
</template>

<style scoped>
.page { max-width: 760px; margin: 0 auto; padding: 24px 16px; }
.search {
  width: 100%; padding: 10px 14px; font-size: 14px;
  border: 1px solid #d0d7de; border-radius: 8px; outline: none;
}
.search:focus { border-color: #3b82f6; }
.tag-bar { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0; }
.tag-btn {
  font-size: 13px; padding: 4px 12px; border: 1px solid #d0d7de;
  border-radius: 999px; background: #fff; color: #57606a; cursor: pointer;
}
.tag-btn:hover { border-color: #3b82f6; color: #3b82f6; }
.tag-btn.active { background: #3b82f6; border-color: #3b82f6; color: #fff; }
.count { font-size: 12px; color: #9ca3af; margin: 0 0 12px; }
.list { display: flex; flex-direction: column; gap: 12px; }
.card { background: #fff; border: 1px solid #e3e5e8; border-radius: 8px; padding: 16px; }
.card-head { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #6b7280; }
.avatar { width: 24px; height: 24px; border-radius: 50%; }
.date { margin-left: auto; }
.title { margin: 10px 0 6px; font-size: 18px; }
.desc { margin: 0 0 12px; font-size: 14px; color: #57606a; line-height: 1.6; }
.card-foot { display: flex; align-items: center; justify-content: space-between; }
.tags { display: flex; gap: 6px; }
.tag {
  font-size: 12px; padding: 2px 8px; border: 1px solid #d0d7de;
  border-radius: 999px; color: #57606a; cursor: pointer;
}
.tag.active { background: #3b82f6; border-color: #3b82f6; color: #fff; }
.fav-btn {
  font-size: 13px; background: none; border: 1px solid #d0d7de;
  border-radius: 999px; padding: 4px 12px; color: #9ca3af; cursor: pointer;
}
.fav-btn:hover { border-color: #e0245e; color: #e0245e; }
.fav-btn.favorited {
  background: #e0245e; border-color: #e0245e; color: #fff; font-weight: 600;
}
.empty { text-align: center; padding: 48px 0; color: #9ca3af; font-size: 14px; }
</style>
