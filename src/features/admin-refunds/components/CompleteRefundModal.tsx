import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { formatCurrencyVnd } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { REFUND_METHOD_LABELS } from '../../booking/services/refund';
import { completeRefundSchema, type AdminRefund, type CompleteRefundValues } from '../types/adminRefunds.types';

interface CompleteRefundModalProps {
  refund: AdminRefund;
  isSubmitting: boolean;
  error: Error | null;
  onClose: () => void;
  onSubmit: (values: CompleteRefundValues) => void;
}

/** Ghi lại mã giao dịch sau khi quản lý đã chuyển tiền ở ngoài hệ thống. */
export function CompleteRefundModal({ refund, isSubmitting, error, onClose, onSubmit }: CompleteRefundModalProps) {
  // Kiểm tra dữ liệu ngay trên form trước khi gửi
  const { register, handleSubmit, formState: { errors } } = useForm<CompleteRefundValues>({
    resolver: zodResolver(completeRefundSchema),
    defaultValues: { refundCode: '', note: '' },
  });
  return (
    <Modal isOpen onClose={onClose} size="sm" shouldCloseOnBackdrop={!isSubmitting}>
      <Modal.Header title="Ghi nhận đã hoàn tiền" description="Chỉ bấm xác nhận sau khi bạn đã chuyển tiền cho khách." />
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Modal.Body className="space-y-4">
          {/* Nhắc lại số tiền và nơi khách đã trả để đối chiếu */}
          <dl className="space-y-2 rounded-lg border border-app-border bg-app-subtle p-3 text-app-text">
            <div className="flex justify-between gap-3"><dt>Mã đơn</dt><dd className="break-all font-mono font-semibold">{refund.booking.bookingCode}</dd></div>
            <div className="flex justify-between gap-3"><dt>Khách đã trả qua</dt><dd>{REFUND_METHOD_LABELS[refund.method]}</dd></div>
            <div className="flex justify-between gap-3"><dt>Số tiền hoàn</dt><dd className="font-semibold font-tabular">{formatCurrencyVnd(refund.amount)}</dd></div>
          </dl>
          <Input label="Mã giao dịch hoàn tiền" maxLength={100} autoComplete="off" error={errors.refundCode?.message} {...register('refundCode')} />
          <Input label="Ghi chú (không bắt buộc)" maxLength={500} autoComplete="off" error={errors.note?.message} {...register('note')} />
          {/* Ví dụ quản lý khác vừa ghi nhận khoản này */}
          {error && <p role="alert" className="rounded-lg bg-surface-danger-bg p-3 text-surface-danger-text">{error.message}</p>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" disabled={isSubmitting} onClick={onClose}>Quay lại</Button>
          <Button type="submit" isLoading={isSubmitting}>Xác nhận đã hoàn</Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
