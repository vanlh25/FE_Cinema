import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../../app/router';
import { httpClient } from '../../../core/api/httpClient';
import { AuthContext } from '../../../core/auth/authContextInstance';
import { AppApiError } from '../../../core/types/api.types';
import { EUserRole, EUserStatus } from '../../../core/types/auth.types';
import { openPaymentGateway, parseGatewayUrl } from '../services/paymentRedirect';
import type { PaymentStatus } from '../types/payment.types';

// Không mở cổng bên ngoài; vẫn dùng kiểm tra URL và các route thật.
vi.mock('../services/paymentRedirect', async (original) => ({
  ...await original<typeof import('../services/paymentRedirect')>(),
  openPaymentGateway: vi.fn(),
}));

const code = 'BK-QA-42';
const resultPath = '/booking/payment-result?bookingCode=' + code;
const checkoutPath = '/booking/payment?bookingId=42';
const status = { bookingId: 42, bookingCode: code, status: 'PENDING' as const };
const receipt = { bookingId: 42, bookingCode: code, totalAmount: 174_000, discountAmount: 6_000, expiredAt: '2099-01-01T00:00:00Z', secondsRemaining: 300, seats: [], concessions: [] };
const guest = { id: 7, email: 'checkout@example.test', fullName: 'Khách thử', role: EUserRole.CUSTOMER, status: EUserStatus.ACTIVE, phone: null, loyaltyPoints: 0 };
const ok = (data: unknown) => ({ data: { success: true, data } });

/** Đọc URL đang hoạt động mà không đi khỏi MemoryRouter. */
function LocationProbe() {
  const location = useLocation();
  return <output aria-label="URL hiện tại">{location.pathname + location.search}</output>;
}

/** Trong test, account và response là dữ liệu mô phỏng, không gọi cổng thật. */
function openPayment(path: string, isAuthenticated = true) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={{
        user: isAuthenticated ? guest : null, isAuthenticated, isInitializing: false,
        setSession: vi.fn(), updateProfileIdentity: vi.fn(), clearSession: vi.fn(), logout: vi.fn(), refreshSession: vi.fn(),
      }}>
        <MemoryRouter initialEntries={[path]}><AppRouter /><LocationProbe /></MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), ...view };
}

// Giữ kiểu phương thức Axios được suy ra, không dùng ép kiểu.
const spyGet = () => vi.spyOn(httpClient, 'get');
const spyPost = () => vi.spyOn(httpClient, 'post');
const gateway = vi.mocked(openPaymentGateway);

