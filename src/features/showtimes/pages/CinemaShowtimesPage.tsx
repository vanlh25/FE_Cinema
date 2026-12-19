import { MapPin } from 'lucide-react';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { Input } from '../../../shared/components/Input';
import { PageLoader } from '../../../shared/components/PageLoader';
import { isScheduleDate, parsePublicId, todayInVietnam } from '../../../shared/utils/publicSchedule';
import { ShowtimeList } from '../components/ShowtimeList';
import { useCinemaSchedule } from '../hooks/useCinemaSchedule';

/** Trang lịch theo rạp; chỉ hiển thị, không đặt vé hay giữ ghế. */
export default function CinemaShowtimesPage() {
  // Hook trả cả danh mục rạp và lịch của bộ lọc hiện hành.
  const { cinema, cinemas, date, schedule, selectSchedule } = useCinemaSchedule();
  // Giữ tiêu đề khi danh mục đang tải, lỗi hoặc chưa có dữ liệu.
  return (
    <div className="mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <h1 className="mb-6 text-3xl font-bold tracking-tight sm:text-4xl">Lịch chiếu theo rạp</h1>
      {cinemas.isPending ? (
        <PageLoader label="Đang tải danh sách rạp…" />
      ) : cinemas.isError ? (
        <ErrorState title="Không thể tải danh sách rạp" message={cinemas.error.message} onRetry={() => void cinemas.refetch()} />
      ) : !cinema ? (
        <EmptyState title="Chưa có rạp đang hoạt động" description="Hãy quay lại sau để tra lịch chiếu." />
      ) : (
        <>
          {/* Hai trường có nhãn rõ ràng và tự xuống hàng trên điện thoại. */}
          <div className="grid gap-4 rounded-xl border border-app-border bg-app-surface p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:p-5">
            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium">
              Rạp chiếu
              <select
                value={cinema.id}
                onChange={({ currentTarget }) => {
                  // Giữ nguyên ngày khi người dùng chuyển sang rạp khác.
                  const nextCinemaId = parsePublicId(currentTarget.value);
                  if (nextCinemaId !== null) selectSchedule(nextCinemaId, date);
                }}
                className="h-11 w-full min-w-0 rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                {cinemas.data?.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
              </select>
            </label>
            <Input
              type="date"
              label="Ngày chiếu"
              value={date}
              max="9999-12-31"
              className="h-11 min-w-0"
              onChange={({ currentTarget }) => {
                // Cùng một ngày được gửi làm hai đầu mút, không gửi khoảng ngày tự do.
                const value = currentTarget.value;
                selectSchedule(cinema.id, isScheduleDate(value) ? value : todayInVietnam());
              }}
            />
          </div>
          {/* Giữ bộ lọc sử dụng được trong khi tải hoặc khi lịch gặp lỗi. */}
          <section aria-labelledby="cinema-schedule" className="mt-7 space-y-4">
            <div>
              <h2 id="cinema-schedule" className="break-words text-xl font-semibold">{cinema.name}</h2>
              {cinema.address && (
                <p className="mt-1 flex items-start gap-1.5 break-words text-sm text-app-secondary">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" /> {cinema.address}
                </p>
              )}
            </div>
            <ShowtimeList mode="cinema" days={schedule.data} isPending={schedule.isPending} error={schedule.error} onRetry={() => void schedule.refetch()} />
          </section>
        </>
      )}
    </div>
  );
}
