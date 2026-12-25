import { useQuery } from '@tanstack/react-query';
import { Minus, Plus, Popcorn } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatCurrencyVnd } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { getConcessions } from '../services/bookingApi';
import { areConcessionsAvailable, readCart, writeCart } from '../services/bookingDraft';
import { bookingHref } from '../services/bookingRoutes';
import { MAX_CONCESSION_LINES, MAX_CONCESSION_QUANTITY, type ConcessionLine, type ConcessionProduct } from '../types/booking.types';
import { resizeImage } from '../../../shared/utils/imageUrl';

/** Chọn số lượng và lưu giỏ tạm; không tạo đơn hoặc giữ hàng ở bước này. */
export function ConcessionSelection({ scope, holdKey, showtimeId, cinemaId }: { scope: string; holdKey: string; showtimeId: number; cinemaId: number }) {
  const navigate = useNavigate();
  const [cart, setCart] = useState(() => readCart(scope, holdKey));
  const catalog = useQuery({ queryKey: ['booking-concessions', cinemaId], queryFn: ({ signal }) => getConcessions(cinemaId, signal), staleTime: 0 });
  // Không cho tiếp tục với giỏ cũ chưa kiểm tra được tồn.
  const products = catalog.data ?? [];
  const isCartAvailable = areConcessionsAvailable(cart, products);
  const quantities = new Map(cart.map((line) => [line.productId, line.quantity]));
  const total = products.reduce((sum, product) => sum + product.price * (quantities.get(product.id) ?? 0), 0);

  function updateCart(next: ConcessionLine[]) {
    // Lưu đồng bộ trước chuyển trang để hỗ trợ Back và reload.
    setCart(next);
    writeCart(scope, holdKey, next);
  }

  function changeQuantity(product: ConcessionProduct, quantity: number) {
    // Loại dòng có số lượng 0; giữ nguyên các dòng còn lại.
    const otherItems = cart.filter((item) => item.productId !== product.id);
    const next = quantity > 0 ? [...otherItems, { productId: product.id, quantity }] : otherItems;
    updateCart(next);
  }

  return (
    <section aria-labelledby="extras-heading" className="space-y-5">
      <h2 id="extras-heading" className="text-xl font-semibold">Bắp nước</h2>
      {catalog.isPending ? <PageLoader label="Đang tải bắp nước…" /> : catalog.isError ? (
        <ErrorState title="Không thể tải bắp nước" message={catalog.error.message} onRetry={() => void catalog.refetch()} />
      ) : !products.length ? (
        <EmptyState title="Chưa có sản phẩm đang bán" description="Bạn vẫn có thể tiếp tục đặt vé." />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {products.map((product) => {
            const quantity = quantities.get(product.id) ?? 0;
            const canAdd = quantity < Math.min(product.stockQuantity, MAX_CONCESSION_QUANTITY)
              && (quantity > 0 || cart.length < MAX_CONCESSION_LINES);
            return (
              <li key={product.id} className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-app-border bg-app-surface p-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-app-subtle text-app-muted">
                  {product.imageUrl ? <img src={resizeImage(product.imageUrl, 320)} loading="lazy" alt="" className="h-full w-full object-cover" /> : <Popcorn aria-hidden="true" strokeWidth={1.75} />}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="break-words text-sm font-semibold">{product.name}</h3>
                  {product.description && <p className="mt-1 line-clamp-2 break-words text-xs text-app-secondary">{product.description}</p>}
                  <p className="mt-1 text-sm text-app-text">{formatCurrencyVnd(product.price)}{product.stockQuantity === 0 ? ' · Hết hàng' : ''}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" className="min-h-11 min-w-11 !px-2" aria-label={'Giảm ' + product.name} disabled={quantity === 0} onClick={() => changeQuantity(product, quantity - 1)}><Minus size={16} strokeWidth={1.75} /></Button>
                  <output aria-label={'Số lượng ' + product.name} className="min-w-4 text-center text-sm tabular-nums">{quantity}</output>
                  <Button variant="outline" className="min-h-11 min-w-11 !px-2" aria-label={'Tăng ' + product.name} disabled={!canAdd} onClick={() => changeQuantity(product, quantity + 1)}><Plus size={16} strokeWidth={1.75} /></Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {!isCartAvailable && !catalog.isPending && !catalog.isError && (
        <div role="alert" className="rounded-lg bg-surface-warning-bg p-3 text-sm text-surface-warning-text">
          <p>Một số món không còn đủ hàng.</p>
          <Button variant="ghost" size="sm" onClick={() => updateCart(cart.filter((line) => areConcessionsAvailable([line], products)))}>Bỏ các món không đủ hàng</Button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3 border-t border-app-border pt-4">
        <p className="basis-full text-sm sm:mr-auto sm:basis-auto">Tạm tính bắp nước <strong className="ml-2">{formatCurrencyVnd(total)}</strong></p>
        <Link className="rounded-sm px-2 py-2 text-sm font-semibold text-brand focus-visible:outline-brand" to={bookingHref('seats', showtimeId)}>Quay lại ghế</Link>
        <Button variant="outline" onClick={() => {
          updateCart([]);
          navigate(bookingHref('review', showtimeId));
        }}>Bỏ qua bắp nước</Button>
        <Button disabled={catalog.isPending || catalog.isError || !isCartAvailable} onClick={() => navigate(bookingHref('review', showtimeId))}>Xem lại đơn</Button>
      </div>
    </section>
  );
}
