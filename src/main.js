import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router' // ← 新增

const app = createApp(App) // ← 从 createApp(App) 直接 mount，改成先存起来

app.use(router) // ← 新增：安装路由插件

app.mount('#app')
