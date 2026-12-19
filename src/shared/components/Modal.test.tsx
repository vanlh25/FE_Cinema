import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Button } from './Button';
import { Modal } from './Modal';

// Component thử nghiệm mở và đóng Modal để kiểm tra tương tác phím Escape và trả focus
function ModalTestHarness() {
  // Quản lý trạng thái mở hộp thoại
  const [isOpen, setIsOpen] = useState<boolean>(false);

  return (
    <div>
      <Button onClick={() => setIsOpen(true)}>Mở hộp thoại</Button>
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <Modal.Header title="Xác nhận đặt vé" />
        <Modal.Body>Nội dung kiểm thử hộp thoại.</Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" onClick={() => setIsOpen(false)}>
            Hủy bỏ
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

// Bộ Unit Test cho Compound Component Modal chuẩn accessibility
describe('Modal', () => {
  // Kiểm tra mở hộp thoại, hiển thị role="dialog", đóng bằng phím Escape và trả lại focus cho nút mở
  it('mở đúng dialog qua Portal, đóng khi nhấn Escape và trả focus về nút mở', async () => {
    // Khởi tạo trình mô phỏng thao tác người dùng
    const user = userEvent.setup();
    render(<ModalTestHarness />);

    // Tìm nút mở hộp thoại và bấm chuột
    const openButton = screen.getByRole('button', { name: 'Mở hộp thoại' });
    await user.click(openButton);

    // Khẳng định dialog đã xuất hiện với tiêu đề liên kết aria-labelledby
    expect(
      screen.getByRole('dialog', { name: 'Xác nhận đặt vé' }),
    ).toBeInTheDocument();

    // Nhấn phím Escape để đóng hộp thoại
    await user.keyboard('{Escape}');

    // Khẳng định dialog đã đóng và focus quay trở về đúng nút mở ban đầu
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(openButton).toHaveFocus();
  });
});
