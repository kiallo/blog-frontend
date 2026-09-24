import { createRouter, createWebHistory } from 'vue-router'

// ① 引入页面组件
import HomeView from '@/views/HomeView.vue'
import ArticleDetailView from '@/views/ArticleDetailView.vue'
import LoginView from '@/views/LoginView.vue'
import EditorView from '@/views/EditorView.vue'
import NotFoundView from '@/views/NotFoundView.vue'

// ② 路由表：地址 → 组件 的映射
const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeView,
  },
  {
    // ⚠️ :slug 是「动态段」—— 表示这里可以是任意字符串
    path: '/article/:slug',
    name: 'article-detail',
    component: ArticleDetailView,
    // ★ props: true 把路由参数当成 prop 传给组件（第 3 部分细讲）
    props: true,
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView,
  },
  {
    path: '/editor',
    name: 'editor',
    component: EditorView,
    // ★ meta 可以挂任意自定义数据，第 5 部分的路由守卫会读它
    meta: { requiresAuth: true },
  },
  {
    // ⚠️ 通配路由，必须放最后 —— 它匹配「上面都没匹配上」的所有路径
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: NotFoundView,
  },
]


// ③ 创建路由实例
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,

  // ④ 每次切换页面回到顶部（类似浏览器原生行为）
  scrollBehavior(to, from, savedPosition) {
    // savedPosition 是「用户按后退时的历史滚动位置」，优先用它
    return savedPosition || { top: 0 }
  },
})

export default router