<script setup>
defineProps({
  title: { type: String, default: '' },
})
</script>

<template>
  <div class="card">
    <!-- ① 具名插槽：name="header" -->
    <div class="header">
      <slot name="header">
        <!-- 没填 header 时，退化成显示 title prop -->
        <h3>{{ title }}</h3>
      </slot>
    </div>

    <!-- ② 默认插槽（name="default" 可以省略不写） -->
    <div class="body">
      <slot>暂无内容</slot>
    </div>

    <!-- ③ 底部插槽 -->
    <div class="footer">
      <slot name="footer" />
    </div>
  </div>
</template>

<style scoped>
.card { background: #fff; border: 1px solid #e3e5e8; border-radius: 8px; padding: 16px; }
.header { border-bottom: 1px solid #eef0f2; padding-bottom: 8px; margin-bottom: 8px; }
.footer { border-top: 1px solid #eef0f2; padding-top: 8px; margin-top: 8px; }
</style>