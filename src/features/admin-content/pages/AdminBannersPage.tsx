import { Badge } from '../../../shared/components/Badge';
import { formatDateOnly, todayInVietnam } from '../../../shared/utils/publicSchedule';
import { BannerFormModal } from '../components/BannerFormModal';
import { ContentListPage } from '../components/ContentListPage';
import type { AdminBanner } from '../services/adminContentApi';

/** Tình trạng thật của banner hôm nay, tính cả ngày bắt đầu và kết thúc. */
function describeBanner(banner: AdminBanner) {
  const today = todayInVietnam();
  if (!banner.isActive) return { label: 'Đang tắt', variant: 'neutral' } as const;
  if (banner.startDate && banner.startDate.slice(0, 10) > today) return { label: 'Chưa tới ngày', variant: 'info' } as const;
  if (banner.endDate && banner.endDate.slice(0, 10) < today) return { label: 'Đã hết hạn', variant: 'warning' } as const;
  return { label: 'Đang hiện', variant: 'success' } as const;
}

/** Quản lý banner ở trang chủ. */
export default function AdminBannersPage() {
  return (
    <ContentListPage<AdminBanner>
      kind="banners"
      path="/banners"
      title="Banner trang chủ"
      addLabel="Thêm banner"
      unit="banner"
      emptyTitle="Chưa có banner nào"
      emptyDescription="Banner hiện ở trang chủ, ngay dưới phim nổi bật."
      renderItem={(banner) => {
        const state = describeBanner(banner);
        return (
          <div className="flex flex-wrap items-center gap-4">
            <img src={banner.imageUrl} alt="" loading="lazy" className="aspect-[3/1] w-40 rounded-lg object-cover" />
            <div className="min-w-0 flex-1 basis-40 space-y-1">
              <p className="break-words font-semibold">{banner.title}</p>
              <p className="break-all text-xs text-app-secondary">{banner.linkUrl ?? 'Không gắn đường dẫn'}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-app-secondary">
                <Badge variant={state.variant}>{state.label}</Badge>
                <span>Thứ tự {banner.sortOrder}</span>
                {(banner.startDate || banner.endDate) && <span>{banner.startDate ? 'từ ' + formatDateOnly(banner.startDate) : ''} {banner.endDate ? 'đến ' + formatDateOnly(banner.endDate) : ''}</span>}
              </div>
            </div>
          </div>
        );
      }}
      renderForm={(banner, onClose) => <BannerFormModal banner={banner} onClose={onClose} />}
    />
  );
}
