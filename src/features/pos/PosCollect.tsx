import { useState } from 'react';
import { cn, formatCurrencyVnd } from '../../core/utils/formatters';
import { Button } from '../../shared/components/Button';
import { Input } from '../../shared/components/Input';
import { formatMoneyInput, parseMoneyInput } from '../../shared/utils/moneyInput';
import type { CounterMethod } from './posApi';

// Tên ngắn trên nút chọn cách trả.
const METHODS: readonly { value: CounterMethod; label: string }[] = [
  { value: 'CASH', label: 'Tiền mặt' },
  { value: 'BANK_TRANSFER', label: 'Chuyển khoản' },
  { value: 'CARD', label: 'Quẹt thẻ' },
];
// Mệnh giá khách hay đưa.
const NOTES = [50_000, 100_000, 200_000, 500_000];
// Cùng quy tắc với máy chủ.
const REFERENCE_REGEX = /^[A-Za-z0-9-]{4,50}$/;

/** Gợi ý số tiền khách đưa: vừa đủ và các mức làm tròn lên theo mệnh giá. */
function suggestCash(total: number): number[] {
  return [...new Set([total, ...NOTES.map((note) => Math.ceil(total / note) * note)])].sort((a, b) => a - b);
}

interface PosCollectProps {
  total: number;
  isWorking: boolean;
  // Lần gửi trước chưa rõ kết quả nên tạm khóa nút.
  isLocked: boolean;
  // Tiền thối đi kèm để vẫn hiện sau khi đơn đã thu xong.
  onCollect: (method: CounterMethod, referenceCode?: string, change?: number) => void;
}

/** Thu tiền tại quầy: tính tiền thối hoặc nhập mã giao dịch để đối chiếu cuối ca. */
export function PosCollect({ total, isWorking, isLocked, onCollect }: PosCollectProps) {
  const [method, setMethod] = useState<CounterMethod>('CASH');
  const [cash, setCash] = useState('');
  const [referenceCode, setReferenceCode] = useState('');

  // Mã giảm và điểm đã trả hết đơn thì không có gì để thu.
  if (total === 0) {
    return <Button isLoading={isWorking} disabled={isLocked} onClick={() => onCollect('CASH')}>Xác nhận và xuất vé</Button>;
  }
  const received = parseMoneyInput(cash);
  // Để trống nghĩa là khách đưa vừa đủ.
  const change = received === null ? null : received - total;
  const isReferenceValid = REFERENCE_REGEX.test(referenceCode.trim());
  const canCollect = method === 'CASH' ? change === null || change >= 0 : isReferenceValid;
  return (
    <form
      noValidate
      className="max-w-xl space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canCollect || isWorking || isLocked) return;
        if (method === 'CASH') onCollect(method, undefined, change ?? 0);
        else onCollect(method, referenceCode.trim());
      }}
    >
      <fieldset disabled={isWorking || isLocked}>
        <legend className="mb-2 text-sm font-medium">Cách thanh toán</legend>
        <div className="flex flex-wrap gap-2">
          {METHODS.map((item) => (
            <label
              key={item.value}
              className={cn(
                'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-4 text-sm font-semibold focus-within:outline focus-within:outline-2 focus-within:outline-brand',
                method === item.value ? 'border-brand bg-brand-soft-light text-brand-text-light' : 'border-app-border-strong',
              )}
            >
              <input type="radio" name="counter-method" className="accent-brand" checked={method === item.value} onChange={() => setMethod(item.value)} />
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>
      {method === 'CASH' ? (
        <div className="space-y-3">
          <Input label="Khách đưa (đ)" inputMode="numeric" disabled={isWorking || isLocked} value={cash} onChange={(event) => setCash(formatMoneyInput(event.target.value))} />
          <div className="flex flex-wrap gap-2">
            {suggestCash(total).map((amount) => (
              <Button key={amount} variant="outline" size="sm" disabled={isWorking || isLocked} onClick={() => setCash(amount.toLocaleString('vi-VN'))}>
                {amount === total ? 'Vừa đủ' : formatCurrencyVnd(amount)}
              </Button>
            ))}
          </div>
          {change !== null && (
            <p role="status" className={cn('flex items-baseline justify-between gap-3 rounded-lg px-4 py-3', change < 0 ? 'bg-surface-warning-bg text-surface-warning-text' : 'bg-surface-success-bg text-surface-success-text')}>
              {change < 0 ? 'Còn thiếu' : 'Tiền thối'}
              <strong className="font-mono text-xl font-tabular">{formatCurrencyVnd(Math.abs(change))}</strong>
            </p>
          )}
        </div>
      ) : (
        <Input
          label="Mã giao dịch"
          maxLength={50}
          autoCapitalize="characters"
          spellCheck={false}
          disabled={isWorking || isLocked}
          helperText={method === 'CARD' ? 'Số in trên biên lai của máy quẹt thẻ.' : 'Mã trong app ngân hàng của rạp, sau khi thấy tiền đã vào.'}
          error={referenceCode && !isReferenceValid ? 'Mã gồm ít nhất 4 chữ cái, chữ số hoặc dấu gạch ngang.' : undefined}
          value={referenceCode}
          onChange={(event) => setReferenceCode(event.target.value)}
        />
      )}
      <Button type="submit" isLoading={isWorking} disabled={isLocked || !canCollect}>Xác nhận đã thu tiền</Button>
    </form>
  );
}
