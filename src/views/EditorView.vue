<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'

import { useArticleStore } from '@/stores/article'
import { useUserStore } from '@/stores/user'
import { fetchArticle, updateArticle } from '@/api/articles'

const props = defineProps({
  // ★ 来自路由 /editor/:slug? + props: true
  //    新建模式时是 undefined
  slug: { type: String, default: '' },
})

const router = useRouter()
const articleStore = useArticleStore()
const userStore = useUserStore()

// ===== 模式 =====
const isEdit = computed(() => props.slug !== '')

// ===== 表单状态 =====
const title = ref('')
const description = ref('')
const body = ref('')
const tagInput = ref('')
const error = ref('')
const submitting = ref(false)

// 编辑模式专用
const loadingArticle = ref(false)
const originalSlug = ref('')          // 保存原始 slug（PUT 要用它）
const authorUsername = ref('')

// 把 "FastAPI, Redis" 这样的输入切成数组并去掉空项
const tagList = computed(() =>
  tagInput.value
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t !== ''),
)

// ===== 编辑模式：进页面时把原文填进表单 =====
watch(
  () => props.slug,
  async (slug) => {
    if (!slug) {
      // 切回新建模式（少见，但切换路由时可能发生）：清空表单
      title.value = ''
      description.value = ''
      body.value = ''
      tagInput.value = ''
      originalSlug.value = ''
      authorUsername.value = ''
      return
    }

    loadingArticle.value = true
    error.value = ''
    try {
      // ★ 这里【故意直接用 api 函数】，不走 article store ——
      //   因为编辑用的是"一次性拉取"，不该污染详情页的 currentArticle
      const article = await fetchArticle(slug)
      title.value = article.title
      description.value = article.description
      body.value = article.body
      tagInput.value = article.tagList.join(', ')
      originalSlug.value = article.slug
      authorUsername.value = article.author.username
    } catch (err) {
      error.value = err.message
    } finally {
      loadingArticle.value = false
    }
  },
  { immediate: true },
)

// 本地判断：只有作者本人能编辑
const notAuthor = computed(
  () => isEdit.value && authorUsername.value !== '' && authorUsername.value !== userStore.username,
)

// ===== 提交 =====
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
  if (notAuthor.value) {
    error.value = '你只能编辑自己写的文章'
    return
  }

  submitting.value = true
  try {
    if (isEdit.value) {
      // ⚠️⚠️ 注意这里【没有传 tagList】！
      //    后端 ArticleInUpdate 里没有 tagList 字段，
      //    传了也会被 Pydantic 静默忽略 —— 不如不传，免得你以为改了
      const article = await updateArticle(originalSlug.value, {
        title: title.value.trim(),
        description: description.value.trim(),
        body: body.value.trim(),
      })

      // ⚠️ 用【响应里返回的 slug】跳转！
      //    因为后端会按新标题重算 slug（get_slug_for_article）
      router.push(`/article/${article.slug}`)
    } else {
      const article = await articleStore.publish({
        title: title.value.trim(),
        description: description.value.trim(),
        body: body.value.trim(),
        tagList: tagList.value,
      })
      router.push(`/article/${article.slug}`)
    }
  } catch (err) {
    error.value = err.message
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="editor">
    <h1>{{ isEdit ? '编辑文章' : '写文章' }}</h1>

    <p class="hint" v-if="loadingArticle">正在加载原文...</p>

    <form @submit.prevent="handleSubmit" v-else>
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
        <input
          v-model="tagInput"
          placeholder="FastAPI, Redis"
          :disabled="isEdit"
        >
        <small class="preview" v-if="!isEdit && tagList.length">
          解析出 {{ tagList.length }} 个标签：{{ tagList.join(' / ') }}
        </small>
        <!-- ★ 编辑模式下标签不能改 —— 把原因告诉用户，别让他对着灰色输入框发懵 -->
        <small class="preview" v-if="isEdit">
          ⚠️ 后端暂不支持修改标签（<code>ArticleInUpdate</code> 里没有 <code>tagList</code> 字段），
          所以编辑模式下标签是只读的
        </small>
      </label>

      <p class="error" v-if="error">{{ error }}</p>

      <button class="submit" type="submit" :disabled="submitting || notAuthor">
        {{ submitting ? '保存中...' : (isEdit ? '保存修改' : '发布文章') }}
      </button>
    </form>
  </div>
</template>

<style scoped>
h1 { font-size: 22px; margin: 8px 0 20px; }
.hint { font-size: 13px; color: #9ca3af; }

.field { display: block; margin-bottom: 14px; }
.field span { display: block; font-size: 13px; color: #57606a; margin-bottom: 4px; }
.field input,
.field textarea {
  width: 100%; padding: 9px 12px; font-size: 14px;
  border: 1px solid #d0d7de; border-radius: 8px; outline: none;
  font-family: inherit;
  resize: vertical;
}
.field input:focus,
.field textarea:focus { border-color: #3b82f6; }

/* ★ 禁用状态的输入框要有明显视觉差异，否则用户会一直点它 */
.field input:disabled {
  background: #f6f8fa;
  color: #8c959f;
  cursor: not-allowed;
}

.preview { display: block; margin-top: 4px; font-size: 12px; color: #9ca3af; line-height: 1.6; }
.preview code { background: #f1f3f5; padding: 1px 4px; border-radius: 3px; }

.error { color: #e0245e; font-size: 13px; margin: 0 0 12px; }

.submit {
  padding: 10px 24px; font-size: 14px; font-weight: 600;
  color: #fff; background: #3b82f6; border: none;
  border-radius: 8px; cursor: pointer;
}
.submit:hover:not(:disabled) { background: #2563eb; }
.submit:disabled { opacity: 0.6; cursor: not-allowed; }
</style>