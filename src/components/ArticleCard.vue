<script setup>
import { RouterLink } from 'vue-router'
// ★ 卡片需要的外部数据，全部通过 props 传进来
const props = defineProps({
  article: {
    type: Object,
    required: true,          // 没有文章数据，这张卡片就没意义
  },
  activeTag: {
    type: String,
    default: '',             // 当前选中的标签，用来决定哪个 tag 高亮
  },
})

// ★ 卡片自己产生的两个动作，通知外面
const emit = defineEmits(['toggle-favorite', 'toggle-tag'])

function handleFavorite() {
  // 把「哪篇文章」一起抛出去 —— 注意是 emit，不是直接改！
  emit('toggle-favorite', props.article.slug)
}

function handleTag(tag) {
  emit('toggle-tag', tag)
}
</script>

<template>
  <article class="card">
    <div class="card-head">
      <!-- ★ 作者区整体变成链接，点头像或用户名都能进主页 -->
      <RouterLink class="author" :to="`/profile/${article.author.username}`">
        <!-- ★ image 可能是 null（新用户没头像）→ prawatar 兜底 -->
        <img
          class="avatar"
          :src="article.author.image || `https://i.pravatar.cc/100?u=${article.author.username}`"
          :alt="article.author.username"
        >
        <span>{{ article.author.username }}</span>
      </RouterLink>
      <span class="date">{{ article.createdAt.slice(0, 10) }}</span>
    </div>

    <RouterLink class="title" :to="`/article/${article.slug}`">
  {{ article.title }}
</RouterLink>
    <p class="desc">{{ article.description }}</p>

    <div class="card-foot">
      <span class="tags">
        <span
          class="tag"
          v-for="t in article.tagList"
          :key="t"
          :class="{ active: activeTag === t }"
          @click="handleTag(t)"
        >
          {{ t }}
        </span>
      </span>
      <button
        class="fav-btn"
        :class="{ favorited: article.favorited }"
        @click="handleFavorite"
      >
        ♥ {{ article.favoritesCount }}
      </button>
    </div>
  </article>
</template>

<style scoped>
.card { background: #fff; border: 1px solid #e3e5e8; border-radius: 8px; padding: 16px; }
.card-head { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #6b7280; }
.author {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #6b7280;
  text-decoration: none;
}
.author:hover { color: #3b82f6; }
.avatar { width: 24px; height: 24px; border-radius: 50%; }
.date { margin-left: auto; }
.title {
  display: block;              /* a 是行内元素，改成块级才能正确占一行 */
  margin: 10px 0 6px;
  font-size: 18px;
  color: #1f2328;              /* 去掉默认的蓝色 */
  text-decoration: none;       /* 去掉下划线 */
}
.title:hover { color: #3b82f6; }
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
</style>