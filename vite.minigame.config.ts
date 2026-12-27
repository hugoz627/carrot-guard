import { defineConfig } from 'vite'
import project from './src/minigame/config/project.config.json'

// 发布到公开仓库的离线包只允许使用小游戏游客配置。
if (
  project.compileType !== 'game' ||
  project.appid !== 'touristappid' ||
  project.isGameTourist !== true
) {
  throw new Error('Expected a WeChat mini game project in guest mode')
}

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
