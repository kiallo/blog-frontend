// 标签列表 —— 对应 FastAPI 的 GET /api/tags 返回的 { tags: [...] }
export const tags = ['FastAPI', 'Django', 'Redis', 'Vue', 'Linux', 'Docker']

// 文章列表 —— 字段和 FastAPI 的 GET /api/articles 返回的 article 对象一一对应
export const articles = [
  {
    slug: 'fastapi-redis-cache', // ← 就是 :key 要用的那个唯一标识
    title: '用 Redis 给 FastAPI 做缓存：从 Cache-Aside 到装饰器',
    description: '缓存穿透、击穿、雪崩是怎么来的，以及一个可复用的缓存装饰器怎么写。',
    body: `
## 为什么需要缓存

每次请求都去查数据库，QPS 一上来数据库就是第一道瓶颈。读多写少的场景下，
把热点数据放进 Redis，能把响应时间从几十毫秒压到几毫秒。

## Cache-Aside

先查缓存 → 未命中查数据库 → 写回缓存。这个模式最常用，
因为它足够简单，而且缓存挂了系统还能降级成直连数据库。

## 装饰器

把「查缓存 / 回源 / 写回」三步封成一个装饰器，业务函数只关心自己那一份逻辑。
`,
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
    body: `
## 三种写法

同一个文章 CRUD，用 APIView 要写 5 个方法、每个方法里自己处理序列化和响应；
用 GenericAPIView + Mixins 能省掉一半；用 ModelViewSet + Router 基本只需要配置属性。

## 省下来的是什么

省掉的是「标准动作」：取对象、校验、序列化、分页、状态码。
留下来的是「业务差异」：权限、注入字段、自定义动作。

## 什么时候不该用 ViewSet

动作不标准、或者要对接第三方接口时，APIView 反而更清楚。
`,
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
    body: `
## 纯 JWT 的问题

JWT 是无状态的：签发之后服务端不再持有它。好处是不用查库，坏处是「无法撤销」——
用户点了登出、把 token 删掉了，但那个 token 在过期前依然有效。

## 加一层白名单

登录时生成一个会话 id 存进 Redis，认证时除了验签还要确认这个会话还在。
登出就删掉它。

## 代价

每次请求多一次 Redis 查询（亚毫秒级），换来的是登出立即生效、可以强制下线、可以看到在线列表。
`,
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
    body: `
## Vue 2 的局限

Object.defineProperty 只能劫持「已存在的属性」，
所以新增属性、数组下标赋值检测不到，必须用 Vue.set 补救。

## Proxy 的做法

Proxy 代理的是整个对象，增删改查全都能拦。
而且是惰性的：访问到哪一层才代理哪一层，初始化开销小得多。

## 依赖收集

每一个 ref 都记着「谁读过我」。我变了，就去通知那些读过的 Watcher 重新执行。
`,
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
    body: `
## 三件事

导出、压缩、轮转。mysqldump 负责导出，gzip 负责压缩，
find + rm 负责删掉 7 天前的旧文件。

## 最容易漏的

忘记 set -e。脚本里任何一步失败都应该立刻退出，
否则可能在数据库连不上的时候，把一个空文件当成备份留在那里 —— 这比没有备份更危险。

## 上 crontab

0 3 * * * 每天凌晨三点跑一次。
注意 crontab 的环境变量和登录 shell 不一样，脚本里要用绝对路径。
`,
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
    body: `
## 四个容器

web（FastAPI）、db（PostgreSQL）、cache（Redis）、frontend（Nginx 托管的 Vue 产物）。

## 网络

Compose 会自动建一个默认网络，服务之间用「服务名」互相访问 ——
所以数据库主机名写 db 而不是 localhost。

## 依赖顺序

depends_on 只保证启动顺序，不保证「数据库已经就绪」。
真正的就绪要靠健康检查或者应用里的重试逻辑。
`,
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