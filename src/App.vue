<script setup>
import { ref, computed } from 'vue'
import { articles as rawArticles, tags } from './mock/articles'
import GreetingCard from '@/components/GreetingCard.vue'
import ArticleCard from '@/components/ArticleCard.vue' 

// ===== 状态 =====
const articles = ref(rawArticles)      // ⚠️ 必须包 ref，否则改它页面不会更新
const keyword = ref('')                // 搜索关键词
const activeTag = ref('')              // 当前标签（'' = 全部）
const name = ref('kaillo')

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

function onRename(newName) {
  console.log('子组件要求改名：', newName)
  name.value = newName             // ★ 改数据的永远是「拥有这个数据」的组件
}
</script>

<template>
  <div class="page">
    <h1>📝 我的博客</h1>

    <input class="search" v-model="keyword" placeholder="🔍 搜索文章标题或摘要...">

    <!-- ★ 像用 HTML 标签一样用组件 -->
    <GreetingCard
      :username="name"
      :article-count="6"
      @rename="onRename"
    />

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
      <ArticleCard
        v-for="a in filteredArticles"
        :key="a.slug"
        :article="a"
        :active-tag="activeTag"
        @toggle-favorite="toggleFavorite"
        @toggle-tag="toggleTag"
      />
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
.empty { text-align: center; padding: 48px 0; color: #9ca3af; font-size: 14px; }
</style>
