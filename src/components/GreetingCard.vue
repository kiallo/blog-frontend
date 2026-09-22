<script setup>
const props = defineProps({
  username: { type: String, required: true },
  articleCount: { type: Number, default: 0 },
})

// ★ 声明这个组件会抛出哪些事件（不声明也能用，但声明了更规范、有文档价值）
const emit = defineEmits(['rename'])

function handleClick() {
  // ★ 触发事件，把新名字作为参数带上去
  emit('rename', props.username + '-新')
}
</script>

<template>
  <div class="card">
    <p>你好，{{ username }}</p>
    <p>你写了 {{ articleCount }} 篇文章</p>
    <button @click="handleClick">改个名字</button>
  </div>
</template>

<style scoped>
.card { padding: 12px; border: 1px solid #e3e5e8; border-radius: 8px; }
</style>