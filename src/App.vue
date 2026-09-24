<script setup>
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <div class="app">
    <header class="nav">
      <RouterLink to="/" class="brand">📝 我的博客</RouterLink>

      <nav class="links">
        <RouterLink to="/editor">写文章</RouterLink>
        <RouterLink to="/login">登录</RouterLink>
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
.links { display: flex; gap: 16px; }
.links a {
  font-size: 14px;
  color: #57606a;
  text-decoration: none;
}
.links a:hover { color: #3b82f6; }

/* ★ 当前所在页面的链接高亮（Vue Router 自动加的类名） */
.links a.router-link-active { color: #3b82f6; font-weight: 600; }

/* ② 内容区：宽度和居中由这里统一管 —— 第 0 部分 .page 的职责搬到了这里 */
.main {
  max-width: 760px;
  margin: 0 auto;
  padding: 0 16px 48px;
}
</style>