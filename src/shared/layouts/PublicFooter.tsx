import { Clapperboard } from 'lucide-react';
import { Link } from 'react-router-dom';

// Các nhóm liên kết ở chân trang khách hàng.
const FOOTER_GROUPS = [
  {
    title: 'Đặt vé',
    links: [
      { to: '/movies', label: 'Phim chiếu rạp' },
      { to: '/showtimes', label: 'Lịch chiếu' },
      { to: '/cinemas', label: 'Hệ thống rạp' },
      { to: '/promotions', label: 'Ưu đãi' },
      { to: '/news', label: 'Tin tức' },
    ],
  },
  {
    title: 'Hỗ trợ',
    links: [
      { to: '/ticket-lookup', label: 'Tra cứu vé' },
      { to: '/faq', label: 'Câu hỏi thường gặp' },
      { to: '/ticket-policy', label: 'Chính sách vé và hoàn tiền' },
      { to: '/contact', label: 'Liên hệ' },
    ],
  },
  {
    title: 'Quy định',
    links: [
      { to: '/terms', label: 'Điều khoản sử dụng' },
      { to: '/privacy', label: 'Chính sách bảo mật' },
    ],
  },
] as const;

/** Chân trang khách hàng: lối vào các trang thông tin và ghi rõ đây là đồ án. */
export function PublicFooter() {
  return (
    <footer className="border-t border-app-border bg-app-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm sm:px-6 md:grid-cols-[minmax(0,1.4fr)_minmax(0,2fr)] lg:px-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
              <Clapperboard className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span translate="no" className="text-base font-bold text-app-text">CinePulse</span>
          </div>
          <p className="max-w-sm leading-relaxed text-app-secondary">
            Đồ án tốt nghiệp về hệ thống đặt vé xem phim trực tuyến. Đây không phải rạp chiếu phim đang kinh doanh.
          </p>
          <p className="text-xs text-app-muted">Giờ chiếu hiển thị theo giờ Việt Nam.</p>
        </div>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
          {FOOTER_GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="font-semibold text-app-text">{group.title}</h2>
              <ul className="mt-2">
                {group.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="inline-flex min-h-9 items-center rounded-sm text-app-secondary hover:text-app-text hover:underline focus-visible:outline-brand">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
    </footer>
  );
}
