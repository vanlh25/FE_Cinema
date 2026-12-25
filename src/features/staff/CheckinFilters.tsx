import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../core/auth/useAuth';
import { EUserRole } from '../../core/types/auth.types';
import { formatVietnamTime } from '../../core/utils/formatters';
import { isScheduleDate, todayInVietnam } from '../../shared/utils/publicSchedule';
import { fetchScheduleCinemas } from '../showtimes/services/showtimesService';
import { loadStaffShowtimes } from './staffApi';

// Kiểu ô nhập và ô chọn dùng chung trong bộ lọc
const fieldClass = 'mt-1 h-10 w-full rounded-lg border border-app-border-strong bg-app-surface px-3';

interface CheckinFiltersProps {
  params: URLSearchParams;
  // Đổi một hoặc nhiều điều kiện cùng lúc, chuỗi rỗng là bỏ điều kiện
  onChange: (patch: Record<string, string>) => void;
}

/** Lọc lịch sử soát vé; rạp và suất chiếu chọn theo tên. */
export function CheckinFilters({ params, onChange }: CheckinFiltersProps) {
  // Nhân viên chỉ xem được rạp của mình nên không cần ô chọn rạp
  const { user } = useAuth();
  const isAdmin = user?.role === EUserRole.ADMIN;
  const cinemas = useQuery({ queryKey: ['schedule-cinemas'], queryFn: ({ signal }) => fetchScheduleCinemas(signal), enabled: isAdmin });
  // Rạp dùng để tải danh sách suất chiếu
  const cinemaId = isAdmin ? Number(params.get('cinemaId')) || null : user?.cinemaId ?? null;
  // Ngày chỉ giúp thu gọn danh sách suất, mặc định là hôm nay
  const requestedDate = params.get('date');
  const date = isScheduleDate(requestedDate) ? requestedDate : todayInVietnam();
  const showtimes = useQuery({
    queryKey: ['staff-showtimes', cinemaId, date],
    queryFn: ({ signal }) => loadStaffShowtimes(cinemaId ?? 0, date, signal),
    enabled: cinemaId !== null,
  });
  const showtimeId = params.get('showtimeId') ?? '';
  // Suất trên địa chỉ có thể thuộc ngày khác, vẫn phải hiện là đang lọc
  const isKnown = showtimes.data?.some((show) => String(show.id) === showtimeId);
  return (
    <div className="grid gap-3 rounded-xl border border-app-border bg-app-surface p-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
      {isAdmin && (
        <label>
          Rạp
          {/* Đổi rạp thì suất đang chọn không còn đúng nữa */}
          <select value={params.get('cinemaId') ?? ''} onChange={(event) => onChange({ cinemaId: event.target.value, showtimeId: '' })} className={fieldClass}>
            <option value="">Tất cả rạp</option>
            {cinemas.data?.map((cinema) => <option key={cinema.id} value={cinema.id}>{cinema.name}</option>)}
          </select>
        </label>
      )}
      <label>
        Tìm suất trong ngày
        <input type="date" value={date} onChange={(event) => onChange({ date: event.target.value, showtimeId: '' })} className={fieldClass} />
      </label>
      <label>
        Suất chiếu
        <select value={showtimeId} disabled={cinemaId === null || showtimes.isLoading} onChange={(event) => onChange({ showtimeId: event.target.value })} className={fieldClass}>
          <option value="">{cinemaId === null ? 'Chọn rạp trước' : showtimes.isLoading ? 'Đang tải…' : showtimes.isError ? 'Không tải được suất chiếu' : 'Tất cả suất'}</option>
          {showtimeId && !isKnown && <option value={showtimeId}>Suất đang lọc</option>}
          {showtimes.data?.map((show) => (
            <option key={show.id} value={show.id}>{formatVietnamTime(show.publicStartTime)} · {show.movie?.title ?? 'Phim đang cập nhật'} · {show.room?.name}</option>
          ))}
        </select>
      </label>
      <label>
        Mã đơn hoặc số điện thoại
        <input value={params.get('bookingCode') ?? ''} onChange={(event) => onChange({ bookingCode: event.target.value })} maxLength={50} className={fieldClass} />
      </label>
      <label>
        Trạng thái
        <select value={params.get('isCheckedIn') ?? ''} onChange={(event) => onChange({ isCheckedIn: event.target.value })} className={fieldClass}>
          <option value="">Tất cả</option>
          <option value="true">Đã soát</option>
          <option value="false">Chưa soát</option>
        </select>
      </label>
    </div>
  );
}
