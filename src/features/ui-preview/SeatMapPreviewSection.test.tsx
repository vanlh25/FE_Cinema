import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SeatMapPreviewSection } from './SeatMapPreviewSection';

// Bộ Unit Test kiểm tra tương tác thật trên Sơ đồ ghế 6 trạng thái của trang /ui-preview
describe('SeatMapPreviewSection', () => {
  // Kiểm tra cho phép bấm chọn thử cả 3 hạng ghế Thường, VIP và Ghế Đôi, đồng thời tính đúng tổng tiền
  it('cho phép chọn thử cả Ghế Thường, Ghế VIP và Ghế Đôi và cập nhật tổng tiền chính xác', async () => {
    // Khởi tạo trình mô phỏng thao tác bấm chuột thật
    const user = userEvent.setup();
    render(<SeatMapPreviewSection />);

    // Mặc định ban đầu đã chọn sẵn 2 ghế VIP (D5, D6) = 220.000 ₫
    expect(screen.getByTestId('seat-preview-total')).toHaveTextContent(
      '220.000',
    );

    // Chọn thêm 1 Ghế Thường (A1 = 85.000 ₫) -> tổng 305.000 ₫
    const standardSeat = screen.getByRole('button', { name: /Ghế A1,/i });
    await user.click(standardSeat);
    expect(standardSeat).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('seat-preview-total')).toHaveTextContent(
      '305.000',
    );

    // Chọn thêm 1 Ghế VIP (C1 = 110.000 ₫) -> tổng 415.000 ₫
    const vipSeat = screen.getByRole('button', { name: /Ghế C1,/i });
    await user.click(vipSeat);
    expect(vipSeat).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('seat-preview-total')).toHaveTextContent(
      '415.000',
    );

    // Chọn thêm 1 Ghế Đôi Sweetbox (F1 = 210.000 ₫) -> tổng 625.000 ₫
    const coupleSeat = screen.getByRole('button', { name: /Ghế F1,/i });
    await user.click(coupleSeat);
    expect(coupleSeat).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('seat-preview-total')).toHaveTextContent(
      '625.000',
    );
  });

  // Kiểm tra ghế Đang có người giữ (HELD) và Đã bán (SOLD) đều bị vô hiệu hóa không bấm được
  it('khóa tương tác đối với ghế Đang có người giữ và ghế Đã bán', () => {
    render(<SeatMapPreviewSection />);

    // Ghế B4 ở trạng thái HELD phải bị disabled
    const heldSeat = screen.getByRole('button', { name: /Ghế B4,/i });
    expect(heldSeat).toBeDisabled();

    // Ghế A4 ở trạng thái SOLD phải bị disabled
    const soldSeat = screen.getByRole('button', { name: /Ghế A4,/i });
    expect(soldSeat).toBeDisabled();
  });
});
