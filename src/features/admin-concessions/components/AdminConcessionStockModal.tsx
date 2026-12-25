import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { cn } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { ErrorState } from '../../../shared/components/ErrorState';
import { Modal } from '../../../shared/components/Modal';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { adjustConcessionStocks, fetchConcessionStocks } from '../services/adminConcessionsService';
import { LOW_STOCK_THRESHOLD, type AdminConcessionProduct, type CinemaStock } from '../types/adminConcessions.types';

// Số nguyên có thể mang dấu trừ khi giảm kho do hỏng, hết hạn.
const CHANGE_REGEX = /^-?\d{1,6}$/;

interface AdminConcessionStockModalProps {
  product: AdminConcessionProduct;
  onClose: () => void;
  onSaved: () => void;
}

/** Bảng nhập số lượng thêm hoặc bớt cho từng rạp. */
function StockForm({ product, stocks, onClose, onSaved }: AdminConcessionStockModalProps & { stocks: CinemaStock[] }) {
  // Chỉ giữ phần thay đổi: quầy vẫn bán trong lúc nhập nên không gửi số tồn mới.
  const [changes, setChanges] = useState<Record<number, string>>({});
  const save = useMutation({
    mutationFn: (items: { cinemaId: number; change: number }[]) => adjustConcessionStocks(product.id, items),
    onSuccess: onSaved,
  });
  const rows = stocks.map((stock) => {
    const text = (changes[stock.cinemaId] ?? '').trim();
    const change = CHANGE_REGEX.test(text) ? Number(text) : 0;
    return {
      ...stock,
      change,
      next: stock.quantity + change,
      // Ô trống hoặc đang gõ dấu trừ chưa bị coi là lỗi.
      isInvalid: (text !== '' && text !== '-' && !CHANGE_REGEX.test(text)) || stock.quantity + change < 0,
    };
  });
  const changed = rows.filter((row) => row.change !== 0);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!changed.length || rows.some((row) => row.isInvalid) || save.isPending) return;
    save.mutate(changed.map(({ cinemaId, change }) => ({ cinemaId, change })));
  }

  return (
    <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <Modal.Body className="space-y-3">
        <p className="text-sm text-app-secondary">Nhập số lượng thêm vào. Muốn giảm thì thêm dấu trừ phía trước, ví dụ -5.</p>
        <ul className="divide-y divide-app-border">
          {rows.map((row) => (
            <li key={row.cinemaId} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
              <div className="min-w-0 flex-1 basis-40">
                <p className="break-words font-medium">{row.cinemaName}</p>
                <p className={cn('text-xs', row.quantity <= LOW_STOCK_THRESHOLD ? 'text-surface-warning-text' : 'text-app-secondary')}>
                  Đang có <span className="font-mono font-tabular">{row.quantity}</span>
                  {row.change !== 0 && !row.isInvalid && <> → <strong className="font-mono font-tabular text-app-text">{row.next}</strong></>}
                </p>
                {row.isInvalid && <p role="alert" className="text-xs text-surface-danger-text">{row.next < 0 ? 'Không đủ hàng để giảm.' : 'Nhập số nguyên.'}</p>}
              </div>
              <input
                aria-label={'Số lượng thay đổi ở ' + row.cinemaName}
                aria-invalid={row.isInvalid}
                inputMode="text"
                maxLength={7}
                placeholder="0"
                disabled={save.isPending}
                value={changes[row.cinemaId] ?? ''}
                onChange={(event) => setChanges((current) => ({ ...current, [row.cinemaId]: event.target.value }))}
                className="h-11 w-24 rounded-lg border border-app-border-strong bg-app-surface px-3 text-right font-mono font-tabular focus-visible:outline-brand"
              />
            </li>
          ))}
        </ul>
        {save.isError && <p role="alert" className="text-sm text-surface-danger-text">{save.error.message}</p>}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" disabled={save.isPending} onClick={onClose}>Hủy</Button>
        <Button type="submit" isLoading={save.isPending} disabled={!changed.length || rows.some((row) => row.isInvalid)}>Lưu kho</Button>
      </Modal.Footer>
    </form>
  );
}

/** Hộp thoại nhập kho một sản phẩm cho từng rạp. */
export function AdminConcessionStockModal(props: AdminConcessionStockModalProps) {
  const { product, onClose } = props;
  const stocks = useQuery({
    queryKey: ['admin-concession-stocks', product.id],
    queryFn: ({ signal }) => fetchConcessionStocks(product.id, signal),
    // Luôn đọc số mới nhất mỗi lần mở hộp thoại.
    staleTime: 0,
    gcTime: 0,
  });
  return (
    <Modal isOpen onClose={onClose} size="md">
      <Modal.Header title="Nhập kho" description={product.name} />
      {stocks.isPending && <Modal.Body><SkeletonBlock className="h-40 w-full rounded-lg" /></Modal.Body>}
      {stocks.isError && <Modal.Body><ErrorState title="Không tải được tồn kho" message={stocks.error.message} onRetry={() => void stocks.refetch()} /></Modal.Body>}
      {stocks.isSuccess && <StockForm {...props} stocks={stocks.data} />}
    </Modal>
  );
}
