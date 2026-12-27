import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as httpClientModule from '../api/httpClient';
import { AppApiError } from '../types/api.types';
import { EUserRole, EUserStatus, type IAuthUser } from '../types/auth.types';
import { AuthProvider } from './AuthContext';
import { AuthContext, type IAuthContextValue } from './authContextInstance';
import { ProtectedRoute } from './RouteGuards';
import {
  clearAccessToken,
  hasSessionHint,
  setSessionHint,
} from './tokenStore';

// Hàm tạo dữ liệu người dùng mẫu theo vai trò bất kỳ để kiểm thử phân quyền RouteGuard
function createMockUser(role: EUserRole): IAuthUser {
  return {
    id: 1,
    email: `${role.toLowerCase()}@cinepulse.vn`,
    fullName: `Người dùng ${role}`,
    role,
    phone: '0901234567',
    status: EUserStatus.ACTIVE,
    loyaltyPoints: 120,
  };
}

// Hàm hỗ trợ render ProtectedRoute với AuthContext giả lập trực tiếp
function renderProtectedScenario(
  user: IAuthUser | null,
  allowedRoles?: readonly EUserRole[],
) {
  const mockAuthValue: IAuthContextValue = {
    user,
    isAuthenticated: user !== null,
    isInitializing: false,
    setSession: vi.fn(),
    updateProfileIdentity: vi.fn(),
    clearSession: vi.fn(),
    logout: vi.fn(async () => undefined),
    refreshSession: vi.fn(async () => user),
  };

  return render(
    <AuthContext value={mockAuthValue}>
      <MemoryRouter initialEntries={['/secure']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={allowedRoles} />}>
            <Route path="/secure" element={<div>Nội dung được bảo vệ</div>} />
          </Route>
          <Route path="/login" element={<div>Trang đăng nhập</div>} />
          <Route path="/403" element={<div>Không đủ quyền truy cập</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext>,
  );
}

// Bộ Unit Test cho cơ chế phân quyền RouteGuard và khôi phục phiên im lặng của AuthProvider
describe('RouteGuards & AuthProvider', () => {
  // Dọn sạch mock và storage sau mỗi ca kiểm thử
  afterEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
  });

  // Kiểm tra khách chưa đăng nhập bị chuyển hướng về /login
  it('chuyển hướng khách chưa đăng nhập về /login', () => {
    renderProtectedScenario(null, [EUserRole.ADMIN]);
    expect(screen.getByText('Trang đăng nhập')).toBeInTheDocument();
  });

  // Kiểm tra CUSTOMER cố vào trang chỉ dành cho ADMIN bị chặn sang /403
  it('chuyển hướng sang /403 khi vai trò CUSTOMER truy cập route chỉ dành cho ADMIN', () => {
    renderProtectedScenario(createMockUser(EUserRole.CUSTOMER), [
      EUserRole.ADMIN,
    ]);
    expect(screen.getByText('Không đủ quyền truy cập')).toBeInTheDocument();
  });

  // Kiểm tra ADMIN vào được route ADMIN hợp lệ
  it('cho phép ADMIN truy cập route dành cho ADMIN', () => {
    renderProtectedScenario(createMockUser(EUserRole.ADMIN), [EUserRole.ADMIN]);
    expect(screen.getByText('Nội dung được bảo vệ')).toBeInTheDocument();
  });

  // Kiểm tra khi khởi động có hasSessionHint nhưng POST /auth/refresh thất bại (401) sẽ xóa cờ im lặng
  it('xóa hasSessionHint trong im lặng và không hiện lỗi khi refresh khởi động trả về null', async () => {
    // Giả lập trình duyệt từng đăng nhập ở phiên trước
    setSessionHint(true);
    // Giả lập requestRefreshSession nhận 401 -> tự dọn cờ và trả về null
    const refreshSpy = vi
      .spyOn(httpClientModule, 'requestRefreshSession')
      .mockImplementation(async () => {
        clearAccessToken();
        return null;
      });

    // Render AuthProvider bọc 1 component con đơn giản
    render(
      <AuthProvider>
        <div>Nội dung khách vãng lai</div>
      </AuthProvider>,
    );

    // Chờ quá trình khôi phục phiên hoàn tất trong im lặng
    await waitFor(() => {
      expect(refreshSpy).toHaveBeenCalledTimes(1);
    });
    // Xác nhận cờ hasSessionHint đã bị xóa sạch và không có thông báo lỗi nào hiển thị
    expect(hasSessionHint()).toBe(false);
    expect(screen.getByText('Nội dung khách vãng lai')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  // Máy chủ khởi động lại không được làm người dùng bị đăng xuất
  it('giữ phiên và tự thử lại khi máy chủ chưa phản hồi', async () => {
    setSessionHint(true);
    const refreshSpy = vi
      .spyOn(httpClientModule, 'requestRefreshSession')
      .mockRejectedValueOnce(new AppApiError('Mất kết nối', 0, 'NETWORK_ERROR'))
      .mockResolvedValueOnce({ accessToken: 'token-moi', user: createMockUser(EUserRole.CUSTOMER) });
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route element={<ProtectedRoute />}><Route path="/" element={<p>Trang của tôi</p>} /></Route>
            <Route path="/login" element={<p>Trang đăng nhập</p>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );
    expect(await screen.findByText(/đang thử lại/)).toBeInTheDocument();
    expect(hasSessionHint()).toBe(true);
    expect(await screen.findByText('Trang của tôi', {}, { timeout: 5_000 })).toBeInTheDocument();
    expect(refreshSpy).toHaveBeenCalledTimes(2);
  }, 8_000);
});
