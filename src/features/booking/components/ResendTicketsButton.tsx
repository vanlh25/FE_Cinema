import { useMutation } from '@tanstack/react-query';
import { Mail } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import type { ResendResult } from '../types/booking.types';

/** Nút gửi lại vé qua email, dùng chung cho khách, nhân viên và quản lý. */
export function ResendTicketsButton({ onSend }: { onSend: () => Promise<ResendResult> }) {
  // Máy chủ giới hạn số lần gửi, ở đây chỉ hiện kết quả.
  const resend = useMutation({ mutationFn: onSend });
  return (
    <div className="space-y-2">
      <Button variant="outline" isLoading={resend.isPending} leftIcon={<Mail className="h-4 w-4" strokeWidth={1.75} />} onClick={() => resend.mutate()}>
        Gửi lại vé qua email
      </Button>
      {resend.isSuccess && <p role="status" className="text-sm text-surface-success-text">Đã gửi vé tới {resend.data.email}.</p>}
      {resend.isError && <p role="alert" className="text-sm text-surface-danger-text">{resend.error.message}</p>}
    </div>
  );
}
