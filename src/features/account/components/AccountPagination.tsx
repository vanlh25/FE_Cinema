import { Link, useSearchParams } from 'react-router-dom';
import type { IPaginationMeta } from '../../../core/types/api.types';

const linkStyle = 'inline-flex min-h-11 items-center rounded-lg border border-app-border-strong px-4 py-2 text-sm font-medium hover:bg-app-subtle focus-visible:outline-brand';

/** Tạo liên kết phân trang hỗ trợ mở tab mới, Back và reload. */
export function AccountPagination({ pagination }: { pagination: IPaginationMeta }) {
  const [params] = useSearchParams();
  const { page, totalPages } = pagination;
  // Không hiển thị điều hướng khi chỉ có một trang và người dùng đang ở trang đó.
  if (totalPages <= 1 && page <= 1) return null;
  function pageLink(next: number) {
    const query = new URLSearchParams(params);
    if (next === 1) query.delete('page');
    else query.set('page', String(next));
    return '?' + query.toString();
  }
  return (
    <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-between gap-2 border-t border-app-border pt-4">
      {page > 1 && <Link className={linkStyle} to={pageLink(Math.min(page - 1, Math.max(1, totalPages)))}>Trang trước</Link>}
      <span aria-current="page" className="text-sm text-app-secondary">Trang {page} / {Math.max(1, totalPages)}</span>
      {page < totalPages && <Link className={linkStyle} to={pageLink(page + 1)}>Trang sau</Link>}
    </nav>
  );
}
