import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './app/App';
import { appQueryClient } from './core/query/queryClient';
import './index.css';

// Tìm phần tử DOM gốc có id là "root" trong file index.html
const rootElement = document.getElementById('root');

// Kiểm tra bảo vệ để chắc chắn thẻ #root tồn tại trước khi gắn ứng dụng React
if (!rootElement) {
  // Ném lỗi tường minh nếu file index.html thiếu thẻ chứa ứng dụng
  throw new Error('Không tìm thấy phần tử #root để khởi chạy ứng dụng.');
}

// Khởi tạo React Root và render toàn bộ cây ứng dụng vào trình duyệt
createRoot(rootElement).render(
  // Bật StrictMode giúp phát hiện sớm lỗi side-effect trong quá trình phát triển
  <StrictMode>
    {/* Cung cấp QueryClient dùng chung toàn ứng dụng cho TanStack Query */}
    <QueryClientProvider client={appQueryClient}>
      {/* Bọc BrowserRouter để kích hoạt định tuyến trang theo URL trình duyệt */}
      <BrowserRouter>
        {/* Render component gốc của ứng dụng Web rạp chiếu phim */}
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
