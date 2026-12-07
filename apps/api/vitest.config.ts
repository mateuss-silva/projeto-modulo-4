import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// SWC is needed so NestJS decorator metadata works under Vitest.
export default defineConfig({
  plugins: [swc.vite()],
  test: { include: ['src/**/*.spec.ts', 'test/**/*.spec.ts'] },
});
