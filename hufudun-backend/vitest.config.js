import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/**/*.js'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 70,
      },
    },
    // 每个测试文件独立运行，避免 mock server 端口冲突
    pool: 'forks',
    setupFiles: ['tests/setup.js'],
  },
})
