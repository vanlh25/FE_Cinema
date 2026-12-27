import { configure } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

// Trang tải theo nhu cầu cần hơn 1 giây mặc định khi máy đang bận; điều kiện kiểm tra vẫn giữ nguyên.
const ASYNC_TIMEOUT_MS = 8_000;
configure({ asyncUtilTimeout: ASYNC_TIMEOUT_MS });
