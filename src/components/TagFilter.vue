<script setup>
// ★ 选中的标签用 v-model 双向绑定（父组件传进来，改了也通知父组件）
const activeTag = defineModel({
  type: String,
  default: '',
})

// ★ 标签列表是「只读」的，用普通 prop 传
defineProps({
  tags: {
    type: Array,
    default: () => [],
  },
})
</script>

<template>
  <div class="tag-bar">
    <button
      class="tag-btn"
      :class="{ active: activeTag === '' }"
      @click="activeTag = ''"
    >
      全部
    </button>

    <!-- ★ 原来在 App.vue 里的 toggleTag 逻辑，现在跟着数据一起搬进来了 -->
    <button
      class="tag-btn"
      v-for="t in tags"
      :key="t"
      :class="{ active: activeTag === t }"
      @click="activeTag = activeTag === t ? '' : t"
    >
      {{ t }}
    </button>
  </div>
</template>

<style scoped>
.tag-bar { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0; }
.tag-btn {
  font-size: 13px; padding: 4px 12px; border: 1px solid #d0d7de;
  border-radius: 999px; background: #fff; color: #57606a; cursor: pointer;
}
.tag-btn:hover { border-color: #3b82f6; color: #3b82f6; }
.tag-btn.active { background: #3b82f6; border-color: #3b82f6; color: #fff; }
</style>