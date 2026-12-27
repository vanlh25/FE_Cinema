import { createContext } from 'react';
import type { IAuthSessionPayload, IAuthUser } from '../types/auth.types';

// Hợp đồng dữ liệu và hành động mà AuthContext cung cấp cho toàn bộ cây component
export interface IAuthContextValue {
  // Thông tin người dùng hiện tại đang đăng nhập (null nếu là khách vãng lai)
  user: IAuthUser | null;
  // Cờ rút gọn cho biết người dùng đã xác thực thành công hay chưa
  isAuthenticated: boolean;
  // Cờ báo ứng dụng đang khôi phục phiên đăng nhập lúc vừa tải trang
  isInitializing: boolean;
  // Đang thử kết nối lại máy chủ để khôi phục phiên
  isReconnecting?: boolean;
  // Cập nhật phiên mới sau khi đăng nhập hoặc đăng ký thành công
  setSession: (payload: IAuthSessionPayload) => void;
  // Đồng bộ tên và điện thoại đã được server lưu mà không xoay refresh token.
  updateProfileIdentity: (profile: Pick<IAuthUser, 'id' | 'fullName' | 'phone'>) => void;
  // Dọn phiên cục bộ trên trình duyệt mà không gọi API đăng xuất
  clearSession: () => void;
  // Gọi API POST /auth/logout thu hồi token trên BE_Cinema rồi dọn phiên cục bộ
  logout: () => Promise<void>;
  // Chủ động gọi làm mới phiên và cập nhật lại state user
  refreshSession: () => Promise<IAuthUser | null>;
}

// Khởi tạo đối tượng AuthContext riêng biệt để file AuthContext.tsx chỉ export component (chuẩn Vite Fast Refresh)
export const AuthContext = createContext<IAuthContextValue | undefined>(
  undefined,
);
