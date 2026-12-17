import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

// Nhóm test kiểm tra nhanh việc khởi chạy component gốc App trên môi trường Vitest
describe('App', () => {
  // Ca kiểm thử xác nhận tiêu đề chính được hiển thị đúng trên DOM
  it('hiển thị tiêu đề chính của ứng dụng đặt vé xem phim', () => {
    // Render component App vào DOM ảo của jsdom
    render(<App />);
    // Tìm phần tử heading cấp 1 khớp với tên ứng dụng
    const headingElement = screen.getByRole('heading', {
      name: /Cinema Booking Platform/i,
    });
    // Khẳng định tiêu đề đã xuất hiện trên tài liệu
    expect(headingElement).toBeInTheDocument();
  });
});
