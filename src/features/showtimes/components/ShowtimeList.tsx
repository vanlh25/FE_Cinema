import { CalendarDays, Clock3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatVietnamTime } from '../../../core/utils/formatters';
import { AppApiError } from '../../../core/types/api.types';
import { Badge } from '../../../shared/components/Badge';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { labelScheduleDate } from '../../../shared/utils/publicSchedule';
import { bookingHref } from '../../booking/services/bookingRoutes';
import { FORMAT_LABELS, type PublicShowtime, type ShowtimeDays } from '../types/showtimes.types';

// Khi tra theo phim, các nhóm là rạp; khi tra theo rạp, các nhóm là phim.
type ScheduleMode = 'movie' | 'cinema';

// Nhóm hàng trong một ngày, phân tiếp theo định dạng trả về.
interface ScheduleGroup {
  // Phim hoặc rạp tùy chế độ hiển thị.
  name: string;
  // Địa chỉ khi đang tra theo phim.
  address?: string;
  // Chỉ có liên kết chi tiết khi endpoint thực sự trả ID phim trong nhóm.
  movieId?: number;
  // Giữ thứ tự giờ chiếu trong từng định dạng.
  formats: Map<PublicShowtime['format'], PublicShowtime[]>;
}

/** Gom theo ID (không theo tên), sau đó gom theo định dạng. */
function groupShowtimes(rows: PublicShowtime[], mode: ScheduleMode) {
  // Map giữ thứ tự theo lần đầu rạp/phim xuất hiện trong lịch đã sắp giờ.
  const groups = new Map<number, ScheduleGroup>();
  // Sao chép vì dữ liệu TanStack Query không được sửa tại chỗ.
  const ordered = [...rows].sort((a, b) => Date.parse(a.publicStartTime) - Date.parse(b.publicStartTime));
  // Một lượt qua lịch để gom cấp phim/rạp và định dạng.
  for (const row of ordered) {
    // Nạp đúng phía quan hệ mà endpoint hiện tại trả.
    const cinema = mode === 'movie' ? row.room?.cinema : undefined;
    // Không tạo liên kết cho suất thiếu quan hệ phim.
    const movie = mode === 'cinema' ? row.movie : undefined;
    // Nhóm thiếu quan hệ có nhãn trung tính, không bỏ mất giờ suất.
    const id = cinema?.id ?? movie?.id ?? 0;
    // Giữ nhóm hiện có để những suất cùng rạp/phim nằm cạnh nhau.
    const group = groups.get(id) ?? {
      // Không dùng mã kỹ thuật làm nhãn công khai.
      name: cinema?.name ?? movie?.title ?? (mode === 'movie' ? 'Rạp đang cập nhật' : 'Phim đang cập nhật'),
      // Địa chỉ bổ sung cho nhóm rạp.
      address: cinema?.address,
      // ID phim chỉ cần khi có route chi tiết để mở.
      movieId: movie?.id,
      // Nhóm con theo định dạng thực tế.
      formats: new Map<PublicShowtime['format'], PublicShowtime[]>(),
    };
    // Thêm suất vào định dạng hiện hành mà không làm mất ID chọn ghế sau này.
    const formatRows = group.formats.get(row.format) ?? [];
    formatRows.push(row);
    group.formats.set(row.format, formatRows);
    // Ghi lại nhóm mới hoặc đã bổ sung.
    groups.set(id, group);
  }
  // Trả cả khóa để React không nhầm các chi nhánh trùng tên.
  return [...groups.entries()];
}

// Bề mặt dùng chung đọc dữ liệu hoặc phản hồi trạng thái truy vấn.
interface ShowtimeListProps {
  // Cấp nhóm chính trên mỗi ngày.
  mode: ScheduleMode;
  // Kết quả theo ngày từ API.
  days: ShowtimeDays | undefined;
  // Trạng thái bắt đầu tải.
  isPending: boolean;
  // Nếu có lỗi, đồng thời cung cấp hành động thử lại.
  error: Error | null;
  // Mỗi màn hình tự gọi lại đúng query đang chọn.
  onRetry: () => void;
}

