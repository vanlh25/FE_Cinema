import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { httpClient, requestRefreshSession } from '../api/httpClient';
import type { IAuthSessionPayload, IAuthUser } from '../types/auth.types';
import { AuthContext, type IAuthContextValue } from './authContextInstance';
import {
  clearAccessToken,
  hasSessionHint,
  setAccessToken,
  subscribeSessionExpired,
} from './tokenStore';

// Khoảng nghỉ giữa hai lần thử khôi phục phiên khi máy chủ chưa phản hồi
const RECONNECT_DELAY_MS = 3_000;

// Kiểu props cho component bọc AuthProvider
interface IAuthProviderProps {
  // Toàn bộ cây ứng dụng con cần truy cập thông tin người dùng
  children: ReactNode;
}

/**
 * Provider quản lý trạng thái đăng nhập tập trung toàn ứng dụng.
 * Tự động khôi phục phiên bằng HttpOnly Refresh Cookie chỉ khi trình duyệt có cờ gợi ý phiên,
 * và tự xóa cờ trong im lặng nếu nhận 401 để không báo lỗi đỏ cho khách vãng lai.
 *
 * @param props Chứa children của ứng dụng
 * @returns Context Provider cung cấp trạng thái xác thực và các hàm thao tác phiên
 */
export function AuthProvider({ children }: IAuthProviderProps) {
  // Lưu hồ sơ người dùng hiện tại trong state cục bộ của Provider
  const [user, setUser] = useState<IAuthUser | null>(null);
  // Chỉ bật trạng thái đang khởi tạo nếu trình duyệt có cờ từng đăng nhập trước đó
  const [isInitializing, setIsInitializing] = useState<boolean>(() =>
    hasSessionHint(),
  );

  // Bật khi máy chủ chưa phản hồi để màn chờ nói rõ lý do
  const [isReconnecting, setIsReconnecting] = useState(false);

  // Hàm ghi nhận phiên mới vào RAM và cập nhật state người dùng
  const setSession = useCallback((payload: IAuthSessionPayload) => {
    // Lưu Access Token vào RAM và bật cờ gợi ý phiên
    setAccessToken(payload.accessToken);
    // Cập nhật thông tin hồ sơ người dùng vào state React
    setUser(payload.user);
  }, []);

  // Chỉ cập nhật đúng tài khoản đang mở nếu phản hồi từ lần lưu đến muộn.
  const updateProfileIdentity = useCallback((profile: Pick<IAuthUser, 'id' | 'fullName' | 'phone'>) => {
    setUser((current) => current?.id === profile.id
      ? { ...current, fullName: profile.fullName, phone: profile.phone }
      : current);
  }, []);

  // Hàm dọn sạch toàn bộ trạng thái phiên cục bộ trên client
  const clearSession = useCallback(() => {
    // Xóa Access Token trong RAM và xóa cờ gợi ý phiên
    clearAccessToken();
    // Đưa state người dùng về trạng thái khách vãng lai
    setUser(null);
  }, []);

  // Hàm làm mới phiên chủ động dùng chung cơ chế single-flight của httpClient
  const refreshSession = useCallback(async (): Promise<IAuthUser | null> => {
    // Gọi POST /auth/refresh (tự xóa hasSessionHint trong im lặng nếu gặp 401)
    const session = await requestRefreshSession();
    // Nếu không còn phiên hợp lệ thì đặt user về null trong im lặng
    if (!session) {
      setUser(null);
      return null;
    }
    // Cập nhật thông tin người dùng mới nhất từ phản hồi refresh
    setUser(session.user);
    // Trả về đối tượng người dùng vừa khôi phục
    return session.user;
  }, []);

  // Hàm đăng xuất an toàn: gọi BE thu hồi token trên Redis rồi luôn xóa sạch phiên cục bộ
  const logout = useCallback(async (): Promise<void> => {
    try {
      // Gửi yêu cầu POST /auth/logout lên BE_Cinema để đưa token vào blacklist và xóa cookie
      await httpClient.post('/auth/logout');
    } catch {
      // Kể cả khi token đã hết hạn hoặc mất mạng vẫn phải tiếp tục dọn phiên ở trình duyệt
    } finally {
      // Luôn xóa Access Token RAM, cờ gợi ý phiên và state user
      clearSession();
    }
  }, [clearSession]);

  // Đăng ký lắng nghe sự kiện phiên hết hạn phát ra từ Axios interceptor
  useEffect(() => {
    // Khi interceptor không thể refresh token được nữa, tự động đặt user về null
    const unsubscribe = subscribeSessionExpired(() => {
      setUser(null);
    });
    // Hủy đăng ký listener khi AuthProvider unmount tránh rò rỉ bộ nhớ
    return unsubscribe;
  }, []);

  // Khôi phục phiên đăng nhập tự động một lần duy nhất lúc khởi động ứng dụng
  useEffect(() => {
    // Nếu không có cờ gợi ý phiên thì kết thúc khởi tạo ngay, không gọi /auth/refresh thừa
    if (!hasSessionHint()) {
      setIsInitializing(false);
      return;
    }

    // Cờ bảo vệ tránh gọi setState nếu component bị hủy giữa chừng (React StrictMode)
    let isCancelled = false;
    // Hẹn giờ của lần thử lại kế tiếp, cần hủy khi rời trang
    let retryTimer: number | undefined;

    // Hàm bất đồng bộ khôi phục phiên trong im lặng
    const bootstrapSession = async (): Promise<void> => {
      // Gọi /auth/refresh — nếu 401 sẽ tự xóa hasSessionHint im lặng không báo lỗi đỏ
      let session: IAuthSessionPayload | null = null;
      try {
        session = await requestRefreshSession();
      } catch {
        // Chưa kết nối được máy chủ: giữ phiên và tự thử lại, không đẩy về trang đăng nhập
        if (isCancelled) return;
        setIsReconnecting(true);
        retryTimer = window.setTimeout(() => void bootstrapSession(), RECONNECT_DELAY_MS);
        return;
      }
      // Dừng cập nhật nếu effect đã được cleanup
      if (isCancelled) {
        return;
      }
      // Máy chủ đã trả lời nên không còn ở trạng thái thử lại
      setIsReconnecting(false);
      // Gán thông tin người dùng nếu khôi phục thành công, ngược lại giữ nguyên khách vãng lai
      setUser(session?.user ?? null);
      // Tắt trạng thái đang khởi tạo để router render màn hình chính
      setIsInitializing(false);
    };

    // Kích hoạt quá trình khôi phục phiên ngay khi mount
    void bootstrapSession();

    // Đánh dấu hủy nếu component unmount trước khi API hoàn tất
    return () => {
      isCancelled = true;
      window.clearTimeout(retryTimer);
    };
  }, []);

  // Ghi nhớ đối tượng giá trị Context để tránh re-render thừa các consumer không liên quan
  const contextValue = useMemo<IAuthContextValue>(
    () => ({
      // Hồ sơ người dùng hiện tại
      user,
      // Trạng thái đã đăng nhập tính suy dẫn trực tiếp từ user
      isAuthenticated: user !== null,
      // Trạng thái đang kiểm tra phiên lúc mở trang
      isInitializing,
      // Đang chờ máy chủ hoạt động lại
      isReconnecting,
      // Các hàm thao tác phiên ổn định tham chiếu
      setSession,
      updateProfileIdentity,
      clearSession,
      logout,
      refreshSession,
    }),
    [user, isInitializing, isReconnecting, setSession, updateProfileIdentity, clearSession, logout, refreshSession],
  );

  // Truyền giá trị AuthContext xuống toàn bộ cây ứng dụng con
  return <AuthContext value={contextValue}>{children}</AuthContext>;
}
