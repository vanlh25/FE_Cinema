import { useQuery } from '@tanstack/react-query';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { fetchScheduleCinemas } from '../../showtimes/services/showtimesService';

/** Liên hệ thẳng từng rạp, số điện thoại và email lấy từ danh sách rạp đang hoạt động. */
export default function ContactPage() {
  // Dùng chung bộ nhớ đệm với trang lịch chiếu.
  const cinemas = useQuery({ queryKey: ['schedule-cinemas'], queryFn: ({ signal }) => fetchScheduleCinemas(signal) });
  return (
    <div className="mx-auto max-w-3xl px-4 pb-14 pt-8 sm:px-6 sm:pt-12">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Liên hệ</h1>
      <p className="mt-4 leading-relaxed text-app-secondary">
        Hãy gọi hoặc gửi email cho rạp bạn đã đặt vé và cho biết mã đơn. CinePulse là đồ án tốt nghiệp nên không có tổng đài chung.
      </p>
      <div className="mt-6">
        {cinemas.isPending ? (
          <PageLoader label="Đang tải danh sách rạp…" />
        ) : cinemas.isError ? (
          <ErrorState title="Không thể tải danh sách rạp" message={cinemas.error.message} onRetry={() => void cinemas.refetch()} />
        ) : cinemas.data.length === 0 ? (
          <EmptyState title="Chưa có rạp đang hoạt động" />
        ) : (
          <ul className="divide-y divide-app-border border-y border-app-border">
            {cinemas.data.map((cinema) => (
              <li key={cinema.id} className="grid gap-2 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6">
                <div className="min-w-0">
                  <h2 className="font-semibold">{cinema.name}</h2>
                  <p className="mt-1 break-words text-sm text-app-secondary">{cinema.address}</p>
                </div>
                {/* Bấm vào số hoặc email để gọi và soạn thư ngay. */}
                <div className="flex flex-col gap-1 text-sm sm:items-end">
                  {cinema.phone && <a href={'tel:' + cinema.phone} className="inline-flex min-h-8 items-center rounded-sm font-mono font-tabular font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">{cinema.phone}</a>}
                  {cinema.email && <a href={'mailto:' + cinema.email} className="inline-flex min-h-8 items-center break-all rounded-sm text-brand-text-light hover:underline focus-visible:outline-brand">{cinema.email}</a>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
