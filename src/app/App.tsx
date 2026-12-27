import { AuthProvider } from '../core/auth/AuthContext';
import { usePageTitle } from '../shared/hooks/usePageTitle';
import { AppRouter } from './router';

/**
 * Component gốc của ứng dụng Web đặt vé xem phim và soát vé trực tuyến CinePulse.
 * Bọc AuthProvider xung quanh hệ thống định tuyến AppRouter để mọi màn hình đọc được trạng thái phiên.
 *
 * @returns Cây ứng dụng hoàn chỉnh sẵn sàng gắn vào BrowserRouter hoặc MemoryRouter (khi test)
 */
export function App() {
  // Mỗi trang có tên riêng trên tab trình duyệt và trong lịch sử duyệt web
  usePageTitle();
  // Cung cấp AuthContext cho toàn bộ hệ thống định tuyến Public / Staff / Admin
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
