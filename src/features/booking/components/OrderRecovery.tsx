import { Button } from '../../../shared/components/Button';

interface OrderRecoveryProps {
  isWorking: boolean;
  feedback: string;
  // Ghế còn giữ nên quay lại tóm tắt đơn được.
  canResume: boolean;
  // Ghế đã hết hạn, phải chọn lại từ đầu.
  canChooseAgain: boolean;
  onCheck: () => void;
  onResume: () => void;
  onChooseAgain: () => void;
}

/** Màn đối chiếu khi chưa biết đơn đã được tạo hay chưa; không bao giờ tự gửi lại yêu cầu tạo đơn. */
export function OrderRecovery({ isWorking, feedback, canResume, canChooseAgain, onCheck, onResume, onChooseAgain }: OrderRecoveryProps) {
  // Câu mặc định theo việc đang kiểm tra hay đang chờ khách bấm.
  const fallback = isWorking
    ? 'Đang đối chiếu đơn với máy chủ.'
    : 'Chưa nhận được kết quả tạo đơn. Hãy kiểm tra trạng thái trước khi thử lại.';
  return (
    <section className="space-y-4 rounded-xl border border-app-border bg-app-surface p-5">
      <h2 className="text-xl font-semibold">{isWorking ? 'Đang xác nhận đơn' : 'Kiểm tra đơn đặt vé'}</h2>
      <p className="text-sm text-app-secondary">{feedback || fallback}</p>
      {!isWorking && (
        <div className="flex flex-wrap gap-3">
          <Button onClick={onCheck}>Kiểm tra lại</Button>
          {canResume && <Button variant="outline" onClick={onResume}>Quay lại tóm tắt</Button>}
          {canChooseAgain && <Button variant="outline" onClick={onChooseAgain}>Quay lại chọn ghế</Button>}
        </div>
      )}
    </section>
  );
}
