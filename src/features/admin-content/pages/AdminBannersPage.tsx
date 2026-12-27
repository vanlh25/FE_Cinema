import { Film } from 'lucide-react';
import { Badge } from '../../../shared/components/Badge';
import { formatDateOnly, todayInVietnam } from '../../../shared/utils/publicSchedule';
import { MOVIE_STATUS_LABELS } from '../../movies/types/movies.types';
import { BannerFormModal } from '../components/BannerFormModal';
import { ContentListPage } from '../components/ContentListPage';
import type { AdminBanner } from '../services/adminContentApi';

/** Tình trạng thật của banner hôm nay, tính cả phim gắn kèm và ngày bắt đầu/kết thúc. */
function describeBanner(banner: AdminBanner) {
  const today = todayInVietnam();
  if (!banner.isActive) return { label: 'Đang tắt', variant: 'neutral' } as const;
  if (!banner.movie) return { label: 'Chưa gắn phim', variant: 'warning' } as const;
  if (banner.movie.status === 'STOPPED') return { label: 'Phim đã ngừng chiếu', variant: 'warning' } as const;
  if (banner.startDate && banner.startDate.slice(0, 10) > today) return { label: 'Chưa tới ngày', variant: 'info' } as const;
  if (banner.endDate && banner.endDate.slice(0, 10) < today) return { label: 'Đã hết hạn', variant: 'warning' } as const;
  return { label: 'Đang hiện', variant: 'success' } as const;
}

/** Quản lý banner đầu trang chủ gắn theo phim. */
export default function AdminBannersPage() {
  return (
    <ContentListPage<AdminBanner>
      kind="banners"
      path="/banners"
      title="Banner trang chủ"
      addLabel="Thêm banner"
      unit="banner"
      emptyTitle="Chưa có banner nào"
      emptyDescription="Chọn phim để hiển thị trên banner đầu trang chủ. Nếu chưa có banner nào đang bật, trang chủ tự hiển thị phim bán chạy nhất 7 ngày qua."
      renderItem={(banner) => {
        const state = describeBanner(banner);
        const previewImage = banner.imageUrl ?? banner.movie?.posterUrl ?? null;
        const hasCustomLabel = Boolean(banner.movie && banner.title && banner.title !== banner.movie.title);
        return (
          <div className="flex flex-wrap items-center gap-4">
            {previewImage ? (
              <img src={previewImage} alt="" loading="lazy" className="aspect-[2/3] w-14 shrink-0 rounded-lg border border-app-border object-cover" />
            ) : (
              <div className="flex aspect-[2/3] w-14 shrink-0 items-center justify-center rounded-lg border border-app-border bg-app-subtle text-app-muted">
                <Film className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0 flex-1 basis-48 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="break-words font-semibold text-app-text">{banner.movie?.title ?? banner.title}</p>
                {hasCustomLabel && <Badge variant="brand" size="sm">{banner.title}</Badge>}
              </div>
              <p className="break-all text-xs text-app-secondary">
                {banner.movie
                  ? `${MOVIE_STATUS_LABELS[banner.movie.status]} · ${banner.movie.genre} · ${banner.movie.durationMinutes} phút`
                  : 'Banner chưa gắn phim'}
                {banner.linkUrl ? ` · Liên kết: ${banner.linkUrl}` : ''}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-app-secondary">
                <Badge variant={state.variant}>{state.label}</Badge>
                <span>Thứ tự {banner.sortOrder}</span>
                {banner.imageUrl && <span>Ảnh tùy chỉnh</span>}
                {(banner.startDate || banner.endDate) && (
                  <span>
                    {banner.startDate ? 'từ ' + formatDateOnly(banner.startDate) : ''}{' '}
                    {banner.endDate ? 'đến ' + formatDateOnly(banner.endDate) : ''}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      }}
      renderForm={(banner, onClose) => <BannerFormModal banner={banner} onClose={onClose} />}
    />
  );
}
