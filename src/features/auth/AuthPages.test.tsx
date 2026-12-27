import { cleanup, render, screen } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import { createAppQueryClient } from '../../core/query/queryClient';
import { httpClient } from '../../core/api/httpClient';
import { clearAccessToken, getAccessToken, hasSessionHint } from '../../core/auth/tokenStore';
import { AppApiError } from '../../core/types/api.types';
import { EUserRole, EUserStatus } from '../../core/types/auth.types';

// Cố định dữ liệu Trang chủ để các test Auth chỉ kiểm tra điều hướng sau đăng nhập.
vi.mock('../home/services/homeService', () => ({
  fetchHomePageData: vi.fn(async () => ({
    nowShowing: [],
    comingSoon: [],
    stats: { totalCinemas: 0, todayShowtimes: 0, totalNowShowing: 0, totalComingSoon: 0 },
    upcomingShowtimes: [],
    activePromotions: [],
    audiencePick: null,
  })),
}));

// Các ca Auth không mở WebSocket hoặc đọc badge từ dịch vụ thật.
vi.mock('../../core/socket/useNotificationSocket', () => ({
  useNotificationSocket: () => ({ isConnected: false }),
}));

// Dữ liệu tổ chức kiểm thử không trỏ tới tài khoản hoặc phiên thật.
const TEST_EMAIL = 'member@example.test';
const TEST_PASSWORD = 'test-password1';
const NEW_PASSWORD = 'new-password1';
const TEST_OTP = '012345';
const TEST_TOKEN = 'test-access-token';

/** Quan sát đích điều hướng mà không can thiệp logic của router. */
function CurrentPath() {
  // Ghép đủ query và hash để kiểm tra giữ nguyên đích sau khi đăng nhập.
  const { pathname, search, hash } = useLocation();
  return <output data-testid="current-path">{pathname}{search}{hash}</output>;
}

/** Dựng app thật và thay riêng tầng gọi HTTP để kiểm tra dữ liệu gửi đi. */
function openPage(path: string) {
  // API phải được cấu hình trong từng ca trước khi người dùng thực hiện thao tác.
  const post = vi.spyOn(httpClient, 'post');
  vi.spyOn(httpClient, 'get').mockResolvedValue({ data: { success: true, data: { count: 0 } } });
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={createAppQueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <App />
        <CurrentPath />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { user, post };
}

/** Tạo phản hồi chuẩn giống API đăng nhập và đăng ký. */
function sessionResponse(role = EUserRole.CUSTOMER) {
  // Thông tin phiên tối thiểu nhưng đầy đủ theo hợp đồng FE–BE.
  return {
    data: {
      success: true,
      data: {
        accessToken: TEST_TOKEN,
        user: {
          id: 27,
          email: TEST_EMAIL,
          fullName: 'Thành viên thử nghiệm',
          phone: null,
          role,
          status: EUserStatus.ACTIVE,
          loyaltyPoints: 0,
        },
      },
    },
  };
}

// Tái sử dụng phản hồi cho điểm cuối xác thực không trả dữ liệu nghiệp vụ.
const EMPTY_SUCCESS = { data: { success: true, data: null } };

/** Điền thông tin đăng nhập bằng tương tác của người dùng. */
async function fillLogin(user: ReturnType<typeof userEvent.setup>) {
  // Chờ bundle lazy tải xong rồi tìm trường theo nhãn, không dò bằng CSS.
  await user.type(await screen.findByLabelText(/^Email/i), TEST_EMAIL);
  await user.type(screen.getByLabelText(/^Mật khẩu\s*\*?$/i), TEST_PASSWORD);
  // Giới hạn tên chính xác để không nhầm với nút hiện hoặc ẩn mật khẩu.
  await user.click(screen.getByRole('button', { name: /^Đăng nhập$/ }));
}

/** Mở bước xác minh OTP thông qua yêu cầu gửi mã ở bước email. */
async function requestOtp(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText(/^Email/i), TEST_EMAIL);
  await user.click(screen.getByRole('button', { name: 'Gửi mã xác nhận' }));
  return screen.findByLabelText(/^Mã xác nhận/i);
}

