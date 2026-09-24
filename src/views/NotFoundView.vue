<script setup>
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="notfound">
    <p class="code">404</p>
    <p>这个地址不存在</p>
    <RouterLink class="back" to="/">← 回首页</RouterLink>
  </div>
</template>

<style scoped>
.notfound { text-align: center; padding: 80px 0; color: #6b7280; }
.code { font-size: 48px; margin: 0 0 8px; }
.back { color: #3b82f6; text-decoration: none; font-size: 14px; }
.back:hover { text-decoration: underline; }
</style>