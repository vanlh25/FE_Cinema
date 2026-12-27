import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../../app/router';
import {
  AuthContext,
  type IAuthContextValue,
} from '../../../core/auth/authContextInstance';
import { AppApiError } from '../../../core/types/api.types';
import { EUserRole, EUserStatus, type IAuthUser } from '../../../core/types/auth.types';
import * as statisticsService from '../services/statisticsService';

// Giữ nguyên các hàm parse/format thuần túy, chỉ mock 3 hàm gọi HTTP API thống kê.
vi.mock('../services/statisticsService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/statisticsService')>();
  return {
    ...actual,
    fetchDashboardSummary: vi.fn(),
    fetchRevenueStatistics: vi.fn(),
    fetchMoviePerformance: vi.fn(),
  };
});

const fetchSummaryMock = vi.mocked(statisticsService.fetchDashboardSummary);
const fetchRevenueMock = vi.mocked(statisticsService.fetchRevenueStatistics);
const fetchMoviesPerfMock = vi.mocked(statisticsService.fetchMoviePerformance);

const ADMIN_USER: IAuthUser = {
  id: 1,
  email: 'admin@cinepulse.test',
  fullName: 'Quản Trị Viên',
  role: EUserRole.ADMIN,
  phone: '0901234567',
  status: EUserStatus.ACTIVE,
  loyaltyPoints: 0,
};

const CUSTOMER_USER: IAuthUser = {
  ...ADMIN_USER,
  id: 2,
  email: 'customer@cinepulse.test',
  fullName: 'Khách Hàng',
  role: EUserRole.CUSTOMER,
};

function UrlProbe() {
  const { pathname, search } = useLocation();
  return <output aria-label="Đường dẫn hiện tại">{pathname + search}</output>;
}

function renderDashboard(url = '/admin', user: IAuthUser | null = ADMIN_USER) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const authValue: IAuthContextValue = {
    user,
    isAuthenticated: Boolean(user),
    isInitializing: false,
    setSession: vi.fn(),
    updateProfileIdentity: vi.fn(),
    clearSession: vi.fn(),
    logout: vi.fn(),
    refreshSession: vi.fn(),
  };

  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext value={authValue}>
        <MemoryRouter initialEntries={[url]}>
          <AppRouter />
          <UrlProbe />
        </MemoryRouter>
      </AuthContext>
    </QueryClientProvider>,
  );

  return userEvent.setup();
}

