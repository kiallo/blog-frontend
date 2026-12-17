import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'  

// ② 路由表：地址 → 组件 的映射
// 改成这样：把「静态 import」换成「动态 import 函数」
const routes = [
  { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },
  {
    path: '/article/:slug',
    name: 'article-detail',
    component: () => import('@/views/ArticleDetailView.vue'),
    props: true,
  },
  {
    // ★ 系列课表：/c/rag、/c/fullstack
    //   :slug 是系列名，不是文章 slug —— 和 /article/:slug 是两个资源
    path: '/c/:slug',
    name: 'collection',
    component: () => import('@/views/CourseView.vue'),
    props: true,
  },
  {
    path: '/profile/:username',
    name: 'profile',
    component: () => import('@/views/ProfileView.vue'),
    // ★ props: true 把 username 当成 prop 传进去
    props: true,
  },
  { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue') },
  {
    // ★ 问答框：第 08 课起要登录（后端 /api/rag/* 也要求 Token），
    //   匿名访问会被守卫带去登录页，登录后跳回来
    path: '/ask',
    name: 'ask',
    component: () => import('@/views/AskView.vue'),
    meta: { requiresAuth: true },
  },
  {
    // ★ :slug? 后面的问号表示「可选参数」
    //    /editor        → slug 是 undefined → 新建模式
    //    /editor/abc    → slug 是 'abc'     → 编辑模式
    path: '/editor/:slug?',
    name: 'editor',
    component: () => import('@/views/EditorView.vue'),
    // ★ props: true 把 slug 当成 prop 传进组件（第 16 课 3.3 节）
    //   这样 EditorView 不需要 import useRoute 也能拿到它
    props: true,
    meta: { requiresAuth: true },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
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

// ===== 全局前置守卫 =====
// 每次导航「开始前」都会执行，返回 false 或一个路由对象就能拦截本次导航
router.beforeEach((to, from) => {
  // ⚠️ 必须在守卫函数「内部」调用 store，不能在文件顶层调用
  //    因为文件顶层执行时 pinia 还没被 app.use() 装上
  const userStore = useUserStore()

  // to.meta 会自动合并所有匹配到的路由记录的 meta
  if (to.meta.requiresAuth && !userStore.isLoggedIn) {
    return {
      name: 'login',
      // ★ 把"你本来想去哪"记在 query 里，登录成功后跳回来
      query: { redirect: to.fullPath },
    }
  }

  // 返回 undefined / true = 放行
})

export default router