<script setup>
import ArticleCard from '@/components/ArticleCard.vue'

const props = defineProps({
  articles: {
    type: Array,
    required: true,
  },
  activeTag: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['toggle-favorite', 'toggle-tag'])

// ⚠️ 看下面模板里的注释：这里不是"转发事件"，是"重新抛出"
</script>

<template>
  <div class="list">
    <ArticleCard
      v-for="a in articles"
      :key="a.slug"
      :article="a"
      :active-tag="activeTag"
      @toggle-favorite="emit('toggle-favorite', $event)"
      @toggle-tag="emit('toggle-tag', $event)"
    />
  </div>
</template>

<style scoped>
.list { display: flex; flex-direction: column; gap: 12px; }
</style>