describe('AdminDashboardPage (P6.01)', () => {
  beforeEach(() => {
    fetchSummaryMock.mockReset();
    fetchRevenueMock.mockReset();
    fetchMoviesPerfMock.mockReset();
  });

  it('chặn người dùng không phải ADMIN vào /admin và điều hướng sang /403', async () => {
    renderDashboard('/admin', CUSTOMER_USER);
    expect(await screen.findByText('Bạn không có quyền truy cập trang này')).toBeInTheDocument();
    expect(fetchSummaryMock).not.toHaveBeenCalled();
    expect(fetchRevenueMock).not.toHaveBeenCalled();
    expect(fetchMoviesPerfMock).not.toHaveBeenCalled();
  });

  it('hiển thị KPI tổng quan, biểu đồ doanh thu, đồng bộ bộ lọc kỳ lên URL và phân trang phim', async () => {
    fetchSummaryMock.mockResolvedValue({
      revenue: 125_000_000,
      tickets: 1250,
      cinemas: 4,
      activeMovies: 6,
    });
    fetchRevenueMock.mockImplementation(async (params) => {
      if (params.timeFrame === 'day') {
        return Array.from({ length: 16 }, (_, index) => ({
          period: `2026-12-${String(index + 1).padStart(2, '0')}`,
          revenue: (index + 1) * 500_000,
        }));
      }
      return [
        { period: '2026-11', revenue: 45_000_000 },
        { period: '2026-12', revenue: 80_000_000 },
      ];
    });
    fetchMoviesPerfMock.mockImplementation(async (page) => ({
      items: [
        {
          id: page === 1 ? 10 : 20,
          title: page === 1 ? 'Địa Đạo' : 'Mưa Đỏ',
          poster: null,
          ticketsSold: page === 1 ? 500 : 120,
          revenue: page === 1 ? 55_000_000 : 12_000_000,
          occupancyRate: page === 1 ? 78 : 25,
        },
      ],
      pagination: { page, pageSize: 10, totalItems: 11, totalPages: 2 },
    }));

    const user = renderDashboard('/admin');

    // Xác minh 4 thẻ KPI và đơn vị hiển thị chính xác.
    expect((await screen.findAllByText(/125\.000\.000/)).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('1.250 vé')).toBeInTheDocument();
    expect(screen.getByText('4 rạp')).toBeInTheDocument();
    expect(screen.getByText('6 phim')).toBeInTheDocument();
    expect(screen.getByText(/Đơn vị: VND/)).toBeInTheDocument();
    expect(screen.getByText('Địa Đạo')).toBeInTheDocument();
    expect(screen.getByText('78%')).toBeInTheDocument();

    // Đổi khung thời gian sang Theo ngày (16 kỳ) và kiểm tra URL đồng bộ.
    await user.click(screen.getByRole('button', { name: 'Theo ngày' }));
    await waitFor(() => {
      expect(screen.getByLabelText('Đường dẫn hiện tại')).toHaveTextContent('/admin?timeFrame=day');
    });
    expect(await screen.findByRole('button', { name: /16\/12\/2026/ })).toBeInTheDocument();

    // Chuyển sang xem bảng số liệu chi tiết rồi quay lại biểu đồ.
    await user.click(screen.getByRole('button', { name: 'Xem bảng' }));
    expect(screen.getByRole('columnheader', { name: 'Kỳ thống kê' })).toBeInTheDocument();

    // Chuyển trang bảng hiệu suất phim sang trang 2 và giữ nguyên bộ lọc kỳ trên URL.
    await user.click(screen.getByRole('button', { name: 'Sau' }));
    expect(await screen.findByText('Mưa Đỏ')).toBeInTheDocument();
    expect(screen.getByLabelText('Đường dẫn hiện tại')).toHaveTextContent('moviePage=2');
    expect(screen.getByLabelText('Đường dẫn hiện tại')).toHaveTextContent('timeFrame=day');
  });

  it('xử lý dữ liệu bằng 0, kỳ rỗng, lỗi khoảng ngày và thử lại độc lập khi 1 khối lỗi', async () => {
    fetchSummaryMock.mockResolvedValue({
      revenue: 0,
      tickets: 0,
      cinemas: 0,
      activeMovies: 0,
    });
    fetchRevenueMock
      .mockRejectedValueOnce(new AppApiError('Máy chủ thống kê tạm bận.', 503, 'STATISTICS_ERROR'))
      .mockResolvedValue([
        { period: '2026-12', revenue: 0 },
      ]);
    fetchMoviesPerfMock.mockResolvedValue({
      items: [],
      pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 0 },
    });

    const user = renderDashboard('/admin?startDate=2026-12-01&endDate=2026-12-31');

    // Khối summary bằng 0 và bảng phim rỗng vẫn hiển thị bình thường khi khối doanh thu lỗi.
    expect(await screen.findByText('0 vé')).toBeInTheDocument();
    expect(screen.getByText('Chưa có dữ liệu hiệu suất phim')).toBeInTheDocument();
    expect(await screen.findByText('Máy chủ thống kê tạm bận.')).toBeInTheDocument();

    // Bấm Thử lại khối doanh thu -> trả kỳ có giá trị bằng 0 an toàn.
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('button', { name: /12\/2026: 0/ })).toBeInTheDocument();

    // Chọn Từ ngày > Đến ngày -> hiện cảnh báo và không gọi API với khoảng ngày sai.
    const callCountBeforeInvalidDate = fetchRevenueMock.mock.calls.length;
    const startInput = screen.getByLabelText('Từ ngày');
    fireEvent.change(startInput, { target: { value: '2027-01-15' } });
    expect(await screen.findByText('Ngày bắt đầu không được lớn hơn ngày kết thúc.')).toBeInTheDocument();
    expect(fetchRevenueMock).toHaveBeenCalledTimes(callCountBeforeInvalidDate);
  });
});
