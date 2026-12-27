import { Calendar, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, type BadgeVariant } from '../../../shared/components/Badge';
import { directionsUrl, type PublicCinemaDirectoryItem, type PublicCinemaStatus } from '../services/publicCinemasService';
import { CinemaPhoto } from './CinemaPhoto';

// Bản đồ nhãn tiếng Việt và màu sắc cho trạng thái cụm rạp công khai.
const CINEMA_STATUS_META: Record<PublicCinemaStatus, { label: string; variant: BadgeVariant }> = {
  ACTIVE: { label: 'Đang hoạt động', variant: 'success' },
  MAINTENANCE: { label: 'Đang bảo trì', variant: 'warning' },
  INACTIVE: { label: 'Tạm ngừng', variant: 'neutral' },
};

// Thông tin một rạp và hàm mở bản đồ do trang quản lý.
interface CinemaCardProps {
  cinema: PublicCinemaDirectoryItem;
  onOpenMap: (cinema: PublicCinemaDirectoryItem) => void;
}

/** Thẻ rạp: ảnh, địa chỉ, liên hệ, bản đồ và lối vào lịch chiếu. */
export function CinemaCard({ cinema, onOpenMap }: CinemaCardProps) {
  // Tra cứu nhãn hiển thị và xác định rạp có đang mở lịch chiếu hay không.
  const statusMeta = CINEMA_STATUS_META[cinema.status];
  const isOpenForShowtimes = cinema.status === 'ACTIVE';
  return (
    <article
      className="flex flex-col overflow-hidden rounded-xl border border-app-border bg-app-surface"
    >
      <CinemaPhoto name={cinema.name} imageUrl={cinema.imageUrl} />
      <div className="flex-1 space-y-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold leading-snug text-app-text">
            {cinema.name}
          </h2>
          <Badge variant={statusMeta.variant} size="sm" className="shrink-0">
            {statusMeta.label}
          </Badge>
        </div>

        <ul className="space-y-2 text-sm text-app-secondary">
          <li className="flex items-start gap-2">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0 text-app-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="min-w-0">
              <span className="break-words">{cinema.address}</span>
              <span className="mt-1 flex flex-wrap gap-x-4">
                <button type="button" onClick={() => onOpenMap(cinema)} className="min-h-8 cursor-pointer rounded-sm font-semibold text-brand-text-light hover:underline focus-visible:outline-brand" aria-label={'Xem bản đồ ' + cinema.name}>Xem bản đồ</button>
                <a href={directionsUrl(cinema.address)} target="_blank" rel="noreferrer" className="inline-flex min-h-8 items-center rounded-sm font-semibold text-brand-text-light hover:underline focus-visible:outline-brand" aria-label={'Chỉ đường tới ' + cinema.name}>Chỉ đường</a>
              </span>
            </span>
          </li>
          {cinema.phone && (
            <li className="flex items-center gap-2">
              <Phone
                className="h-4 w-4 shrink-0 text-app-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="font-mono text-xs font-tabular">{cinema.phone}</span>
            </li>
          )}
          {cinema.email && (
            <li className="flex items-center gap-2">
              <Mail
                className="h-4 w-4 shrink-0 text-app-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="break-all text-xs">{cinema.email}</span>
            </li>
          )}
        </ul>
      </div>

      {/* Hành động chuyển nhanh sang lịch chiếu của đúng rạp đang xem */}
      <div className="px-5 pb-5">
        {isOpenForShowtimes ? (
          <Link
            to={`/showtimes?cinemaId=${cinema.id}`}
            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Calendar className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Xem lịch chiếu</span>
          </Link>
        ) : (
          <p className="text-center text-xs font-medium text-app-muted">
            Cụm rạp tạm thời chưa mở bán vé trực tuyến
          </p>
        )}
      </div>
    </article>
  );
}
