import { useState } from 'react';
import { Button } from '../../shared/components/Button';
import { Input } from '../../shared/components/Input';
import type { PosCustomer } from './posApi';

interface PosDiscountsProps {
  customer: PosCustomer;
  // Mã đang được đưa vào phép tính tiền, trống là không dùng.
  promotionCode: string;
  points: number;
  isDisabled: boolean;
  onPromotionChange: (code: string) => void;
  onPointsChange: (points: number) => void;
}

/** Mã ưu đãi và điểm của khách có tài khoản; máy chủ kiểm tra khi tính lại tiền. */
export function PosDiscounts({ customer, promotionCode, points, isDisabled, onPromotionChange, onPointsChange }: PosDiscountsProps) {
  // Mã đang gõ chỉ có tác dụng sau khi bấm Áp dụng.
  const [code, setCode] = useState(promotionCode);
  return (
    <section className="space-y-4 rounded-xl border border-app-border bg-app-surface p-5">
      <h2 className="text-lg font-semibold">Ưu đãi và điểm</h2>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          onPromotionChange(code.trim().toUpperCase());
        }}
      >
        <Input label="Mã ưu đãi" maxLength={50} containerClassName="min-w-0 flex-1" value={code} disabled={isDisabled} onChange={(event) => setCode(event.target.value)} />
        <Button type="submit" variant="outline" disabled={isDisabled || !code.trim()}>Áp dụng</Button>
        {promotionCode && (
          <Button
            variant="ghost"
            disabled={isDisabled}
            onClick={() => {
              setCode('');
              onPromotionChange('');
            }}
          >
            Bỏ mã
          </Button>
        )}
      </form>
      <Input
        label="Điểm trừ vào đơn"
        inputMode="numeric"
        maxLength={10}
        disabled={isDisabled || customer.loyaltyPoints === 0}
        helperText={`Khách có ${customer.loyaltyPoints.toLocaleString('vi-VN')} điểm, trả được tối đa 20% đơn.`}
        value={points ? String(points) : ''}
        // Gõ quá số dư thì dừng ở số dư, không gửi yêu cầu chắc chắn bị từ chối.
        onChange={(event) => onPointsChange(Math.min(Number(event.target.value.replace(/\D/g, '')), customer.loyaltyPoints))}
      />
    </section>
  );
}
