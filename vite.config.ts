import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Cấu hình Vite cho ứng dụng Web React + TypeScript và tích hợp trình chạy test Vitest
export default defineConfig({
  // Kích hoạt plugin React hỗ trợ Fast Refresh và biên dịch JSX
  plugins: [react()],
  // Thiết lập đường dẫn rút gọn @ trỏ thẳng về thư mục src
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  // Cố định cổng 5173 để khớp với biến FRONTEND_URL của Backend
  server: {
    port: 5173,
    strictPort: true,
  },
  // Cấu hình môi trường chạy unit test với jsdom và file setup RTL
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/core/test/setupTests.ts'],
    css: true,
    // Đủ cho các luồng nhiều bước khi chạy cả bộ trên máy đang bận.
    testTimeout: 30_000,
  },
});