describe('Thanh toán khách hàng', () => {
  let get: ReturnType<typeof spyGet>;
  let post: ReturnType<typeof spyPost>;
  let serverStatus: PaymentStatus;
  let amount: number;

  beforeEach(() => {
    gateway.mockClear();
    serverStatus = status;
    amount = receipt.totalAmount;
    get = spyGet().mockImplementation(async (path) => {
      if (path === '/notifications/unread-count') return ok({ count: 0 });
      return path.startsWith('/payments/prepare/') ? ok({ ...receipt, totalAmount: amount }) : ok(serverStatus);
    });
    post = spyPost();
  });
  afterEach(() => vi.restoreAllMocks());

  it('bỏ qua cờ thành công trên URL, tự đọc PENDING rồi PAID và reload theo mã', async () => {
    // Kết quả chỉ đổi sau khi dữ liệu backend xác nhận PAID.
    const view = openPayment(resultPath + '&status=PAID&success=true');
    expect(await screen.findByRole('heading', { name: 'Đang chờ xác nhận thanh toán' })).toBeInTheDocument();
    expect(screen.queryByText('Thanh toán thành công')).not.toBeInTheDocument();
    serverStatus = { ...status, status: 'PAID', paymentMethod: 'VNPAY', transactionCode: 'QA-TRANSFER' };
    expect(await screen.findByRole('heading', { name: 'Thanh toán thành công' }, { timeout: 5_000 })).toBeInTheDocument();
    expect(screen.getByText('QA-TRANSFER')).toBeInTheDocument();
    view.unmount();
    openPayment(resultPath);
    expect(await screen.findByText('QA-TRANSFER')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  }, 8_000);

  it.each(['FAILED', 'EXPIRED'] as const)('hiển thị %s từ API và không cho thanh toán lại trên đơn đã kết thúc', async (endState) => {
    serverStatus = { ...status, status: endState };
    openPayment(resultPath + '&success=true');
    expect(await screen.findByRole('heading', { name: endState === 'FAILED' ? 'Thanh toán không thành công' : 'Đơn đặt vé đã hết hạn' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Về bước thanh toán' })).not.toBeInTheDocument();
  });

  it('trả hỏng nhưng đơn còn hạn thì mời chọn cách thanh toán khác', async () => {
    serverStatus = { ...status, isLastAttemptFailed: true, expiredAt: '2099-01-01T00:00:00Z' };
    const { user } = openPayment(resultPath);
    expect(await screen.findByRole('heading', { name: 'Thanh toán chưa thành công' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Chọn cách thanh toán khác' }));
    expect(await screen.findByRole('radio', { name: /^Thẻ quốc tế/ })).toBeEnabled();
    expect(screen.getByText(/Ghế vẫn được giữ/)).toBeInTheDocument();
  });

  it('báo khoản tiền sẽ được hoàn khi tiền về sau lúc đơn hết hạn', async () => {
    serverStatus = { ...status, status: 'EXPIRED', hasPendingRefund: true };
    openPayment(resultPath);
    expect(await screen.findByText(/đang chờ hoàn lại cho bạn/)).toBeInTheDocument();
  });

  it('không mở cổng mới khi máy chủ phát hiện lần trước đã trả tiền', async () => {
    post.mockImplementationOnce(async () => {
      serverStatus = { ...status, status: 'PAID' };
      return ok({ bookingId: 42, payUrl: '', paymentRequired: false });
    });
    const { user } = openPayment(checkoutPath);
    await user.click(await screen.findByRole('radio', { name: /^Thẻ quốc tế/ }));
    await user.click(screen.getByRole('button', { name: 'Tiếp tục thanh toán' }));
    expect(await screen.findByText('Thanh toán thành công')).toBeInTheDocument();
    expect(gateway).not.toHaveBeenCalled();
  });

  it('hiện lý do khi yêu cầu trước còn đang xử lý', async () => {
    post.mockRejectedValueOnce(new AppApiError('Yêu cầu thanh toán trước đang được xử lý', 409, 'PAYMENT_IN_PROGRESS'));
    const { user } = openPayment(checkoutPath);
    await user.click(await screen.findByRole('radio', { name: /^MoMo/ }));
    await user.click(screen.getByRole('button', { name: 'Tiếp tục thanh toán' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('đang được xử lý');
  });

  it('không lộ trạng thái hay mã giao dịch khi mã không thuộc tài khoản', async () => {
    get.mockRejectedValue(new AppApiError('Dữ liệu chỉ của tài khoản khác', 403, 'FORBIDDEN'));
    openPayment('/booking/payment-result?bookingCode=BK-OTHER-99');
    expect(await screen.findByText('Không tìm thấy đơn trong tài khoản này')).toBeInTheDocument();
    expect(screen.queryByText(/BK-OTHER-99|Dữ liệu chỉ/ , { selector: 'main *' })).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/payments/status-by-code/BK-OTHER-99', expect.anything());
  });

  it('không tải API nếu thiếu mã và báo cách mở lại đơn khi hết phiên đăng nhập', async () => {
    const view = openPayment('/booking/payment-result?success=true');
    expect(await screen.findByText('Thiếu mã đơn thanh toán')).toBeInTheDocument();
    expect(get.mock.calls.some(([path]) => path.startsWith('/payments/'))).toBe(false);
    view.unmount();
    get.mockRejectedValue(new AppApiError('Vui lòng đăng nhập', 401, 'UNAUTHORIZED'));
    openPayment(resultPath, false);
    expect(await screen.findByText('Không mở được đơn trên trình duyệt này')).toBeInTheDocument();
  });

  it.each([
    ['MOMO', /^MoMo/, 'https://test-payment.momo.vn/pay/token'],
    ['STRIPE', /^Thẻ quốc tế/, 'https://checkout.stripe.com/c/pay/cs_test_a1#fid'],
    ['PAYPAL', /^PayPal/, 'https://www.sandbox.paypal.com/checkoutnow?token=sandbox-order'],
  ] as const)('mở link %s trả từ backend, không gửi số tiền và không gửi lặp', async (method, label, payUrl) => {
    post.mockResolvedValue(ok({ bookingId: 42, payUrl, paymentRequired: true }));
    const { user } = openPayment(checkoutPath + '&totalAmount=1');
    expect(await screen.findByText(/174.000/)).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: /tiền mặt|cash/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: label }));
    await user.dblClick(screen.getByRole('button', { name: 'Tiếp tục thanh toán' }));
    expect(gateway).toHaveBeenCalledExactlyOnceWith(payUrl);
    expect(post).toHaveBeenCalledExactlyOnceWith('/payments/checkout', { bookingId: 42, method }, expect.anything());
  });

  it('mở lại trang chọn cổng không tự tạo giao dịch và giữ phương thức backend đã ghi', async () => {
    serverStatus = { ...status, paymentMethod: 'PAYPAL' };
    openPayment(checkoutPath);
    expect(await screen.findByRole('radio', { name: /^PayPal/ })).toBeChecked();
    expect(post).not.toHaveBeenCalled();
  });

  it('không cho chọn VNPay kể cả khi đơn cũ từng mở cổng này', async () => {
    serverStatus = { ...status, paymentMethod: 'VNPAY' };
    openPayment(checkoutPath);
    expect(await screen.findByRole('radio', { name: /^Thẻ quốc tế/ })).toBeEnabled();
    expect(screen.queryByRole('radio', { name: /VNPay/ })).not.toBeInTheDocument();
    // Cổng cũ bị ẩn thì chưa chọn gì, khách phải tự chọn cổng khác.
    expect(screen.getByRole('button', { name: 'Tiếp tục thanh toán' })).toBeDisabled();
  });

  it('nói rõ khi số tiền quá nhỏ để trả bằng thẻ', async () => {
    post.mockRejectedValueOnce(new AppApiError('Số tiền quá nhỏ để trả bằng thẻ', 400, 'PAYMENT_AMOUNT_TOO_SMALL'));
    const { user } = openPayment(checkoutPath);
    await user.click(await screen.findByRole('radio', { name: /^Thẻ quốc tế/ }));
    await user.click(screen.getByRole('button', { name: 'Tiếp tục thanh toán' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('quá nhỏ');
  });

  it('xác nhận đơn 0 đồng rồi vẫn đọc kết quả từ server, không mở cổng', async () => {
    amount = 0;
    post.mockImplementationOnce(async () => {
      serverStatus = { ...status, status: 'PAID' };
      return ok({ bookingId: 42, payUrl: '', paymentRequired: false });
    });
    const { user } = openPayment(checkoutPath);
    expect(await screen.findByText('Không cần thanh toán')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Xác nhận đơn 0 ₫' }));
    expect(await screen.findByText('Thanh toán thành công')).toBeInTheDocument();
    expect(screen.getByLabelText('URL hiện tại')).toHaveTextContent(resultPath);
    expect(gateway).not.toHaveBeenCalled();
    expect(get.mock.calls.some(([url]) => url === '/payments/status-by-code/' + code)).toBe(true);
  });

  it('không chuyển hướng tới địa chỉ ngoài cổng đã chọn', async () => {
    post.mockResolvedValue(ok({ bookingId: 42, payUrl: 'https://paypal.com.example.test/return', paymentRequired: true }));
    const { user } = openPayment(checkoutPath);
    await user.click(await screen.findByRole('radio', { name: /^PayPal/ }));
    await user.click(screen.getByRole('button', { name: 'Tiếp tục thanh toán' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Không xác minh được địa chỉ');
    expect(gateway).not.toHaveBeenCalled();
    expect(parseGatewayUrl('javascript:alert(1)', 'PAYPAL')).toBeNull();
    expect(parseGatewayUrl('https://sandbox.vnpayment.vn/pay', 'MOMO')).toBeNull();
    expect(parseGatewayUrl('https://stripe.com.example.test/pay', 'STRIPE')).toBeNull();
  });

  it('khi mạng lỗi không tự gửi lại và đọc lại trạng thái để phục hồi', async () => {
    post.mockImplementationOnce(async () => {
      serverStatus = { ...status, status: 'PAID' };
      throw new AppApiError('Mất kết nối', 0, 'NETWORK_ERROR');
    });
    const { user } = openPayment(checkoutPath);
    await user.click(await screen.findByRole('radio', { name: /^MoMo/ }));
    await user.click(screen.getByRole('button', { name: 'Tiếp tục thanh toán' }));
    expect(await screen.findByText('Thanh toán thành công')).toBeInTheDocument();
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
  });
});
