<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

// ★ 一个变量同时管「当前是登录还是注册」—— 两个表单长得像，没必要拆两个组件
const mode = ref('login')                 // 'login' | 'register'
const isRegister = computed(() => mode.value === 'register')

const username = ref('')
const email = ref('')
const password = ref('')

// 错误信息来自后端（比如"邮箱已被注册"、"密码至少 8 位"）
const error = ref('')

function switchMode() {
  mode.value = isRegister.value ? 'login' : 'register'
  error.value = ''                        // 切换时清掉旧错误，否则会看着莫名其妙
}

// 本地先挡一道，规则和后端保持一致（后端 UserInCreate：username>=3, password>=8）
// 好处：不用等一次网络往返就能提示
function validateLocally() {
  if (isRegister.value && username.value.trim().length < 3) {
    return '用户名至少 3 个字符'
  }
  if (!email.value.includes('@')) {
    return '请输入正确的邮箱'
  }
  if (password.value.length < 8) {
    return '密码至少 8 位'
  }
  return ''
}

async function handleSubmit() {
  error.value = ''

  const localError = validateLocally()
  if (localError) {
    error.value = localError
    return
  }

  try {
    if (isRegister.value) {
      await userStore.register({
        username: username.value.trim(),
        email: email.value.trim(),
        password: password.value,
      })
    } else {
      await userStore.login(email.value.trim(), password.value)
    }

    // ★ 登录/注册成功后：从哪来回哪去
    const redirect = route.query.redirect || '/'
    router.push(redirect)
  } catch (err) {
    // err.message 已经是 http.js 从 {"errors":{"body":[...]}} 里提出来的中文了
    error.value = err.message
  }
}
</script>

<template>
  <div class="auth">
    <h1>{{ isRegister ? '注册' : '登录' }}</h1>
    <p class="hint">
      {{ isRegister ? '注册成功后会自动登录' : '用邮箱登录（后端就是这么定的）' }}
    </p>

    <form @submit.prevent="handleSubmit">
      <label class="field" v-if="isRegister">
        <span>用户名</span>
        <input v-model="username" placeholder="至少 3 个字符" autocomplete="username">
      </label>

      <label class="field">
        <span>邮箱</span>
        <input v-model="email" type="email" placeholder="you@example.com" autocomplete="email">
      </label>

      <label class="field">
        <span>密码</span>
        <input
          v-model="password"
          type="password"
          placeholder="至少 8 位"
          autocomplete="current-password"
        >
      </label>

      <p class="error" v-if="error">{{ error }}</p>

      <button class="submit" type="submit" :disabled="userStore.loading">
        {{ userStore.loading ? '请稍候...' : (isRegister ? '注册并登录' : '登录') }}
      </button>
    </form>

    <p class="switch">
      {{ isRegister ? '已经有账号了？' : '还没有账号？' }}
      <button class="link-btn" type="button" @click="switchMode">
        {{ isRegister ? '去登录' : '去注册' }}
      </button>
    </p>
  </div>
</template>

<style scoped>
.auth { max-width: 360px; }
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
.submit:hover:not(:disabled) { background: #2563eb; }
.submit:disabled { opacity: 0.6; cursor: not-allowed; }

.switch { font-size: 13px; color: #57606a; margin-top: 16px; }
.link-btn {
  font-size: 13px; color: #3b82f6;
  background: none; border: none; padding: 0; cursor: pointer;
}
.link-btn:hover { text-decoration: underline; }
</style>