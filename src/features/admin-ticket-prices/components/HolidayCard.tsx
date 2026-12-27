import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { formatDateOnly, todayInVietnam } from '../../../shared/utils/publicSchedule';
import type { Holiday } from '../types/priceRules.types';

interface HolidayCardProps {
  holidays: readonly Holiday[];
  isBusy: boolean;
  error: Error | null;
  onAdd: (holiday: Omit<Holiday, 'id'>) => Promise<unknown>;
  onRemove: (id: number) => void;
}

/** Danh sách ngày tính giá lễ, thêm và xóa từng ngày. */
export function HolidayCard({ holidays, isBusy, error, onAdd, onRemove }: HolidayCardProps) {
  const [date, setDate] = useState('');
  const [name, setName] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!date || !name.trim()) return;
    try {
      await onAdd({ date, name: name.trim() });
      // Chỉ xóa ô nhập khi đã lưu, để ngày trùng thì sửa lại được.
      setDate('');
      setName('');
    } catch {
      // Lỗi đã hiện qua prop error.
    }
  }

  return (
    <section aria-labelledby="holiday-heading" className="min-w-0 space-y-4 rounded-xl border border-app-border bg-app-surface p-5">
      <div>
        <h2 id="holiday-heading" className="text-lg font-semibold">Ngày lễ</h2>
        <p className="mt-1 text-sm text-app-secondary">Suất chiếu vào các ngày này tính giá cuối tuần cộng phụ thu ngày lễ.</p>
      </div>
      <form onSubmit={(event) => void submit(event)} className="flex flex-wrap items-end gap-3">
        <div className="w-44"><Input type="date" label="Ngày" min={todayInVietnam()} max="9999-12-31" value={date} onChange={(event) => setDate(event.target.value)} /></div>
        <div className="min-w-0 flex-1 basis-40"><Input label="Tên ngày lễ" maxLength={100} value={name} onChange={(event) => setName(event.target.value)} /></div>
        <Button type="submit" variant="outline" disabled={isBusy || !date || !name.trim()}>Thêm ngày</Button>
      </form>
      {error && <p role="alert" className="text-sm text-surface-danger-text">{error.message}</p>}
      {holidays.length === 0 ? <p className="text-sm text-app-secondary">Chưa có ngày lễ nào.</p> : (
        <ul className="divide-y divide-app-border">
          {holidays.map((holiday) => (
            <li key={holiday.id} className="flex items-center justify-between gap-3 py-1.5 text-sm">
              <span className="min-w-0 break-words"><span className="mr-3 font-mono font-tabular">{formatDateOnly(holiday.date)}</span>{holiday.name}</span>
              <Button variant="ghost" size="sm" disabled={isBusy} aria-label={`Xóa ngày lễ ${holiday.name} ${formatDateOnly(holiday.date)}`} onClick={() => onRemove(holiday.id)}>
                <Trash2 aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
