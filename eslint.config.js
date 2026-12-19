import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

// Cấu hình ESLint chuẩn TypeScript Strict cho dự án FE_Cinema Web
export default tseslint.config(
  // Bỏ qua thư mục build đầu ra và node_modules
  { ignores: ['dist', 'coverage', 'node_modules'] },
  {
    // Kế thừa bộ luật khuyến nghị của JS và TypeScript
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    // Áp dụng cho toàn bộ mã nguồn TypeScript và React TSX
    files: ['**/*.{ts,tsx}'],
    // Khai báo môi trường trình duyệt Web và chuẩn ECMAScript hiện đại
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    // Nạp plugin kiểm tra luật React Hooks và React Fast Refresh
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    // Siết chặt luật cấm kiểu any và cấm để sót console.log trong code
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-explicit-any': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
);
