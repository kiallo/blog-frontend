<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const email = ref('')
const password = ref('')
const error = ref('')

function handleSubmit() {
  error.value = ''

  // ★ 本地校验规则要和 FastAPI 后端一致！
  //   后端 UserInCreate.password 是 min_length=8，登录用的是 email 不是 username
  if (!email.value.includes('@')) {
    error.value = '请输入正确的邮箱'
    return
  }
  if (password.value.length < 8) {
    error.value = '密码至少 8 位'
    return
  }

  // 假登录（第 17 课换成真的发请求）
  userStore.login(email.value, password.value)

  // ★ 如果是从受保护页面被踢过来的，登录后跳回去；否则回首页
  const redirect = route.query.redirect || '/'
  router.push(redirect)
}
</script>

<template>
  <div class="login">
    <h1>登录</h1>
    <p class="hint">⚠️ 现在是假登录：随便填一个邮箱 + 8 位以上密码就行</p>

    <form @submit.prevent="handleSubmit">
      <label class="field">
        <span>邮箱</span>
        <input v-model="email" type="email" placeholder="you@example.com">
      </label>

      <label class="field">
        <span>密码</span>
        <input v-model="password" type="password" placeholder="至少 8 位">
      </label>

      <p class="error" v-if="error">{{ error }}</p>

      <button class="submit" type="submit">登录</button>
    </form>

    <p class="tip">
      提示：第 17 课这里会真的调用 <code>POST /api/users/login</code>
    </p>
  </div>
</template>

<style scoped>
.login { max-width: 360px; }
h1 { font-size: 22px; margin: 8px 0 4px; }
.hint { font-size: 12px; color: #9ca3af; margin: 0 0 20px; }

.field { display: block; margin-bottom: 14px; }
.field span { display: block; font-size: 13px; color: #57606a; margin-bottom: 4px; }
.field input {
  width: 100%; padding: 9px 12px; font-size: 14px;
  border: 1px solid #d0d7de; border-radius: 8px; outline: none;
}
.field input:focus { border-color: #3b82f6; }

.error { color: #e0245e; font-size: 13px; margin: 0 0 12px; }

.submit {
  width: 100%; padding: 10px; font-size: 14px; font-weight: 600;
  color: #fff; background: #3b82f6; border: none;
  border-radius: 8px; cursor: pointer;
}
.submit:hover { background: #2563eb; }

.tip { font-size: 12px; color: #9ca3af; margin-top: 16px; }
.tip code { background: #f1f3f5; padding: 1px 5px; border-radius: 4px; }
</style>