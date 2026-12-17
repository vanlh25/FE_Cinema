import { Clapperboard } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminDashboardPreviewSection } from './AdminDashboardPreviewSection';
import { CinemaHomePreviewSection } from './CinemaHomePreviewSection';
import { SeatMapPreviewSection } from './SeatMapPreviewSection';
import { TokensShowcaseSection } from './TokensShowcaseSection';

// Danh sách liên kết neo nhảy nhanh tới từng khối xem thử trên trang /ui-preview
const PREVIEW_JUMP_LINKS = [
  { href: '#tokens-section', label: '1. Tokens & UI' },
  { href: '#cinema-home-section', label: '2. Trang chủ Dark' },
  { href: '#seat-map-section', label: '3. Sơ đồ ghế 6 trạng thái' },
  { href: '#admin-dashboard-section', label: '4. Admin Light' },
] as const;

/**
 * Trang xem thử trực quan Design System (/ui-preview) chạy thật trên localhost.
 * Trình bày rõ 4 khối riêng biệt: Bảng Tokens & Shared UI, Trang chủ Dark Mode,
 * Sơ đồ ghế tương tác 6 trạng thái và Admin Dashboard Clean Light Mode.
 *
 * @returns Trang preview hoàn chỉnh hỗ trợ kiểm tra trực tiếp trên trình duyệt
 */
export function UiPreviewPage() {
  // Render trang preview với thanh điều hướng nhanh gắn cố định ở trên cùng
  return (
    <div
      data-surface="cinema"
      className="min-h-[100dvh] bg-cinema-bg text-cinema-text"
    >
      {/* Thanh điều hướng nhanh giúp nhảy giữa 4 khối mẫu trong 1 cú bấm */}
      <header className="sticky top-0 z-40 border-b border-cinema-border bg-cinema-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
                <Clapperboard
                  className="h-4 w-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
              <span
                translate="no"
                className="text-base font-bold tracking-tight text-cinema-text"
              >
                CinePulse
              </span>
            </Link>
            <span className="text-xs text-cinema-muted">
              / Xem thử Design System
            </span>
          </div>

          {/* Liên kết nhảy tới từng khối nội dung */}
          <nav
            aria-label="Chuyển nhanh khối xem thử"
            className="flex items-center gap-1 overflow-x-auto"
          >
            {PREVIEW_JUMP_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-cinema-secondary transition-colors duration-150 hover:bg-cinema-elevated hover:text-cinema-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      {/* Vùng thân trang chứa lần lượt 4 khối mẫu tách biệt */}
      <main className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        <TokensShowcaseSection />
        <CinemaHomePreviewSection />
        <SeatMapPreviewSection />
        <AdminDashboardPreviewSection />
      </main>
    </div>
  );
}
