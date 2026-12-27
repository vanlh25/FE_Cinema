import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, TicketPercent } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppApiError } from '../../../core/types/api.types';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { PersonalPromotions } from '../components/PersonalPromotions';
import { PromotionOfferCard } from '../components/PromotionOfferCard';
import {
  fetchPublicPromotions,
  parsePromotionsPage,
} from '../services/publicPromotionsService';

/**
 * Trang Ưu đãi & Khuyến mãi công khai (/promotions).
 * Lấy danh sách mã giảm giá đang hiệu lực từ GET /promotions/public kèm phân trang URL.
 */
export default function PromotionsPage() {
  // Đọc số trang hiện tại từ URLSearchParams để hỗ trợ reload và Back/Forward.
  const [searchParams, setSearchParams] = useSearchParams();
  const page = useMemo(() => parsePromotionsPage(searchParams), [searchParams]);

  // Truy vấn các chương trình ưu đãi đang mở từ máy chủ.
  const promotionsQuery = useQuery({
    queryKey: ['public-promotions', page],
    queryFn: ({ signal }) => fetchPublicPromotions(page, signal),
  });

  // Cập nhật số trang lên thanh địa chỉ khi bấm Trước/Sau.
  const handlePageChange = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage <= 1) {
      next.delete('page');
    } else {
      next.set('page', String(nextPage));
    }
    setSearchParams(next);
  };

  // Trích xuất danh sách ưu đãi và thông tin phân trang.
  const promotions = promotionsQuery.data?.promotions ?? [];
  const pagination = promotionsQuery.data?.pagination;
  const currentPage = pagination?.page ?? page;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);

  // Render trang Ưu đãi với đầy đủ 4 trạng thái Loading/Error/Empty/Success.
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 xl:px-8">
      {/* Đầu trang giới thiệu rõ cách áp dụng mã giảm giá */}
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-app-text">Ưu đãi &amp; Khuyến mãi</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-app-secondary">
          Sao chép mã giảm giá đang áp dụng bên dưới và nhập trực tiếp ở bước kiểm tra đơn đặt vé
          để nhận ưu đãi tức thì.
        </p>
      </header>

      {/* Khách có quà riêng thì thấy ngay trước danh sách chung. */}
      <PersonalPromotions />

      {promotionsQuery.isPending ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-label="Đang tải ưu đãi">
          {Array.from({ length: 6 }).map((_, index) => (
            <SkeletonBlock key={index} className="h-56 w-full rounded-xl" />
          ))}
        </div>
      ) : promotionsQuery.isError ? (
        <ErrorState
          title="Không thể tải danh sách ưu đãi"
          message={
            promotionsQuery.error instanceof AppApiError
              ? promotionsQuery.error.message
              : 'Vui lòng kiểm tra kết nối và thử lại.'
          }
          onRetry={() => void promotionsQuery.refetch()}
        />
      ) : promotions.length === 0 ? (
        <EmptyState
          icon={<TicketPercent className="h-7 w-7" strokeWidth={1.75} />}
          title="Hiện chưa có chương trình ưu đãi nào đang mở"
          description="Các mã giảm giá vé xem phim mới sẽ xuất hiện tại đây ngay khi mở áp dụng."
          action={
            <Link
              to="/movies"
              className="inline-flex min-h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Khám phá phim đang chiếu
            </Link>
          }
        />
      ) : (
        <>
          {/* Lưới thẻ voucher công khai */}
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {promotions.map((promotion) => (
              <PromotionOfferCard key={promotion.id} promotion={promotion} />
            ))}
          </div>

          {/* Thanh phân trang khi có từ 2 trang ưu đãi trở lên */}
          {totalPages > 1 && (
            <nav
              aria-label="Phân trang ưu đãi"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-app-border bg-app-surface px-4 py-3 text-xs text-app-secondary"
            >
              <p className="font-mono font-tabular">
                Tổng{' '}
                <strong className="text-app-text">
                  {pagination?.totalItems ?? promotions.length}
                </strong>{' '}
                ưu đãi · Trang{' '}
                <strong className="text-app-text">
                  {currentPage}/{totalPages}
                </strong>
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1}
                  leftIcon={<ChevronLeft className="h-4 w-4" strokeWidth={1.75} />}
                  onClick={() => handlePageChange(currentPage - 1)}
                >
                  Trước
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= totalPages}
                  rightIcon={<ChevronRight className="h-4 w-4" strokeWidth={1.75} />}
                  onClick={() => handlePageChange(currentPage + 1)}
                >
                  Sau
                </Button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
