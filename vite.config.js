import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // ★ 新增：开发服务器的代理
  server: {
    proxy: {
      // key = 匹配的路径前缀；value = 转发目标
      '/api': {
        // 后端的端口。用 18000 是为了避开 Windows 的保留端口段
        // （约 1024–15000，被 Docker/WSL2 动态占用），改后端端口时这里要同步改。
        target: 'http://127.0.0.1:18000',
        // changeOrigin: true 会把请求头里的 Host 改成目标主机的
        // 有些后端会校验 Host，开了更保险
        changeOrigin: true,
      },
    },
  },
})
