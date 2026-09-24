<script setup>
defineProps({
  slug: { type: String, default: '' },
})
</script>

<template>
  <div class="detail">
    <h1>文章详情（占位）</h1>
    <p>slug = {{ slug }}</p>
  </div>
</template>