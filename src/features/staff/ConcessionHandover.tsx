import { useMutation } from '@tanstack/react-query';
import { formatVietnamDateTime } from '../../core/utils/formatters';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { deliverConcessions } from './staffApi';

interface ConcessionHandoverProps {
  bookingId: number;
  items: { name: string; quantity: number }[];
  // Trống khi chưa giao.
  deliveredAt: string | null;
  // Đơn chưa trả tiền hoặc đã hủy thì không giao.
  canDeliver: boolean;
  onChanged: () => void;
}

/** Bắp nước của đơn và nút ghi nhận đã giao, để khách không nhận hai lần. */
export function ConcessionHandover({ bookingId, items, deliveredAt, canDeliver, onChanged }: ConcessionHandoverProps) {
  const deliver = useMutation({
    mutationFn: () => deliverConcessions(bookingId),
    // Đọc lại cả khi lỗi, vì quầy khác có thể vừa giao xong.
    onSettled: onChanged,
  });
  return (
    <section aria-label="Bắp nước" className="space-y-3 rounded-xl border border-app-border bg-app-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Bắp nước</h3>
        <Badge variant={deliveredAt ? 'success' : 'warning'}>{deliveredAt ? 'Đã giao' : 'Chưa giao'}</Badge>
      </div>
      <ul className="space-y-1 text-sm">
        {items.map((item, index) => <li key={index}>{item.name} × {item.quantity}</li>)}
      </ul>
      {deliveredAt && <p className="text-sm text-app-secondary">Giao lúc {formatVietnamDateTime(deliveredAt)}. Không giao thêm lần nữa.</p>}
      {!deliveredAt && canDeliver && <Button isLoading={deliver.isPending} onClick={() => deliver.mutate()}>Xác nhận đã giao bắp nước</Button>}
      {deliver.isError && <p role="alert" className="text-sm text-surface-danger-text">{deliver.error.message}</p>}
    </section>
  );
}
