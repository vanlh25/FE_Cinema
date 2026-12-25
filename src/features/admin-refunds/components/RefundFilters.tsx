import { Search } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { REFUND_REASON_LABELS } from '../../booking/services/refund';
import { parseRefundQuery } from '../services/adminRefundsService';
import type { RefundQuery } from '../types/adminRefunds.types';

const selectClass = 'h-10 w-full rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

/** Lọc theo trạng thái, lý do và tìm theo mã đơn, email hoặc tên khách. */
export function RefundFilters({ query, onChange }: { query: RefundQuery; onChange: (patch: Partial<RefundQuery>) => void }) {
  // Chữ đang gõ chỉ áp dụng khi bấm tìm, tránh gọi máy chủ theo từng phím
  const [text, setText] = useState(query.search);
  return (
    <form
      className="grid items-end gap-3 rounded-xl border border-app-border bg-app-surface p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1.4fr_2fr_auto]"
      onSubmit={(event) => {
        // Không tải lại cả trang khi bấm Enter
        event.preventDefault();
        onChange({ search: text.trim() });
      }}
    >
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Trạng thái
        {/* Đọc lại qua hàm kiểm tra để giá trị luôn hợp lệ */}
        <select className={selectClass} value={query.status} onChange={(event) => onChange({ status: parseRefundQuery(new URLSearchParams({ status: event.target.value })).status })}>
          <option value="PENDING">Chờ hoàn</option>
          <option value="REFUNDED">Đã hoàn</option>
          <option value="ALL">Tất cả</option>
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Lý do
        <select className={selectClass} value={query.reason} onChange={(event) => onChange({ reason: parseRefundQuery(new URLSearchParams({ reason: event.target.value })).reason })}>
          <option value="">Tất cả lý do</option>
          {Object.entries(REFUND_REASON_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <Input label="Tìm khoản hoàn" placeholder="Mã đơn, email hoặc tên khách" maxLength={100} value={text} onChange={(event) => setText(event.target.value)} />
      <Button type="submit" variant="secondary" leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}>Tìm</Button>
    </form>
  );
}
