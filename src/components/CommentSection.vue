<script setup>
import { ref, computed } from 'vue'
import { RouterLink } from 'vue-router'

import CommentItem from '@/components/CommentItem.vue'
import { useComments } from '@/composables/useComments'
import { useUserStore } from '@/stores/user'

const props = defineProps({
  slug: { type: String, required: true },
})

const userStore = useUserStore()

// ★ 传「函数」而不是 props.slug —— 这样 slug 变了会自动重新加载
const { comments, loading, error, submitting, submit, remove } = useComments(
  () => props.slug,
)

// ===== 发表表单 =====
const draft = ref('')
const formError = ref('')

// 后端 CommentInCreate 的约束是 1～5000
const MAX_LENGTH = 5000

async function handleSubmit() {
  formError.value = ''

  const body = draft.value.trim()
  if (body === '') {
    formError.value = '评论不能为空'
    return
  }
  if (body.length > MAX_LENGTH) {
    formError.value = `评论最多 ${MAX_LENGTH} 字，当前 ${body.length} 字`
    return
  }

  try {
    await submit(body)
    draft.value = ''        // ★ 只有成功才清空 —— 失败时保留用户写的内容！
  } catch (err) {
    formError.value = err.message
  }
}

// ===== 删除 =====
async function handleDelete(comment) {
  if (!confirm('确定删除这条评论吗？')) return
  try {
    await remove(comment.id)
  } catch (err) {
    error.value = err.message
  }
}

// 判断某条评论是不是自己写的（决定显不显示删除按钮）
const isMine = (comment) =>
  userStore.isLoggedIn && comment.author.username === userStore.username

const remaining = computed(() => MAX_LENGTH - draft.value.length)
</script>

<template>
  <section class="comments">
    <h2 class="heading">评论（{{ comments.length }}）</h2>

    <!-- 发表区 -->
    <div class="form" v-if="userStore.isLoggedIn">
      <textarea
        v-model="draft"
        rows="3"
        placeholder="说点什么...（支持换行）"
        :maxlength="MAX_LENGTH"
      ></textarea>

      <div class="form-foot">
        <span class="counter" :class="{ over: remaining < 0 }">
          {{ remaining }}
        </span>
        <button class="submit" :disabled="submitting" @click="handleSubmit">
          {{ submitting ? '发表中...' : '发表评论' }}
        </button>
      </div>

      <p class="error" v-if="formError">{{ formError }}</p>
    </div>

    <!-- 未登录提示 -->
    <p class="hint" v-else>
      <RouterLink to="/login">登录</RouterLink> 后可以发表评论
    </p>

    <!-- 列表 -->
    <p class="hint" v-if="loading">评论加载中...</p>
    <p class="error" v-else-if="error">{{ error }}</p>

    <template v-else>
      <CommentItem
        v-for="c in comments"
        :key="c.id"
        :comment="c"
        :can-delete="isMine(c)"
        @delete="handleDelete"
      />

      <p class="hint" v-if="comments.length === 0">还没有评论，来说第一句吧</p>
    </template>
  </section>
</template>

<style scoped>
.comments {
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid #eef0f2;
}

.heading { font-size: 17px; margin: 0 0 16px; }

.form textarea {
  width: 100%;
  padding: 10px 12px;
  font-size: 14px;
  font-family: inherit;      /* ★ textarea 不继承字体，必须显式写 */
  line-height: 1.6;
  border: 1px solid #d0d7de;
  border-radius: 8px;
  outline: none;
  resize: vertical;
}
.form textarea:focus { border-color: #3b82f6; }

.form-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 8px;
}

.counter { font-size: 12px; color: #9ca3af; }
.counter.over { color: #e0245e; }

.submit {
  padding: 7px 16px;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  background: #3b82f6;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}
.submit:hover:not(:disabled) { background: #2563eb; }
.submit:disabled { opacity: 0.6; cursor: not-allowed; }

.hint { font-size: 13px; color: #9ca3af; margin: 16px 0 0; }
.hint a { color: #3b82f6; }
.error { font-size: 13px; color: #e0245e; margin: 8px 0 0; }
</style>