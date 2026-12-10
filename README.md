# 我的博客前端

Vue 3 + Vite + Pinia + Vue Router 实现的博客前端，对接 FastAPI 后端
（RealWorld API 规范）。

## 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| Vue | 3.5 | 组合式 API + `<script setup>` |
| Vite | 8.2 | 构建工具 + 开发服务器（含 `/api` 代理） |
| Vue Router | 4 | 前端路由 + 路由守卫 |
| Pinia | 3 | 全局状态（登录态、文章列表、筛选条件） |
| axios | 1.x | HTTP 客户端 + 拦截器 |

## 快速开始

前置：后端已在 `127.0.0.1:18000` 运行，Redis 和 PostgreSQL 已启动。

第一步 `npm install`，第二步 `npm run dev`。

浏览器打开 `http://localhost:5173/`。

## 目录结构（src/ 下）

src/
├── api/            接口层：一个文件对应一组接口
│   ├── http.js         axios 实例 + 请求/响应拦截器
│   ├── session.js      Token 与用户信息的 localStorage 存取
│   ├── auth.js         注册 / 登录 / 登出 / me
│   ├── articles.js     文章 CRUD / 收藏 / 关注流
│   ├── comments.js     评论 CRUD
│   ├── tags.js         标签
│   └── profiles.js     用户资料 / 关注
├── stores/         Pinia：全局共享状态
│   ├── user.js         登录态
│   └── article.js      首页的文章列表 + 筛选条件
├── composables/    逻辑复用
│   ├── useArticleList.js   文章列表（分页/加载）—— 首页和用户主页共用
│   └── useComments.js      一篇文章的评论
├── components/     展示组件（只通过 props / emits 通信）
│   ├── ArticleCard.vue     文章卡片
│   ├── ArticleList.vue     卡片列表
│   ├── SearchBar.vue       搜索框
│   ├── TagFilter.vue       标签筛选条
│   ├── EmptyState.vue      空状态
│   ├── CommentSection.vue  评论区
│   └── CommentItem.vue     单条评论
├── views/          页面组件（一个路由一个）
│   ├── HomeView.vue            首页（全部 / 关注）
│   ├── ArticleDetailView.vue   详情 + 评论 + 编辑删除
│   ├── EditorView.vue          写文章 / 编辑文章
│   ├── LoginView.vue           登录 / 注册
│   ├── ProfileView.vue         用户主页 + 关注
│   └── NotFoundView.vue        404
├── router/index.js 路由表 + 全局认证守卫
├── App.vue         应用外壳（导航栏 + RouterView）
└── main.js         入口

## 和后端的约定

| 项目 | 值 |
|------|-----|
| 开发代理 | Vite 把 `/api` 转发到 `http://127.0.0.1:18000` |
| 认证头 | `Authorization: Token <jwt>` |
| 认证失败 | **401** → 拦截器清会话并跳登录页 |
| 权限不足 | **403** → 页面提示，不登出 |
| 错误格式 | `{"errors": {"body": ["消息"]}}` → 拦截器提取成 `err.message` |
| 响应字段 | camelCase（`tagList` / `favoritesCount` / `createdAt`） |

## 生产构建

构建用 `npm run build`（产出 dist/），本地预览用 `npm run preview`，启动用 `npm run dev`。

⚠️ 部署时注意：history 模式的 SPA + `/api` 转发
都需要在 Nginx 里配置（try_files 兜底 + proxy_pass）。