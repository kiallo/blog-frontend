<script setup>
// 不需要 props —— 提示文案通过插槽传，更灵活
defineEmits(['reset'])
</script>

<template>
  <div class="empty">
    <!-- ★ 默认插槽 + 后备内容：调用方不填就显示这句 -->
    <slot>😶 没有找到匹配的文章</slot>

    <button class="tag-btn" @click="$emit('reset')">
      <slot name="action">清空筛选条件</slot>
    </button>
  </div>
</template>

<style scoped>
.empty {
  text-align: center;
  padding: 48px 0;
  color: #9ca3af;
  font-size: 14px;
}
/* ★ 这个按钮的样式跟着 EmptyState 一起搬过来了 —— 解决上一步的遗留问题 */
.tag-btn {
  font-size: 13px; padding: 4px 12px; border: 1px solid #d0d7de;
  border-radius: 999px; background: #fff; color: #57606a; cursor: pointer;
}
.tag-btn:hover { border-color: #3b82f6; color: #3b82f6; }
</style>