/** Hiển thị suất theo ngày và rạp/phim, dùng giờ Việt Nam ở mọi thiết bị. */
export function ShowtimeList({ mode, days, isPending, error, onRetry }: ShowtimeListProps) {
  // Vùng tải có nhãn cho trình đọc màn hình.
  if (isPending) {
    return <div role="status" className="space-y-2"><p className="text-sm text-app-secondary">Đang tải lịch chiếu…</p><SkeletonBlock className="h-24" /></div>;
  }
  // Lỗi lịch không làm mất thông tin phim hoặc bộ lọc rạp.
  if (error) {
    return <ErrorState title="Không thể tải lịch chiếu" message={error instanceof AppApiError ? error.message : 'Vui lòng thử lại.'} onRetry={onRetry} />;
  }
  // Sắp ngày tăng dần theo khóa ISO; bỏ ngày không có suất.
  const dates = Object.entries(days ?? {}).filter(([, rows]) => rows.length > 0).sort(([a], [b]) => a.localeCompare(b));
  // Lịch rỗng không đồng nghĩa lỗi kết nối hoặc phim không tồn tại.
  if (dates.length === 0) {
    return <EmptyState title="Chưa có suất chiếu" description={mode === 'cinema' ? 'Hãy chọn ngày khác hoặc đổi rạp.' : 'Lịch chiếu mới sẽ được cập nhật tại đây.'} />;
  }
  // Sử dụng tiêu đề ngày như mốc quét dọc; không nhập nhằng suất với nút đặt vé.
  return (
    <div className="space-y-5">
      {dates.map(([date, rows]) => (
        <section key={date} className="overflow-hidden rounded-xl border border-app-border bg-app-surface">
          {/* Ngày giữ nguyên múi giờ của khóa server, kể cả suất sau nửa đêm. */}
          <h3 className="flex items-center gap-2 border-b border-app-border bg-app-subtle px-4 py-3 text-sm font-semibold capitalize sm:px-5">
            <CalendarDays className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
            <time dateTime={date}>{labelScheduleDate(date)}</time>
          </h3>
          {/* Chia theo rạp hoặc phim, rồi theo định dạng của từng lịch. */}
          <div className="divide-y divide-app-border">
            {groupShowtimes(rows, mode).map(([id, group]) => (
              <div key={id} className="grid min-w-0 gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:p-5">
                <div className="min-w-0">
                  <h4 className="break-words text-sm font-semibold">
                    {group.movieId ? <Link to={'/movies/' + group.movieId} className="rounded-sm hover:underline focus-visible:outline-brand">{group.name}</Link> : group.name}
                  </h4>
                  {group.address && <p className="mt-1 break-words text-xs text-app-secondary">{group.address}</p>}
                </div>
                <div className="min-w-0 space-y-3">
                  {[...group.formats.entries()].map(([format, showtimes]) => (
                    <div key={format} className="flex flex-wrap items-center gap-2">
                      <span className="min-w-11 text-xs font-medium text-app-secondary">{FORMAT_LABELS[format] ?? 'Khác'}</span>
                      <ul className="flex min-w-0 flex-wrap gap-2">
                        {showtimes.map((showtime) => (
                          <li key={showtime.id} data-showtime-id={showtime.id} className="max-w-full">
                            {Date.parse(showtime.publicStartTime) > Date.now() ? (
                              <Link
                                to={bookingHref('seats', showtime.id)}
                                aria-label={'Chọn ghế lúc ' + formatVietnamTime(showtime.publicStartTime) + (showtime.room?.name ? ', ' + showtime.room.name : '') + (showtime.isEarlyScreening ? ', chiếu sớm' : '')}
                                className="inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-lg border border-brand-soft-light px-2.5 py-1.5 text-xs font-semibold text-brand-text-light hover:bg-brand-soft-light focus-visible:outline-brand"
                              >
                                <Clock3 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                                <time dateTime={showtime.publicStartTime} className="shrink-0 font-mono font-tabular">{formatVietnamTime(showtime.publicStartTime)}</time>
                                {showtime.room?.name && <span className="min-w-0 break-words">{showtime.room.name}</span>}
                                {/* Suất trước ngày khởi chiếu cần thấy ngay khi chọn giờ */}
                                {showtime.isEarlyScreening && <Badge variant="info">Chiếu sớm</Badge>}
                              </Link>
                            ) : (
                              <span className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-app-border px-2.5 py-1.5 text-xs text-app-muted">
                                <time dateTime={showtime.publicStartTime} className="font-mono font-tabular">{formatVietnamTime(showtime.publicStartTime)}</time>
                                <span>Đã qua giờ</span>
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
