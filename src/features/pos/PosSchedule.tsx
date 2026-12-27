import { useSearchParams } from 'react-router-dom';
import { useCinemaSchedule } from '../showtimes/hooks/useCinemaSchedule';
import {
  isScheduleDate,
  todayInVietnam,
} from '../../shared/utils/publicSchedule';
import { formatVietnamTime } from '../../core/utils/formatters';
import { getLateMinutes, isCounterSaleOpen } from './counterSale';

/** Chọn lịch từ dữ liệu công khai; ID suất được giữ trên URL. */
export function PosSchedule({ cinemaId }: { cinemaId: number }) {
  // Tiền thu được ghi vào ca, nên chỉ bán vé của rạp đang mở ca.
  const { cinema, cinemas, options, date, schedule, selectSchedule } =
    useCinemaSchedule(cinemaId);
  const [params, setParams] = useSearchParams();
  // Bỏ các suất đã quá giờ bán để danh sách chỉ còn việc làm được.
  const shows = Object.values(schedule.data ?? {})
    .flat()
    .filter((show) => isCounterSaleOpen(show.publicStartTime));

  if (cinemas.isPending) return <p role="status">Đang tải danh sách rạp…</p>;
  if (cinemas.isError)
    return (
      <p role="alert">
        Không tải được danh sách rạp.{' '}
        <button onClick={() => void cinemas.refetch()}>Thử lại</button>
      </p>
    );
  if (!cinema) return <p>Rạp của ca này đang tạm ngừng hoạt động.</p>;

  return (
    <section className="space-y-4">
      <div className="grid gap-4 rounded-xl border border-app-border bg-app-surface p-5 sm:grid-cols-2">
        <label>
          Rạp chiếu
          <select
            className="mt-1 w-full rounded-lg border border-app-border-strong p-2"
            value={cinema.id}
            onChange={(event) =>
              selectSchedule(Number(event.target.value), date)
            }
          >
            {options?.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ngày chiếu
          <input
            className="mt-1 w-full rounded-lg border border-app-border-strong p-2"
            type="date"
            value={date}
            onChange={(event) =>
              selectSchedule(
                cinema.id,
                isScheduleDate(event.target.value)
                  ? event.target.value
                  : todayInVietnam(),
              )
            }
          />
        </label>
      </div>
      {schedule.isPending && <p role="status">Đang tải suất chiếu…</p>}
      {schedule.isError && (
        <p role="alert">
          Không tải được lịch chiếu.{' '}
          <button onClick={() => void schedule.refetch()}>Thử lại</button>
        </p>
      )}
      {schedule.isSuccess && !shows.length && (
        <p>Không còn suất nào bán được trong ngày này.</p>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {shows.map((show) => (
          <li
            key={show.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-app-border bg-app-surface p-4"
          >
            <div>
              <p className="font-semibold">
                {show.movie?.title ?? 'Phim đang cập nhật'}
              </p>
              <p className="text-sm text-app-secondary">
                {formatVietnamTime(show.publicStartTime)} · {show.room?.name}
              </p>
              {getLateMinutes(show.publicStartTime) > 0 && (
                <p className="text-sm text-surface-warning-text">
                  Đã bắt đầu {getLateMinutes(show.publicStartTime)} phút
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams(params);
                next.set('showtimeId', String(show.id));
                setParams(next);
              }}
              className="rounded-lg bg-brand px-4 py-2 text-white disabled:opacity-50"
            >
              Chọn
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
