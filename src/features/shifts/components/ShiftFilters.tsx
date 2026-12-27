import { useQuery } from '@tanstack/react-query';
import { parsePublicId } from '../../../shared/utils/publicSchedule';
import { fetchScheduleCinemas } from '../../showtimes/services/showtimesService';
import type { ShiftQuery } from '../services/shiftsApi';

// Kiểu ô chọn dùng chung trong bộ lọc.
const fieldClass = 'mt-1 h-11 w-full rounded-lg border border-app-border-strong bg-app-surface px-3 focus-visible:outline-brand';

/** Lọc ca theo rạp, ngày mở ca và tình trạng, dành cho quản lý. */
export function ShiftFilters({ query, onChange }: { query: ShiftQuery; onChange: (patch: Partial<ShiftQuery>) => void }) {
  const cinemas = useQuery({ queryKey: ['schedule-cinemas'], queryFn: ({ signal }) => fetchScheduleCinemas(signal) });
  return (
    <div className="grid gap-3 rounded-xl border border-app-border bg-app-surface p-4 text-sm sm:grid-cols-3">
      <label>
        Rạp
        <select value={query.cinemaId ?? ''} onChange={(event) => onChange({ cinemaId: parsePublicId(event.target.value) })} className={fieldClass}>
          <option value="">Tất cả rạp</option>
          {cinemas.data?.map((cinema) => <option key={cinema.id} value={cinema.id}>{cinema.name}</option>)}
        </select>
      </label>
      <label>
        Ngày mở ca
        <input type="date" value={query.date} onChange={(event) => onChange({ date: event.target.value })} className={fieldClass} />
      </label>
      <label>
        Tình trạng
        <select
          value={query.status}
          onChange={(event) => {
            const { value } = event.target;
            // Thu hẹp kiểu chuỗi của ô chọn về đúng ba giá trị.
            onChange({ status: value === 'OPEN' || value === 'CLOSED' ? value : '' });
          }}
          className={fieldClass}
        >
          <option value="">Tất cả</option>
          <option value="OPEN">Đang mở</option>
          <option value="CLOSED">Đã chốt</option>
        </select>
      </label>
    </div>
  );
}
