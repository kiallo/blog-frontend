<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'

import { useArticleStore } from '@/stores/article'

const router = useRouter()
const articleStore = useArticleStore()

const title = ref('')
const description = ref('')
const body = ref('')
const tagInput = ref('')
const error = ref('')
const submitting = ref(false)

// 把 "FastAPI, Redis" 这样的输入切成数组并去掉空项
const tagList = computed(() =>
  tagInput.value
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t !== ''),
)

async function handleSubmit() {
  error.value = ''

  if (title.value.trim() === '') {
    error.value = '标题不能为空'
    return
  }
  if (description.value.trim() === '') {
    error.value = '摘要不能为空'
    return
  }

  submitting.value = true
  try {
    // ★ 走真接口。文章的 author 由后端从 Token 里取（不给前端伪造的机会）
    const article = await articleStore.publish({
      title: title.value.trim(),
      description: description.value.trim(),
      body: body.value.trim(),
      tagList: tagList.value,
    })

    // 发布成功 → 跳到这篇新文章的详情页
    // 注意：slug 是后端生成的（python-slugify 会把中文转成拼音）
    router.push(`/article/${article.slug}`)
  } catch (err) {
    // 会走到这里的典型情况：
    //   - 401（没登录 / token 过期）→ 其实 http.js 已经跳登录页了，不会到这
    //   - slug 已存在（后端返回 400 "文章已存在"）
    //   - 网络问题
    error.value = err.message
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="editor">
    <h1>写文章</h1>

    <form @submit.prevent="handleSubmit">
      <label class="field">
        <span>标题</span>
        <input v-model="title" placeholder="给文章起个标题">
      </label>

      <label class="field">
        <span>摘要</span>
        <input v-model="description" placeholder="一句话说清这篇讲什么">
      </label>

      <label class="field">
        <span>正文</span>
        <textarea v-model="body" rows="10" placeholder="支持换行，随便写"></textarea>
      </label>

      <label class="field">
        <span>标签（用英文逗号分隔）</span>
        <input v-model="tagInput" placeholder="FastAPI, Redis">
        <small class="preview" v-if="tagList.length">
          解析出 {{ tagList.length }} 个标签：{{ tagList.join(' / ') }}
        </small>
      </label>

      <p class="error" v-if="error">{{ error }}</p>

      <button class="submit" type="submit" :disabled="submitting">
        {{ submitting ? '发布中...' : '发布文章' }}
      </button>
    </form>
  </div>
</template>

<style scoped>
h1 { font-size: 22px; margin: 8px 0 20px; }

.field { display: block; margin-bottom: 14px; }
.field span { display: block; font-size: 13px; color: #57606a; margin-bottom: 4px; }
.field input,
.field textarea {
  width: 100%; padding: 9px 12px; font-size: 14px;
  border: 1px solid #d0d7de; border-radius: 8px; outline: none;
  font-family: inherit;              /* ★ textarea 不会自动继承字体，必须显式写 */
  resize: vertical;                  /* 只允许上下拖动改变高度 */
}
.field input:focus,
.field textarea:focus { border-color: #3b82f6; }

.preview { display: block; margin-top: 4px; font-size: 12px; color: #9ca3af; }

.error { color: #e0245e; font-size: 13px; margin: 0 0 12px; }

.submit {
  padding: 10px 24px; font-size: 14px; font-weight: 600;
  color: #fff; background: #3b82f6; border: none;
  border-radius: 8px; cursor: pointer;
}
.submit:hover { background: #2563eb; }
.submit:hover:not(:disabled) { background: #2563eb; }
.submit:disabled { opacity: 0.6; cursor: not-allowed; }
</style>