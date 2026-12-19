import { render, screen } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearAccessToken } from '../core/auth/tokenStore';
import { App } from './App';
import { createAppQueryClient } from '../core/query/queryClient';

vi.mock('../features/home/services/homeService', () => ({
  fetchHomePageData: vi.fn(async () => ({
    nowShowing: [],
    comingSoon: [],
    stats: { totalCinemas: 0, todayShowtimes: 0, totalNowShowing: 0, totalComingSoon: 0 },
    upcomingShowtimes: [],
    activePromotions: [],
    audiencePick: null,
  })),
}));

// Nhóm test kiểm tra định tuyến khởi chạy của component gốc App
describe('App', () => {
  // Đảm bảo trạng thái phiên sạch sẽ trước mỗi ca kiểm thử
  beforeEach(() => {
    clearAccessToken();
  });

  // Xác nhận Trang chủ mới tải dữ liệu và vẫn giữ liên kết đăng nhập trong layout.
  it('hiển thị trang chủ CinePulse với trạng thái rỗng và liên kết đăng nhập', async () => {
    // Render App bên trong MemoryRouter tại đường dẫn gốc '/'
    render(
      <QueryClientProvider client={createAppQueryClient()}>
        <MemoryRouter initialEntries={['/']}>
          <App />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    // Tìm tiêu đề chính cấp 1 trên màn hình trang chủ
    const headingElement = await screen.findByRole('heading', { name: /Trang chủ chưa có dữ liệu|Đang chiếu/i });
    // Khẳng định tiêu đề đã xuất hiện trên DOM
    expect(headingElement).toBeInTheDocument();
    // Khẳng định nút điều hướng sang danh sách phim và đăng nhập có mặt
    expect(
      screen.getByRole('link', { name: /^Đăng nhập$/i }),
    ).toHaveAttribute('href', '/login');
  });

  // Xác nhận đường dẫn không tồn tại hiển thị trang 404 thân thiện
  it('hiển thị màn hình 404 khi truy cập đường dẫn không tồn tại', () => {
    // Render App tại 1 URL sai bất kỳ
    render(
      <QueryClientProvider client={createAppQueryClient()}>
        <MemoryRouter initialEntries={['/duong-dan-khong-ton-tai']}>
          <App />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    // Khẳng định tiêu đề lỗi 404 hiển thị rõ ràng
    expect(
      screen.getByRole('heading', {
        name: /Không tìm thấy trang bạn yêu cầu/i,
      }),
    ).toBeInTheDocument();
  });
});
