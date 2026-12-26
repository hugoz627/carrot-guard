import { defineConfig } from 'vite'

export default defineConfig({
  // 让构建目录也能放在静态服务器的子路径。
  base: './',
  // 避免与本机其他 Vite 项目的默认端口 5173 和 4173 冲突。
  server: { host: '127.0.0.1', port: 5188 },
  preview: { host: '127.0.0.1', port: 4188 },
})
