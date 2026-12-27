import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';
import { AGE_RATINGS, type AgeRating } from '../../../shared/utils/ageRating';

// Phim đang đặt và hai lựa chọn của khách.
interface AgeConfirmModalProps {
  isOpen: boolean;
  rating: AgeRating;
  movieTitle: string;
  onClose: () => void;
  onConfirm: () => void;
}

/** Hỏi độ tuổi trước khi giữ ghế, vì rạp có quyền từ chối người xem không đủ tuổi. */
export function AgeConfirmModal({ isOpen, rating, movieTitle, onClose, onConfirm }: AgeConfirmModalProps) {
  const { description, confirm } = AGE_RATINGS[rating];
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <Modal.Header title={'Phim phân loại ' + rating} description={movieTitle} />
      <Modal.Body>
        <p className="text-sm leading-relaxed text-app-text">{description}</p>
        <p className="mt-3 text-sm leading-relaxed text-app-secondary">
          Rạp có thể kiểm tra giấy tờ khi soát vé. Vé đã thanh toán không được hoàn nếu người xem không đủ tuổi.
        </p>
        <p className="mt-3 text-sm font-semibold text-app-text">{confirm}</p>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="ghost" onClick={onClose}>Quay lại</Button>
        <Button onClick={onConfirm}>Tôi xác nhận</Button>
      </Modal.Footer>
    </Modal>
  );
}
