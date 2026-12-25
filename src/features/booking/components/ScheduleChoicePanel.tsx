import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CalendarClock } from 'lucide-react';
import { useState } from 'react';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { chooseSchedule, type ScheduleChange } from '../services/refund';

interface ScheduleChoicePanelProps {
  bookingId: number;
  // Không có dữ liệu nghĩa là suất chiếu của đơn chưa từng đổi giờ
  change: ScheduleChange | null | undefined;
  // Chỉ đơn đã trả tiền mới được chọn
  isPaid: boolean;
  // Cách gửi lựa chọn khác, dùng cho khách không tài khoản
  submitChoice?: (action: 'KEEP' | 'REFUND') => Promise<void>;
}

/** Báo giờ chiếu mới và cho chọn giữ vé hoặc hoàn tiền trước hạn. */
export function ScheduleChoicePanel({ bookingId, change, isPaid, submitChoice }: ScheduleChoicePanelProps) {
  // Dùng để tải lại đơn, vé và điểm sau khi chọn
  const client = useQueryClient();
  // Hoàn tiền không lấy lại được vé nên hỏi thêm một bước
  const [isConfirming, setIsConfirming] = useState(false);
  // Gửi lựa chọn lên máy chủ
  const choice = useMutation({
    mutationFn: (action: 'KEEP' | 'REFUND') => (submitChoice ? submitChoice(action) : chooseSchedule(bookingId, action)),
    // Tải lại cả khi lỗi, vì có thể hạn vừa hết hoặc suất vừa bị hủy
    onSettled: () => Promise.all([
      client.invalidateQueries({ queryKey: ['customer-booking'] }),
      client.invalidateQueries({ queryKey: ['customer-bookings'] }),
      client.invalidateQueries({ queryKey: ['customer-tickets'] }),
      client.invalidateQueries({ queryKey: ['customer-ticket'] }),
      client.invalidateQueries({ queryKey: ['admin-booking-detail', bookingId] }),
      client.invalidateQueries({ queryKey: ['admin-bookings'] }),
    ]),
    // Đóng bước hỏi lại sau khi máy chủ đã nhận
    onSuccess: () => setIsConfirming(false),
  });
  // Đơn chưa trả tiền hoặc đã hủy thì không còn gì để chọn
  if (!change || !isPaid) return null;
  // Quá hạn mà chưa chọn thì vé được giữ cho giờ mới
  const canChoose = change.choice === 'PENDING' && Date.parse(change.deadline) > Date.now();
  return (
    <section aria-label="Suất chiếu đổi giờ" className="space-y-3 rounded-lg border border-surface-warning-text/30 bg-surface-warning-bg p-4 text-sm text-surface-warning-text">
      <div className="flex items-start gap-3">
        <CalendarClock className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden />
        <div className="min-w-0 space-y-1">
          <h2 className="font-semibold">Suất chiếu đã đổi sang {formatVietnamDateTime(change.newStartTime)}</h2>
          <p>Giờ cũ: {formatVietnamDateTime(change.oldStartTime)}.</p>
          {/* Nội dung đổi theo việc còn được chọn hay không */}
          <p>{canChoose
            ? `Chọn trước ${formatVietnamDateTime(change.deadline)}. Nếu không chọn, vé vẫn dùng được cho giờ mới.`
            : 'Vé được giữ cho giờ chiếu mới.'}</p>
        </div>
      </div>
      {/* Hiện lý do máy chủ từ chối, ví dụ vé đã soát */}
      {choice.error && <p role="alert" className="font-medium">{choice.error.message}</p>}
      {canChoose && !isConfirming && (
        <div className="flex flex-wrap gap-2">
          <Button isLoading={choice.isPending} onClick={() => choice.mutate('KEEP')}>Giữ vé</Button>
          <Button variant="outline" disabled={choice.isPending} onClick={() => setIsConfirming(true)}>Hoàn tiền</Button>
        </div>
      )}
      {canChoose && isConfirming && (
        <div className="space-y-2">
          <p className="font-medium">Toàn bộ vé trong đơn sẽ bị hủy và không lấy lại được. Tiếp tục hoàn tiền?</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" isLoading={choice.isPending} onClick={() => choice.mutate('REFUND')}>Hủy vé và hoàn tiền</Button>
            <Button variant="outline" disabled={choice.isPending} onClick={() => setIsConfirming(false)}>Quay lại</Button>
          </div>
        </div>
      )}
    </section>
  );
}
