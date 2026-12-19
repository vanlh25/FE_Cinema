import { use } from 'react';
import { AuthContext, type IAuthContextValue } from './authContextInstance';

/**
 * Custom hook đọc trạng thái đăng nhập và các hành động phiên từ AuthContext (chuẩn React 19 use()).
 *
 * @returns Đối tượng chứa user, isAuthenticated, isInitializing và các hàm quản lý phiên
 * @throws Error Nếu hook được gọi bên ngoài cây bọc của AuthProvider
 */
export function useAuth(): IAuthContextValue {
  // Đọc dữ liệu từ AuthContext bằng API use() mới của React 19
  const contextValue = use(AuthContext);
  // Ném lỗi sớm rõ ràng trong lúc phát triển nếu quên bọc AuthProvider
  if (!contextValue) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider.');
  }
  // Trả về đối tượng AuthContext đã xác thực không undefined
  return contextValue;
}
