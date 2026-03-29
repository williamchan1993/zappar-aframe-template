// vite.config.js
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import basicSsl from '@vitejs/plugin-basic-ssl'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const htmlPlugin = (env) => {
  return {
    name: 'html-transform',
    transformIndexHtml: (html) =>
      html.replace(/%(.*?)%/g, (match, p1) => env[p1] ?? match),
  }
}

export default defineConfig(({ mode }) => {
  return {
    base: './',
    plugins: [basicSsl(), htmlPlugin(loadEnv(mode, '.'))],
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          worldTracking: path.resolve(__dirname, 'world-tracking/index.html'),
          faceTracking: path.resolve(__dirname, 'face-tracking/index.html'),
        },
      },
    },
    assetsInclude: [
      '**/*.glb',
      '**/*.gltf',
      '**/*.fbx',
      '**/*.mp4',
      '**/*.webp',
      '**/*.png',
      '**/*.jpg',
      '**/*.zpt',
      '**/*.svg',
    ],
  }
})
