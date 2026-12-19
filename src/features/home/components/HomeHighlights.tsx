import { CalendarDays, MapPin, Percent } from 'lucide-react';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import type { IHomePageData } from '../types/home.types';

interface IHomeHighlightsProps { data: IHomePageData; }

/** Khối thông tin gọn phía dưới danh sách phim, dùng ưu đãi hoặc rạp có lịch chiếu. */
export function HomeHighlights({ data }: IHomeHighlightsProps) {
  const cinemaNames = [...new Map(data.upcomingShowtimes.map((item) => [item.room?.cinema?.id, item.room?.cinema?.name]).filter((entry): entry is [number, string] => entry[0] !== undefined && Boolean(entry[1]))).values()];
  const hasPromotions = data.activePromotions.length > 0;
  const hasCinemas = cinemaNames.length > 0;

  if (!hasPromotions && !hasCinemas) return null;

  return (
    <section className="grid gap-5 pb-12 sm:grid-cols-2">
      {hasPromotions && (
        <div className="rounded-xl border border-app-border bg-app-surface p-5 shadow-app-card">
          <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-brand-soft text-brand-text-light"><Percent className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></span><div><h2 className="font-semibold text-app-text">Ưu đãi đang có</h2><p className="text-sm text-app-secondary">Chọn ưu đãi phù hợp cho lần xem tiếp theo.</p></div></div>
          <div className="mt-5 space-y-3">{data.activePromotions.slice(0, 3).map((promotion) => <div key={promotion.id} className="rounded-lg bg-app-subtle p-3"><div className="flex items-center justify-between gap-3"><Badge variant="brand" size="sm">{promotion.code}</Badge><span className="text-xs text-app-muted">Đến {formatVietnamDateTime(promotion.endDate).split(' ')[0]}</span></div><p className="mt-2 text-sm font-medium text-app-text">{promotion.description || 'Ưu đãi dành cho thành viên'}</p></div>)}</div>
        </div>
      )}
      {hasCinemas && (
        <div className="rounded-xl border border-app-border bg-app-surface p-5 shadow-app-card">
          <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-info-bg text-surface-info-text"><MapPin className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></span><div><h2 className="font-semibold text-app-text">Rạp có suất hôm nay</h2><p className="text-sm text-app-secondary">Xem nhanh những điểm đến đang có lịch chiếu.</p></div></div>
          <div className="mt-5 space-y-2">{cinemaNames.slice(0, 3).map((name) => <div key={name} className="flex items-center gap-2 rounded-lg bg-app-subtle px-3 py-2.5 text-sm font-medium text-app-text"><CalendarDays className="h-4 w-4 text-brand" strokeWidth={1.75} aria-hidden="true" />{name}</div>)}</div>
        </div>
      )}
    </section>
  );
}
