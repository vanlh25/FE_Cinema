import type { ImpactQuestion } from '../hooks/useImpactConfirm';
import { Button } from './Button';
import { Modal } from './Modal';

/** Hộp thoại cho quản lý thấy số suất và vé bị ảnh hưởng trước khi đồng ý. */
export function ImpactConfirmModal({ question }: { question: ImpactQuestion }) {
  return (
    // Đóng bằng bất kỳ cách nào cũng được tính là không đồng ý
    <Modal isOpen={question !== null} onClose={() => question?.answer(false)} size="sm" shouldCloseOnBackdrop={false}>
      <Modal.Header title="Thao tác này ảnh hưởng tới suất chiếu" />
      <Modal.Body>
        {/* Số liệu do máy chủ tính tại thời điểm bấm lưu */}
        <p className="leading-relaxed text-app-text">{question?.message}</p>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="ghost" onClick={() => question?.answer(false)}>Quay lại</Button>
        <Button variant="danger" onClick={() => question?.answer(true)}>Tôi hiểu, tiếp tục</Button>
      </Modal.Footer>
    </Modal>
  );
}
