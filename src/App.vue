<script setup>
import { onMounted } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

// ★ 应用启动时，如果本地存了 Token，就去后端验一下还有没有效
//   放在 App.vue（根组件）里是因为它只执行一次，
//   放 HomeView 里的话每次回首页都会多一次请求
onMounted(() => {
  userStore.restoreSession()
})
</script>

<template>
  <div class="app">
    <header class="nav">
      <RouterLink to="/" class="brand">📝 我的博客</RouterLink>

      <nav class="links">
        <!-- 第 08 课：公网只读站——问答和写文章都是登录后才能用的能力 -->
        <template v-if="userStore.isLoggedIn">
          <RouterLink to="/ask">问知识库</RouterLink>
          <RouterLink to="/editor">写文章</RouterLink>
        </template>

        <!-- ★ 已登录：头像 + 用户名（点进去是自己的主页）+ 登出 -->
        <template v-if="userStore.isLoggedIn">
          <RouterLink class="who" :to="`/profile/${userStore.username}`">
            <img
              class="who-avatar"
              :src="userStore.currentUser.image || `https://i.pravatar.cc/100?u=${userStore.username}`"
              alt=""
            >
            {{ userStore.username }}
          </RouterLink>
          <button class="link-btn" @click="userStore.logout()">登出</button>
        </template>

        <!-- ★ 未登录：显示登录链接 -->
        <RouterLink v-else to="/login">登录</RouterLink>
      </nav>
    </header>

    <main class="main">
      <!-- ★ 页面组件渲染在这里 -->
      <RouterView />
    </main>
  </div>
</template>


<style scoped>
.app { min-height: 100vh; }

/* ① 顶部导航栏 */
.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  /* ★ 允许换行：窄屏（手机）上"问知识库 / 写文章 / 登录"三个链接 +
     品牌名一行放不下，不换行会挤出横向滚动条 */
  flex-wrap: wrap;
  gap: 8px;
  max-width: 760px;
  margin: 0 auto;
  padding: 16px 16px 12px;
}
.brand {
  font-size: 20px;
  font-weight: 600;
  color: #1f2328;
  text-decoration: none;
}
.brand.router-link-exact-active { color: #3b82f6; }
.links {
  display: flex;
  gap: 16px;
  /* ★ 链接自身不许被折断（"问知识库"不能变成两行），挤就整体换行 */
  flex-wrap: wrap;
  justify-content: flex-end;
  margin-left: auto;
}
.links a {
  font-size: 14px;
  color: #57606a;
  text-decoration: none;
  white-space: nowrap;
}
.links a:hover { color: #3b82f6; }

.who {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: #1f2328;
  text-decoration: none; 
}
.who:hover { color: #3b82f6; }

.link-btn {
  font-size: 14px;
  color: #57606a;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
}
.link-btn:hover { color: #3b82f6; }

/* ★ 当前所在页面的链接高亮（Vue Router 自动加的类名） */
.links a.router-link-active { color: #3b82f6; font-weight: 600; }

/* ② 内容区：宽度和居中由这里统一管 —— 第 0 部分 .page 的职责搬到了这里 */
.main {
  max-width: 760px;
  margin: 0 auto;
  padding: 0 16px 48px;
}
.main:has(.detail) {
  max-width: 1120px;
}

/* 阅读页要放三栏（目录 + 正文 + 问答面板），1120 装不下；匿名只读没有面板，保持 1120 */
@media (min-width: 1280px) {
  .main:has(.detail.with-aside) {
    max-width: 1440px;
  }
}

/* ★ 手机：品牌名小一号，链接间距收紧，靠换行而不是挤压来容纳 */
@media (max-width: 480px) {
  .nav { padding: 12px 12px 8px; gap: 6px; }
  .brand { font-size: 17px; }
  .links { gap: 12px; }
  .main { padding: 0 12px 40px; }
}
</style>