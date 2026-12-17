import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { App } from './app/App';
import './index.css';

// Khởi tạo đối tượng QueryClient quản lý bộ nhớ đệm Server State toàn ứng dụng
const queryClient = new QueryClient({
  // Cấu hình mặc định cho mọi truy vấn dữ liệu từ Backend
  defaultOptions: {
    // Thiết lập hành vi cho các hook useQuery
    queries: {
      // Thử gọi lại tối đa 1 lần nếu request gặp lỗi mạng tạm thời
      retry: 1,
      // Tắt tự động gọi lại API khi người dùng chuyển tab trình duyệt quay về
      refetchOnWindowFocus: false,
    },
  },
});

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
    {/* Cung cấp QueryClient cho toàn bộ component sử dụng TanStack Query */}
    <QueryClientProvider client={queryClient}>
      {/* Bọc BrowserRouter để kích hoạt định tuyến trang theo URL trình duyệt */}
      <BrowserRouter>
        {/* Render component gốc của ứng dụng Web rạp chiếu phim */}
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