describe('Các trang tài khoản', () => {
  // Mỗi ca có bộ nhớ phiên và phản hồi API độc lập.
  afterEach(() => {
    cleanup();
    clearAccessToken();
    vi.restoreAllMocks();
  });

  it('bảo vệ trang đổi mật khẩu và giữ cả query, hash sau khi đăng nhập', async () => {
    const destination = '/account/change-password?from=profile#password';
    const { user, post } = openPage(destination);
    post.mockResolvedValueOnce(sessionResponse());
    await fillLogin(user);

    // Sau khi có phiên, khách về đúng trang đã bị guard chặn lúc đầu.
    expect(await screen.findByRole('heading', { name: 'Đổi mật khẩu' })).toBeInTheDocument();
    expect(screen.getByTestId('current-path')).toHaveTextContent(destination);
    expect(post).toHaveBeenCalledWith('/auth/login', { email: TEST_EMAIL, password: TEST_PASSWORD });
    expect(getAccessToken()).toBe(TEST_TOKEN);
  });

  it('báo lỗi đăng nhập và có thể thử lại để vào đúng khu vực nhân viên', async () => {
    const { user, post } = openPage('/login');
    post.mockRejectedValueOnce(new AppApiError('Email hoặc mật khẩu không đúng', 401, 'UNAUTHORIZED'));
    post.mockResolvedValueOnce(sessionResponse(EUserRole.STAFF));
    await fillLogin(user);

    // Không tạo phiên hay đổi hướng khi Backend từ chối mật khẩu.
    expect(await screen.findByRole('alert')).toHaveTextContent('Email hoặc mật khẩu không đúng');
    expect(getAccessToken()).toBeNull();
    await user.click(screen.getByRole('button', { name: /^Đăng nhập$/ }));
    expect(await screen.findByRole('heading', { name: 'Soát vé' })).toBeInTheDocument();
    expect(screen.getByTestId('current-path')).toHaveTextContent('/staff/checkin');
  });

  it('đăng ký bằng mã giữ nguyên số 0 đầu và tự tạo phiên', async () => {
    const { user, post } = openPage('/register');
    post.mockResolvedValueOnce(EMPTY_SUCCESS).mockResolvedValueOnce(sessionResponse());
    const otpField = await requestOtp(user);

    // Bước xác minh đặt focus vào ô mã và khóa gửi lại ngay sau khi gửi thành công.
    expect(otpField).toHaveFocus();
    expect(screen.getByRole('button', { name: /^Gửi lại mã sau/ })).toBeDisabled();
    expect(post).toHaveBeenNthCalledWith(1, '/auth/send-otp', { email: TEST_EMAIL, purpose: 'REGISTER' });

    await user.type(otpField, TEST_OTP);
    await user.type(screen.getByLabelText(/^Họ và tên/), '  Nguyễn Thử  ');
    await user.type(screen.getByLabelText(/^Mật khẩu\s*\*?$/i), TEST_PASSWORD);
    await user.type(screen.getByLabelText(/^Xác nhận mật khẩu/i), TEST_PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
    expect(await screen.findByRole('heading', { name: /Tối nay xem gì\?/ })).toBeInTheDocument();
    expect(post).toHaveBeenNthCalledWith(2, '/auth/register', {
      fullName: 'Nguyễn Thử',
      email: TEST_EMAIL,
      otp: TEST_OTP,
      password: TEST_PASSWORD,
      confirmPassword: TEST_PASSWORD,
    });
    expect(getAccessToken()).toBe(TEST_TOKEN);
  });

  it('chặn mật khẩu yếu trước khi gửi và không khẳng định email có tài khoản', async () => {
    const { user, post } = openPage('/forgot-password');
    post.mockResolvedValueOnce(EMPTY_SUCCESS);
    await user.type(await requestOtp(user), TEST_OTP);
    expect(screen.getByText(/^Nếu email này đã có tài khoản/)).toBeInTheDocument();

    // Đủ dài nhưng toàn chữ thì vẫn chưa nhận.
    await user.type(screen.getByLabelText(/^Mật khẩu mới/i), 'matkhaudai');
    await user.type(screen.getByLabelText(/^Xác nhận mật khẩu/i), 'matkhaudai');
    await user.click(screen.getByRole('button', { name: 'Lưu mật khẩu mới' }));
    expect(await screen.findByText('Mật khẩu cần có cả chữ và số.')).toBeInTheDocument();
    // Chỉ có yêu cầu gửi mã được gọi.
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('hiện lỗi OTP tại trường nhập và dẫn về đăng nhập sau khi đặt lại mật khẩu', async () => {
    const { user, post } = openPage('/forgot-password');
    // Điều khiển thời hạn gửi lại mà không chặn timer của userEvent.
    const now = vi.spyOn(Date, 'now');
    post.mockResolvedValueOnce(EMPTY_SUCCESS)
      .mockRejectedValueOnce(new AppApiError('Mã đã hết hạn.', 400, 'OTP_EXPIRED'))
      .mockResolvedValueOnce(EMPTY_SUCCESS)
      .mockResolvedValueOnce(EMPTY_SUCCESS);
    const otpField = await requestOtp(user);
    await user.type(otpField, TEST_OTP);
    await user.type(screen.getByLabelText(/^Mật khẩu mới/i), NEW_PASSWORD);
    await user.type(screen.getByLabelText(/^Xác nhận mật khẩu/i), NEW_PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Lưu mật khẩu mới' }));

    // Lỗi từ Backend được kết nối với trường mã để công nghệ hỗ trợ đọc đúng ngữ cảnh.
    expect(await screen.findByRole('alert')).toHaveTextContent('Mã đã hết hạn.');
    expect(otpField).toHaveAttribute('aria-invalid', 'true');
    // Khi đã qua thời gian chờ, gửi mã mới và kiểm tra mã cũ được xóa khỏi form.
    now.mockReturnValue(Date.now() + 61_000);
    await user.click(await screen.findByRole('button', { name: /^Gửi lại mã$/ }, { timeout: 2_500 }));
    expect(otpField).toHaveValue('');
    expect(screen.getByText(/^Đã gửi mã mới\./)).toHaveAttribute('role', 'status');
    await user.type(otpField, '654321');
    await user.click(screen.getByRole('button', { name: 'Lưu mật khẩu mới' }));

    expect(await screen.findByText(/^Đã đặt lại mật khẩu\./)).toHaveAttribute('role', 'status');
    expect(post).toHaveBeenNthCalledWith(1, '/auth/send-otp', { email: TEST_EMAIL, purpose: 'FORGOT_PASSWORD' });
    expect(post).toHaveBeenLastCalledWith('/auth/forgot-password', {
      email: TEST_EMAIL,
      otp: '654321',
      newPassword: NEW_PASSWORD,
      confirmPassword: NEW_PASSWORD,
    });
    expect(getAccessToken()).toBeNull();
  });

  it('giữ phiên khi nhập sai mật khẩu hiện tại và dọn phiên sau khi đổi thành công', async () => {
    const { user, post } = openPage('/account/change-password');
    post.mockResolvedValueOnce(sessionResponse())
      .mockRejectedValueOnce(new AppApiError('Mật khẩu cũ không đúng', 400, 'PASSWORD_INVALID'))
      .mockResolvedValueOnce(EMPTY_SUCCESS);
    await fillLogin(user);
    const oldPassword = await screen.findByLabelText(/^Mật khẩu hiện tại/i);
    await user.type(oldPassword, 'incorrect-password');
    await user.type(screen.getByLabelText(/^Mật khẩu mới/i), NEW_PASSWORD);
    await user.type(screen.getByLabelText(/^Xác nhận mật khẩu/i), NEW_PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Lưu mật khẩu mới' }));

    // Không kết thúc phiên khi mật khẩu cũ chưa được Backend chấp nhận.
    expect(await screen.findByRole('alert')).toHaveTextContent('Mật khẩu cũ không đúng');
    expect(getAccessToken()).toBe(TEST_TOKEN);
    await user.clear(oldPassword);
    await user.type(oldPassword, TEST_PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Lưu mật khẩu mới' }));

    expect(await screen.findByText(/^Đã đổi mật khẩu\./)).toHaveAttribute('role', 'status');
    expect(post).toHaveBeenLastCalledWith('/auth/change-password', {
      oldPassword: TEST_PASSWORD,
      newPassword: NEW_PASSWORD,
      confirmPassword: NEW_PASSWORD,
    });
    expect(getAccessToken()).toBeNull();
    expect(hasSessionHint()).toBe(false);
  });
});
