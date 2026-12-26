import { CalendarDays } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppApiError } from '../../../core/types/api.types';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { MoviePoster } from '../../../shared/components/MoviePoster';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { AGE_RATINGS, type AgeRating } from '../../../shared/utils/ageRating';
import { labelScheduleDate } from '../../../shared/utils/publicSchedule';
import { FORMAT_LABELS, LANGUAGE_LABELS, type PublicShowtime, type ShowtimeDays } from '../types/showtimes.types';
import { ShowtimeSlot } from './ShowtimeSlot';

// Khi tra theo phim, các nhóm là rạp; khi tra theo rạp, các nhóm là phim.
type ScheduleMode = 'movie' | 'cinema';

// Nhóm hàng trong một ngày, phân tiếp theo định dạng trả về.
interface ScheduleGroup {
  // Phim hoặc rạp tùy chế độ hiển thị.
  name: string;
  // Địa chỉ khi đang tra theo phim.
  address?: string;
  // Chỉ có liên kết chi tiết và poster khi endpoint thực sự trả thông tin phim.
  movieId?: number;
  posterUrl?: string | null;
  ageRating?: AgeRating | null;
  durationMinutes?: number | null;
  genre?: string | null;
  // Các suất cùng định dạng và phụ đề hoặc lồng tiếng, giữ thứ tự giờ chiếu.
  versions: Map<string, PublicShowtime[]>;
}

/** Chỉ giữ nhãn độ tuổi hợp lệ để tránh lỗi khi dữ liệu cũ thiếu/khác chuẩn. */
function safeAgeRating(value: AgeRating | null | undefined): AgeRating | null {
  return value && value in AGE_RATINGS ? value : null;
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
      // ID và thông tin hiển thị phim khi xem lịch theo rạp.
      movieId: movie?.id,
      posterUrl: movie?.posterUrl ?? null,
      ageRating: safeAgeRating(movie?.ageRating),
      durationMinutes: movie?.durationMinutes ?? null,
      genre: movie?.genre ?? null,
      // Nhóm con theo phiên bản chiếu.
      versions: new Map<string, PublicShowtime[]>(),
    };
    // Thêm suất vào nhóm định dạng và ngôn ngữ của nó.
    const version = [FORMAT_LABELS[row.format], LANGUAGE_LABELS[row.languageVersion]].filter(Boolean).join(' · ');
    group.versions.set(version, [...(group.versions.get(version) ?? []), row]);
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
  // Sử dụng tiêu đề ngày như mốc quét dọc.
  return (
    <div className="space-y-5">
      {dates.map(([date, rows]) => (
        <section key={date} className="overflow-hidden rounded-xl border border-app-border bg-app-surface">
          {/* Ngày giữ nguyên múi giờ của khóa server, kể cả suất sau nửa đêm. */}
          <h3 className="flex items-center gap-2 border-b border-app-border bg-app-subtle px-4 py-3 text-sm font-semibold capitalize sm:px-5">
            <CalendarDays className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
            <time dateTime={date}>{labelScheduleDate(date)}</time>
          </h3>
          {/* Chia theo rạp hoặc phim, rồi theo định dạng và phụ đề. */}
          <div className="divide-y divide-app-border">
            {groupShowtimes(rows, mode).map(([id, group]) => (
              <div
                key={id}
                className={
                  mode === 'cinema'
                    ? 'grid min-w-0 gap-4 p-4 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] sm:p-5'
                    : 'grid min-w-0 gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] sm:p-5'
                }
              >
                {mode === 'cinema' ? (
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="w-20 shrink-0 sm:w-24">
                      {group.movieId ? (
                        <Link
                          to={'/movies/' + group.movieId}
                          aria-label={'Xem chi tiết ' + group.name}
                          className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                        >
                          <MoviePoster title={group.name} posterUrl={group.posterUrl ?? null} ageRating={group.ageRating ?? null} />
                        </Link>
                      ) : (
                        <MoviePoster title={group.name} posterUrl={group.posterUrl ?? null} ageRating={group.ageRating ?? null} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="break-words text-base font-semibold leading-snug text-app-text">
                        {group.movieId ? <Link to={'/movies/' + group.movieId} className="rounded-sm hover:text-brand-text-light hover:underline focus-visible:outline-brand">{group.name}</Link> : group.name}
                      </h4>
                      {group.genre && <p className="mt-1 break-words text-xs text-app-secondary">{group.genre}</p>}
                      {group.durationMinutes != null && (
                        <p className="mt-1 text-xs font-medium text-app-muted">{group.durationMinutes} phút</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="min-w-0">
                    <h4 className="break-words text-sm font-semibold">
                      {group.name}
                    </h4>
                    {group.address && <p className="mt-1 break-words text-xs text-app-secondary">{group.address}</p>}
                  </div>
                )}
                <div className="min-w-0 space-y-3">
                  {[...group.versions.entries()].map(([version, showtimes]) => (
                    <div key={version} className="space-y-2">
                      <p className="text-xs font-medium text-app-secondary">{version}</p>
                      <ul className="flex min-w-0 flex-wrap gap-2">
                        {showtimes.map((showtime) => (
                          <li key={showtime.id} data-showtime-id={showtime.id} className="max-w-full">
                            <ShowtimeSlot showtime={showtime} />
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
