<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  items: { type: Array, default: () => [] },
})

// 当前节变了就通知父组件：第 06 课的学习进度靠这个信号上报
const emit = defineEmits(['change'])
const activeId = ref('')
const visible = new Set()
let observer = null

function jump(id) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function handle(entries) {
  for (const entry of entries) {
    if (entry.isIntersecting) visible.add(entry.target.id)
    else visible.delete(entry.target.id)
  }
  // 同时有多条命中时，取文档顺序里最靠前的那条
  const first = props.items.find((item) => visible.has(item.id))
  // 只在真的换了一节时才 emit，否则滚动一次会触发好几次
  if (first && first.id !== activeId.value) {
    activeId.value = first.id
    emit('change', first)
  }
}

function connect() {
  if (observer) observer.disconnect()
  visible.clear()
  activeId.value = ''
  if (!props.items.length) return

  // 把"可视区域"缩成顶部 80px ~ 视口下 30% 之间的一条带
  observer = new IntersectionObserver(handle, { rootMargin: '-80px 0px -70% 0px' })
  for (const item of props.items) {
    const el = document.getElementById(item.id)
    if (el) observer.observe(el)
  }
}

onMounted(connect)
// flush: 'post' = DOM 更新完再连，否则新标题还不在页面上
watch(() => props.items, connect, { flush: 'post' })
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <nav class="toc" aria-label="本课目录">
    <p class="toc-title">本课目录</p>
    <ul class="toc-list">
      <li
        v-for="item in items"
        :key="item.id"
        :class="['toc-item', { active: item.id === activeId }]"
      >
        <a :href="`#${item.id}`" @click.prevent="jump(item.id)">{{ item.text }}</a>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.toc {
  max-height: calc(100vh - 120px);
  overflow-y: auto;
  font-size: 13px;
}
.toc-title {
  margin: 0 0 8px;
  font-size: 12px;
  color: #9ca3af;
}
.toc-list {
  margin: 0;
  padding: 0;
  list-style: none;
  border-left: 1px solid #eef0f2;
}
.toc-item a {
  display: block;
  margin-left: -1px;
  padding: 4px 0 4px 10px;
  color: #6b7280;
  line-height: 1.5;
  text-decoration: none;
  border-left: 2px solid transparent;
}
.toc-item a:hover { color: #3b82f6; }
.toc-item.active a {
  color: #3b82f6;
  font-weight: 600;
  border-left-color: #3b82f6;
}
</style>