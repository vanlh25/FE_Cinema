import { useQuery } from '@tanstack/react-query';
import type { UseFormReturn } from 'react-hook-form';
import { useAuth } from '../../../core/auth/useAuth';
import { formatCurrencyVnd } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { fetchPersonalPromotions, personalPromotionsKey } from '../../promotions/services/publicPromotionsService';
import type { ReviewValues } from '../services/reviewSchema';
import type { ConcessionProduct, LoyaltyInfo } from '../types/booking.types';

// Form dùng chung và dữ liệu điểm, sản phẩm do bước xác nhận tải.
interface DiscountSectionProps {
  form: UseFormReturn<ReviewValues>;
  isDisabled: boolean;
  products: ConcessionProduct[];
  loyalty: LoyaltyInfo | undefined;
  isLoyaltyError: boolean;
  onReloadLoyalty: () => void;
  // Mã đã được máy chủ chấp nhận cho đúng nội dung đang gõ
  appliedCode: string | undefined;
  isCheckingVoucher: boolean;
  onApplyVoucher: () => void;
}

/** Mã ưu đãi, điểm và đổi bắp nước của khách có tài khoản. */
export function DiscountSection({
  form, isDisabled, products, loyalty, isLoyaltyError, onReloadLoyalty, appliedCode, isCheckingVoucher, onApplyVoucher,
}: DiscountSectionProps) {
  const { register, watch, setValue, formState: { errors } } = form;
  const { user } = useAuth();
  // Không tải được mã riêng thì khách vẫn gõ mã như thường
  const personal = useQuery({
    queryKey: personalPromotionsKey(user?.id),
    queryFn: ({ signal }) => fetchPersonalPromotions(signal),
    enabled: Boolean(user),
  });
  const pointBalance = loyalty?.loyaltyPoints ?? 0;
  return (
    <section className="space-y-4 rounded-xl border border-app-border bg-app-surface p-5">
      <h2 className="text-xl font-semibold">Ưu đãi và điểm</h2>
      <div className="flex flex-wrap items-end gap-2">
        <Input label="Mã ưu đãi" maxLength={50} disabled={isDisabled} error={errors.voucher?.message} {...register('voucher')} />
        <Button variant="outline" disabled={isDisabled} isLoading={isCheckingVoucher} onClick={onApplyVoucher}>Áp dụng</Button>
      </div>
      {/* Bấm mã riêng để điền sẵn, khách vẫn tự bấm Áp dụng. */}
      {personal.data && personal.data.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-app-secondary">Mã của riêng bạn</p>
          <div className="flex flex-wrap gap-2">
            {personal.data.map((item) => (
              <Button key={item.id} variant="outline" size="sm" disabled={isDisabled} onClick={() => setValue('voucher', item.code, { shouldDirty: true, shouldValidate: true })}>
                {item.code} · giảm {item.discountType === 'PERCENTAGE' ? item.discountValue + '%' : formatCurrencyVnd(item.discountValue)}
              </Button>
            ))}
          </div>
        </div>
      )}
      {appliedCode && <p role="status" className="text-sm text-surface-success-text">Đã áp dụng mã {appliedCode}.</p>}
      <div className="space-y-3 border-t border-app-border pt-4">
        <p className="text-sm text-app-secondary">{loyalty ? 'Điểm hiện có: ' + pointBalance.toLocaleString('vi-VN') : 'Chưa xác minh được số dư điểm.'}</p>
        {isLoyaltyError && <Button variant="outline" size="sm" onClick={onReloadLoyalty}>Tải lại số điểm</Button>}
        {/* Điểm và đổi bắp nước không dùng cùng lúc */}
        <Input label="Điểm trừ vào đơn" inputMode="numeric" maxLength={10} disabled={isDisabled || !loyalty || !!watch('redeem')} error={errors.points?.message} {...register('points')} />
        {loyalty && <p className="text-xs text-app-secondary">Mỗi điểm tương đương {formatCurrencyVnd(loyalty.pointValue)}. Không dùng đồng thời với đổi bắp nước. Điểm chỉ trả tối đa {loyalty.maxDiscountRate * 100}% giá trị đơn, kể cả khi đổi bắp nước.</p>}
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Đổi bắp nước bằng điểm
          <select className="min-h-11 w-full rounded-lg border border-app-border-strong bg-app-surface px-3 focus-visible:outline-brand" disabled={isDisabled || products.length === 0 || !loyalty} {...register('redeem')}>
            <option value="">Không đổi</option>
            {products.filter((product) => product.stockQuantity > 0).map((product) => <option key={product.id} value={product.id} disabled={pointBalance <= 0}>{product.name} · {product.price.toLocaleString('vi-VN')} điểm</option>)}
          </select>
        </label>
        {errors.redeem?.message && <p role="alert" className="text-sm text-surface-danger-text">{errors.redeem.message}</p>}
      </div>
    </section>
  );
}
