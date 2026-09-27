<script setup>
import { RouterLink } from 'vue-router'

defineProps({
  comment: {
    type: Object,
    required: true,
  },
  // ★ 由父组件判断「当前用户是不是这条评论的作者」
  //   —— 组件自己不做权限判断，它只负责显示
  canDelete: {
    type: Boolean,
    default: false,
  },
})

defineEmits(['delete'])
</script>

<template>
  <div class="comment">
    <div class="head">
      <RouterLink class="author" :to="`/profile/${comment.author.username}`">
        <img
          class="avatar"
          :src="comment.author.image || `https://i.pravatar.cc/100?u=${comment.author.username}`"
          :alt="comment.author.username"
        >
        <span>{{ comment.author.username }}</span>
      </RouterLink>

      <span class="date">{{ comment.createdAt.slice(0, 10) }}</span>

      <!-- ★ 只有 canDelete 为 true 才渲染删除按钮 -->
      <button v-if="canDelete" class="del" @click="$emit('delete', comment)">删除</button>
    </div>

    <p class="body">{{ comment.body }}</p>
  </div>
</template>

<style scoped>
.comment {
  padding: 12px 0;
  border-bottom: 1px solid #f1f3f5;
}

.head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #6b7280;
}

.author {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #1f2328;
  text-decoration: none;
}
.author:hover { color: #3b82f6; }

.avatar { width: 22px; height: 22px; border-radius: 50%; }

.date { margin-left: auto; }

.del {
  font-size: 12px;
  color: #9ca3af;
  background: none;
  border: none;
  padding: 0 0 0 8px;
  cursor: pointer;
}
.del:hover { color: #e0245e; }

/* ⚠️ 注意这里用的是 white-space: pre-wrap
   和文章正文一样 —— 用户可能写多行评论 */
.body {
  margin: 8px 0 0;
  font-size: 14px;
  line-height: 1.7;
  color: #1f2328;
  white-space: pre-wrap;
  word-break: break-word;   /* 长英文单词/URL 强制换行，避免撑破布局 */
}
</style>