// 标签列表 —— 对应 FastAPI 的 GET /api/tags 返回的 { tags: [...] }
export const tags = ['FastAPI', 'Django', 'Redis', 'Vue', 'Linux', 'Docker']

// 文章列表 —— 字段和 FastAPI 的 GET /api/articles 返回的 article 对象一一对应
export const articles = [
  {
    slug: 'fastapi-redis-cache',                     // ← 就是 :key 要用的那个唯一标识
    title: '用 Redis 给 FastAPI 做缓存：从 Cache-Aside 到装饰器',
    description: '缓存穿透、击穿、雪崩是怎么来的，以及一个可复用的缓存装饰器怎么写。',
    tagList: ['FastAPI', 'Redis'],
    createdAt: '2026-09-01T10:00:00.000Z',
    favorited: false,
    favoritesCount: 12,
    author: {
      username: 'kaillo',
      bio: '正在转 Python 后端',
      image: 'https://i.pravatar.cc/100?img=12',
      following: false,
    },
  },
  {
    slug: 'django-drf-viewset',
    title: 'DRF 三层演进：APIView → Mixins → ViewSet',
    description: '同一个 CRUD 用三种写法实现，看清 DRF 到底帮你省了多少代码。',
    tagList: ['Django'],
    createdAt: '2026-09-05T14:30:00.000Z',
    favorited: true,
    favoritesCount: 8,
    author: {
      username: 'kaillo',
      bio: '正在转 Python 后端',
      image: 'https://i.pravatar.cc/100?img=12',
      following: false,
    },
  },
  {
    slug: 'jwt-whitelist-logout',
    title: 'JWT 做不到真登出？用 Redis 白名单解决',
    description: '纯 JWT 无法撤销，加一层 Redis 白名单让登出和强制下线立即生效。',
    tagList: ['FastAPI', 'Django', 'Redis'],
    createdAt: '2026-09-10T09:15:00.000Z',
    favorited: false,
    favoritesCount: 23,
    author: {
      username: 'xiaohei',
      bio: '写 Python 的',
      image: 'https://i.pravatar.cc/100?img=33',
      following: true,
    },
  },
  {
    slug: 'vue3-reactivity',
    title: 'Vue3 响应式原理：Proxy 到底做了什么',
    description: '从 Object.defineProperty 的局限讲到 Proxy 的优势，附一段手写 mini 响应式。',
    tagList: ['Vue'],
    createdAt: '2026-09-15T20:00:00.000Z',
    favorited: false,
    favoritesCount: 5,
    author: {
      username: 'xiaohei',
      bio: '写 Python 的',
      image: 'https://i.pravatar.cc/100?img=33',
      following: true,
    },
  },
  {
    slug: 'linux-shell-backup',
    title: '写一个能用的数据库自动备份 Shell 脚本',
    description: 'mysqldump + gzip + crontab，再加一个只保留最近 7 天的轮转逻辑。',
    tagList: ['Linux'],
    createdAt: '2026-09-18T08:00:00.000Z',
    favorited: false,
    favoritesCount: 2,
    author: {
      username: 'kaillo',
      bio: '正在转 Python 后端',
      image: 'https://i.pravatar.cc/100?img=12',
      following: false,
    },
  },
  {
    slug: 'docker-compose-fullstack',
    title: 'Docker Compose 编排一个全栈项目',
    description: 'FastAPI + PostgreSQL + Redis + Vue 四个容器怎么连起来。',
    tagList: ['Docker', 'FastAPI', 'Vue'],
    createdAt: '2026-09-20T16:45:00.000Z',
    favorited: false,
    favoritesCount: 0,
    author: {
      username: 'xiaohei',
      bio: '写 Python 的',
      image: 'https://i.pravatar.cc/100?img=33',
      following: true,
    },
  },
]