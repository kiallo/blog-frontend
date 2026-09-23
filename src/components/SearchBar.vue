<script setup>
// ★ 一行搞定：定义一个「可以双向绑定」的 prop
// 它自动帮你做了三件事：
//   ① 声明 modelValue prop
//   ② 声明 update:modelValue 事件
//   ③ 返回一个可读可写的 ref，改它 = 通知父组件改
const keyword = defineModel({
  type: String,
  default: '',
})
</script>

<template>
  <input
    class="search"
    v-model="keyword"
    placeholder="🔍 搜索文章标题或摘要..."
  >
</template>

<style scoped>
.search {
  width: 100%; padding: 10px 14px; font-size: 14px;
  border: 1px solid #d0d7de; border-radius: 8px; outline: none;
}
.search:focus { border-color: #3b82f6; }
</style>