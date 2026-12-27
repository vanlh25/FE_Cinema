import { useSearchParams } from 'react-router-dom';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { parsePublicId } from '../../../shared/utils/publicSchedule';
import { CinemaOptions } from '../../showtimes/components/CinemaOptions';
import { DateStrip } from '../../showtimes/components/DateStrip';
import { ShowtimeList } from '../../showtimes/components/ShowtimeList';
import type { PublicCinema, ShowtimeDays } from '../../showtimes/types/showtimes.types';

// Lịch của một phim cùng trạng thái tải do trang chi tiết quản lý.
interface MovieScheduleProps {
  days: ShowtimeDays | undefined;
  isPending: boolean;
  error: Error | null;
  onRetry: () => void;
}

/** Các rạp có chiếu phim này, mỗi rạp một lần. */
function listCinemas(days: ShowtimeDays) {
  // Map theo ID vì hai rạp có thể trùng tên.
  const cinemas = new Map<number, PublicCinema>();
  for (const showtime of Object.values(days).flat()) {
    if (showtime.room?.cinema) cinemas.set(showtime.room.cinema.id, showtime.room.cinema);
  }
  return [...cinemas.values()];
}

/** Lịch chiếu của phim, chọn được ngày và rạp; lựa chọn nằm trên URL để chia sẻ. */
export function MovieSchedule({ days = {}, isPending, error, onRetry }: MovieScheduleProps) {
  const [params, setParams] = useSearchParams();
  // Chỉ đưa ra những ngày thật sự có suất.
  const dates = Object.keys(days).filter((date) => days[date]?.length).sort();
  const cinemas = listCinemas(days);
  // Ngày hoặc rạp không còn trong lịch thì quay về mặc định.
  const requestedDate = params.get('date') ?? '';
  const date = dates.includes(requestedDate) ? requestedDate : dates[0];
  const cinemaId = cinemas.find((item) => item.id === parsePublicId(params.get('cinemaId')))?.id;

  /** Ghi một lựa chọn lên URL, giữ lựa chọn còn lại; giá trị rỗng là bỏ lọc. */
  function select(key: 'date' | 'cinemaId', value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    // Không nhảy về đầu trang khi chỉ đổi bộ lọc.
    setParams(next, { preventScrollReset: true });
  }

  // Trạng thái tải, lỗi và chưa có lịch dùng chung cách hiển thị với trang lịch chiếu.
  if (isPending || error || !date) {
    return <ShowtimeList mode="movie" days={days} isPending={isPending} error={error} onRetry={onRetry} />;
  }
  // Lọc theo rạp ngay trên lịch đã tải, không gọi lại máy chủ.
  const shows = (days[date] ?? []).filter((item) => cinemaId === undefined || item.room?.cinema?.id === cinemaId);
  return (
    <div className="space-y-4">
      <DateStrip dates={dates} selected={date} onSelect={(value) => select('date', value)} />
      {cinemas.length > 1 && (
        <label className="flex max-w-sm flex-col gap-1.5 text-sm font-medium">
          Rạp chiếu
          <select
            value={cinemaId ?? ''}
            onChange={({ currentTarget }) => select('cinemaId', currentTarget.value)}
            className="h-11 w-full rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <option value="">Tất cả rạp</option>
            <CinemaOptions cinemas={cinemas} />
          </select>
        </label>
      )}
      {shows.length === 0 ? (
        <EmptyState
          title="Rạp này không chiếu phim trong ngày đã chọn"
          description="Hãy chọn ngày khác hoặc xem các rạp còn lại."
          action={<Button variant="outline" onClick={() => select('cinemaId', '')}>Xem tất cả rạp</Button>}
        />
      ) : (
        <ShowtimeList mode="movie" days={{ [date]: shows }} isPending={false} error={null} onRetry={onRetry} />
      )}
    </div>
  );
}
