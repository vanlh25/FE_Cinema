import { RotateCcw, Search } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import type { ShowtimeCinemaOption } from '../../admin-showtimes/types/adminShowtimes.types';
import { parseBookingQuery } from '../services/adminBookingsService';
import { BOOKING_STATUS_META, type BookingListQuery } from '../types/adminBookings.types';

// Kiểu ô chọn dùng chung, cùng chiều cao với ô nhập
const selectClass = 'h-10 w-full rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

interface AdminBookingFiltersProps {
  query: BookingListQuery;
  cinemas: ShowtimeCinemaOption[];
  onChange: (patch: Partial<BookingListQuery>) => void;
  onReset: () => void;
}

/** Tìm đơn theo mã, email, số điện thoại và lọc theo trạng thái, ngày đặt, rạp. */
export function AdminBookingFilters({ query, cinemas, onChange, onReset }: AdminBookingFiltersProps) {
  // Chữ đang gõ chỉ áp dụng khi bấm tìm, tránh gọi máy chủ theo từng phím
  const [text, setText] = useState(query.search);
  // Chỉ hiện nút xóa lọc khi có gì để xóa
  const hasFilters = Boolean(query.search || query.status || query.date || query.cinemaId);
  return (
    <form
      aria-label="Tìm và lọc đơn đặt vé"
      className="grid items-end gap-3 rounded-xl border border-app-border bg-app-surface p-4 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1.4fr_auto]"
      onSubmit={(event) => {
        // Không tải lại cả trang khi bấm Enter
        event.preventDefault();
        onChange({ search: text.trim() });
      }}
    >
      <Input label="Tìm đơn" placeholder="Mã đơn, email hoặc số điện thoại" maxLength={100} value={text} onChange={(event) => setText(event.target.value)} />
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Trạng thái
        {/* Đọc lại qua hàm kiểm tra để giá trị luôn hợp lệ */}
        <select className={selectClass} value={query.status} onChange={(event) => onChange({ status: parseBookingQuery(new URLSearchParams({ status: event.target.value })).status })}>
          <option value="">Tất cả</option>
          {Object.entries(BOOKING_STATUS_META).map(([value, meta]) => <option key={value} value={value}>{meta.label}</option>)}
        </select>
      </label>
      <Input type="date" label="Ngày đặt" max="9999-12-31" value={query.date} onChange={(event) => onChange({ date: event.target.value })} />
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Rạp
        <select className={selectClass} value={query.cinemaId ?? ''} onChange={(event) => onChange({ cinemaId: Number(event.target.value) || null })}>
          <option value="">Tất cả rạp</option>
          {cinemas.map((cinema) => <option key={cinema.id} value={cinema.id}>{cinema.name}</option>)}
        </select>
      </label>
      <div className="flex gap-2">
        <Button type="submit" variant="secondary" leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}>Tìm</Button>
        {hasFilters && <Button variant="ghost" aria-label="Xóa bộ lọc" onClick={onReset}><RotateCcw className="h-4 w-4" strokeWidth={1.75} /></Button>}
      </div>
    </form>
  );
}
