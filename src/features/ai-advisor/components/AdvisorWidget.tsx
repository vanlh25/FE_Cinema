import { Maximize2, MessageCircle, X } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ClearChatButton } from './ClearChatButton';
import { PageLoader } from '../../../shared/components/PageLoader';

// Chỉ tải phần chat khi khách mở khung
const AdvisorChatView = lazy(() => import('./AdvisorChatView'));
// Ẩn ở trang trợ lý (trùng) và luồng đặt vé (che thanh tóm tắt đơn)
const HIDDEN_PREFIXES = ['/assistant', '/booking', '/login', '/register', '/forgot-password'];

/** Nút chat nổi ở góc phải dưới của khu vực khách hàng. */
export function AdvisorWidget() {
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  if (HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return null;

  if (!isOpen) {
    return (
      <button type="button" onClick={() => setIsOpen(true)} className="fixed bottom-4 right-4 z-30 inline-flex h-12 min-w-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand text-sm sm:px-4 font-semibold text-white shadow-lg hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2">
        <MessageCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        {/* Điện thoại chỉ hiện biểu tượng để không che nút của trang, trình đọc màn hình vẫn đọc tên. */}
        <span className="sr-only sm:not-sr-only">Trợ lý phim</span>
      </button>
    );
  }

  return (
    <section
      aria-label="Trợ lý phim"
      // Escape đóng khung như một hộp thoại nhỏ
      onKeyDown={(event) => {
        // Hộp hỏi xóa nằm ngoài khung này, Escape ở đó chỉ đóng hộp hỏi
        const isInside = event.target instanceof Node && event.currentTarget.contains(event.target);
        if (event.key === 'Escape' && isInside) setIsOpen(false);
      }}
      className="fixed bottom-4 right-4 z-30 flex h-[min(34rem,calc(100dvh-6rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-app-border-strong bg-app-bg shadow-xl"
    >
      <header className="flex items-center justify-between border-b border-app-border bg-app-surface px-3 py-2">
        <h2 className="text-sm font-semibold text-app-text">Trợ lý phim</h2>
        <div className="flex gap-1">
          <ClearChatButton isIconOnly />
          <Link to="/assistant" onClick={() => setIsOpen(false)} aria-label="Mở toàn trang" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-app-muted hover:bg-app-subtle focus-visible:outline-brand">
            <Maximize2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
          <button type="button" autoFocus onClick={() => setIsOpen(false)} aria-label="Đóng trợ lý phim" className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-app-muted hover:bg-app-subtle focus-visible:outline-brand">
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </header>
      <Suspense fallback={<PageLoader label="Đang mở trợ lý…" />}>
        <AdvisorChatView />
      </Suspense>
    </section>
  );
}
