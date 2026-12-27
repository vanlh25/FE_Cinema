import type { UseQueryResult } from '@tanstack/react-query';
import { Minus, Plus } from 'lucide-react';
import { formatCurrencyVnd } from '../../core/utils/formatters';
import { Button } from '../../shared/components/Button';
import {
  MAX_CONCESSION_LINES,
  MAX_CONCESSION_QUANTITY,
  type ConcessionLine,
  type ConcessionProduct,
} from '../booking/types/booking.types';

interface PosConcessionsProps {
  // Danh sách kèm tồn kho của rạp đang bán.
  catalog: UseQueryResult<ConcessionProduct[]>;
  cart: ConcessionLine[];
  isDisabled: boolean;
  onChange: (cart: ConcessionLine[]) => void;
}

/** Chọn bắp nước tại quầy theo tồn kho của rạp. */
export function PosConcessions({ catalog, cart, isDisabled, onChange }: PosConcessionsProps) {
  // Món hết hàng xuống cuối để thu ngân chọn nhanh; thứ tự còn lại giữ nguyên.
  const products = [...(catalog.data ?? [])].sort((a, b) => Number(a.stockQuantity === 0) - Number(b.stockQuantity === 0));

  function changeQuantity(productId: number, quantity: number) {
    // Số lượng 0 thì bỏ hẳn dòng đó khỏi giỏ.
    const rest = cart.filter((item) => item.productId !== productId);
    onChange(quantity > 0 ? [...rest, { productId, quantity }] : rest);
  }

  return (
    <section className="rounded-xl border border-app-border bg-app-surface p-5">
      <h2 className="text-lg font-semibold">Bắp nước</h2>
      {catalog.isPending && <p role="status" className="mt-2 text-sm">Đang tải sản phẩm…</p>}
      {catalog.isError && (
        <div role="alert" className="mt-2 flex flex-wrap items-center gap-3 text-sm">
          Không tải được sản phẩm.
          <Button variant="outline" size="sm" onClick={() => void catalog.refetch()}>Thử lại</Button>
        </div>
      )}
      {catalog.isSuccess && !products.length && <p className="mt-2 text-sm">Không có sản phẩm đang bán.</p>}
      <ul className="divide-y divide-app-border">
        {products.map((product) => {
          const quantity = cart.find((item) => item.productId === product.id)?.quantity ?? 0;
          // Không vượt tồn kho, trần mỗi món và số món tối đa của đơn.
          const canAdd = quantity < Math.min(product.stockQuantity, MAX_CONCESSION_QUANTITY)
            && (quantity > 0 || cart.length < MAX_CONCESSION_LINES);
          return (
            <li key={product.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="break-words font-medium">{product.name}</p>
                <p className="text-app-secondary">
                  {formatCurrencyVnd(product.price)} · {product.stockQuantity === 0 ? 'Hết hàng' : `Còn ${product.stockQuantity}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" aria-label={'Giảm ' + product.name} disabled={isDisabled || !quantity} onClick={() => changeQuantity(product.id, quantity - 1)}><Minus size={16} strokeWidth={1.75} /></Button>
                <output className="min-w-6 text-center font-mono font-tabular">{quantity}</output>
                <Button variant="outline" size="sm" aria-label={'Tăng ' + product.name} disabled={isDisabled || !canAdd} onClick={() => changeQuantity(product.id, quantity + 1)}><Plus size={16} strokeWidth={1.75} /></Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
