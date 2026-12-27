import { defineConfig } from 'vite'

export default defineConfig({
  publicDir: 'src/minigame/config',
  build: {
    target: 'es2017',
    outDir: 'minigame',
    // 保留开发者工具在本机生成的私有设置。
    emptyOutDir: false,
    lib: {
      entry: 'src/minigame/main.ts',
      formats: ['iife'],
      name: 'CarrotGuard',
      fileName: () => 'game.js',
    },
  },
})
