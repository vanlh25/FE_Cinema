import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearAccessToken } from '../core/auth/tokenStore';
import { App } from './App';

// Nhóm test kiểm tra định tuyến khởi chạy của component gốc App
describe('App', () => {
  // Đảm bảo trạng thái phiên sạch sẽ trước mỗi ca kiểm thử
  beforeEach(() => {
    clearAccessToken();
  });

  // Xác nhận màn hình trang chủ hiển thị đúng tiêu đề và các liên kết chính
  it('hiển thị trang chủ CinePulse với liên kết xem phim và đăng nhập', () => {
    // Render App bên trong MemoryRouter tại đường dẫn gốc '/'
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );
    // Tìm tiêu đề chính cấp 1 trên màn hình trang chủ
    const headingElement = screen.getByRole('heading', {
      name: /Đặt vé xem phim và soát vé trực tuyến/i,
    });
    // Khẳng định tiêu đề đã xuất hiện trên DOM
    expect(headingElement).toBeInTheDocument();
    // Khẳng định nút điều hướng sang danh sách phim và đăng nhập có mặt
    expect(
      screen.getByRole('link', { name: /Xem phim đang chiếu/i }),
    ).toHaveAttribute('href', '/movies');
    expect(
      screen.getByRole('link', { name: /Đăng nhập tài khoản/i }),
    ).toHaveAttribute('href', '/login');
  });

  // Xác nhận đường dẫn không tồn tại hiển thị trang 404 thân thiện
  it('hiển thị màn hình 404 khi truy cập đường dẫn không tồn tại', () => {
    // Render App tại 1 URL sai bất kỳ
    render(
      <MemoryRouter initialEntries={['/duong-dan-khong-ton-tai']}>
        <App />
      </MemoryRouter>,
    );
    // Khẳng định tiêu đề lỗi 404 hiển thị rõ ràng
    expect(
      screen.getByRole('heading', {
        name: /Không tìm thấy trang bạn yêu cầu/i,
      }),
    ).toBeInTheDocument();
  });
});
