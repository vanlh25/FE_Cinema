import { useQuery } from '@tanstack/react-query';
import { Building2, Calendar, ChevronLeft, ChevronRight, Mail, MapPin, Phone, Search } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppApiError } from '../../../core/types/api.types';
import { Badge, type BadgeVariant } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { Input } from '../../../shared/components/Input';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import {
  fetchPublicCinemasDirectory,
  parsePublicCinemaQuery,
  serializePublicCinemaQuery,
  type PublicCinemaStatus,
} from '../services/publicCinemasService';

// Bản đồ nhãn tiếng Việt và màu sắc cho trạng thái cụm rạp công khai.
const CINEMA_STATUS_META: Record<PublicCinemaStatus, { label: string; variant: BadgeVariant }> = {
  ACTIVE: { label: 'Đang hoạt động', variant: 'success' },
  MAINTENANCE: { label: 'Đang bảo trì', variant: 'warning' },
  INACTIVE: { label: 'Tạm ngừng', variant: 'neutral' },
};

/**
 * Trang Hệ thống cụm rạp công khai (/cinemas).
 * Kết nối trực tiếp GET /cinemas, hỗ trợ tìm theo tên/khu vực và chuyển nhanh sang lịch chiếu của từng rạp.
 */
export default function CinemasPage() {
  // Đồng bộ bộ lọc tìm kiếm và phân trang với thanh địa chỉ URL.
  const [searchParams, setSearchParams] = useSearchParams();
  const query = useMemo(() => parsePublicCinemaQuery(searchParams), [searchParams]);

  // Trạng thái cục bộ cho ô nhập tên rạp và khu vực trước khi bấm Tìm.
  const [nameInput, setNameInput] = useState(query.name);
  const [addressInput, setAddressInput] = useState(query.address);

  // Đồng bộ lại ô nhập khi người dùng bấm Back/Forward trên trình duyệt.
  useEffect(() => {
    setNameInput(query.name);
    setAddressInput(query.address);
  }, [query.address, query.name]);

  // Tải danh sách cụm rạp từ Backend qua TanStack Query.
  const cinemasQuery = useQuery({
    queryKey: ['public-cinemas-directory', query],
    queryFn: ({ signal }) => fetchPublicCinemasDirectory(query, signal),
  });

  // Cập nhật bộ lọc lên URL và quay về trang 1 khi gửi biểu mẫu tìm kiếm.
  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextParams = serializePublicCinemaQuery(
      { ...query, name: nameInput.trim(), address: addressInput.trim(), page: 1 },
      searchParams,
    );
    setSearchParams(nextParams);
  };

  // Xóa sạch điều kiện lọc và tải lại danh sách đầy đủ từ trang 1.
  const handleClearFilters = () => {
    setNameInput('');
    setAddressInput('');
    setSearchParams(
      serializePublicCinemaQuery({ ...query, name: '', address: '', page: 1 }, searchParams),
    );
  };

  // Chuyển trang danh sách cụm rạp theo phản hồi phân trang từ server.
  const handlePageChange = (nextPage: number) => {
    setSearchParams(serializePublicCinemaQuery({ ...query, page: nextPage }, searchParams));
  };

  // Trích xuất dữ liệu hiển thị và cờ đang có bộ lọc hoạt động.
  const hasFilters = Boolean(query.name || query.address);
  const cinemas = cinemasQuery.data?.cinemas ?? [];
  const pagination = cinemasQuery.data?.pagination;
  const currentPage = pagination?.page ?? query.page;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);

  // Render trang danh bạ cụm rạp theo chuẩn Light-First của DESIGN_SYSTEM.md.
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 xl:px-8">
      {/* Tiêu đề trang và mô tả ngắn gọn */}
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-app-text">Hệ thống cụm rạp</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-app-secondary">
          Tra cứu địa chỉ, thông tin liên hệ và mở nhanh lịch chiếu đang bán vé tại từng cụm rạp
          CinePulse.
        </p>
      </header>

      {/* Thanh tìm kiếm cụm rạp theo tên và khu vực/địa chỉ */}
      <form
        onSubmit={handleSearchSubmit}
        className="grid gap-3 rounded-xl border border-app-border bg-app-surface p-4 sm:grid-cols-[1fr_1fr_auto]"
      >
        <Input
          label="Tên cụm rạp"
          placeholder="Ví dụ: CinePulse Quận 1"
          value={nameInput}
          onChange={(event) => setNameInput(event.target.value)}
        />
        <Input
          label="Khu vực / Địa chỉ"
          placeholder="Nhập tên quận, đường hoặc thành phố"
          value={addressInput}
          onChange={(event) => setAddressInput(event.target.value)}
        />
        <div className="flex items-end gap-2">
          <Button
            type="submit"
            variant="primary"
            leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}
          >
            Tìm rạp
          </Button>
          {hasFilters && (
            <Button type="button" variant="outline" onClick={handleClearFilters}>
              Xóa lọc
            </Button>
          )}
        </div>
      </form>

      {/* Xử lý đủ 4 trạng thái Loading, Error, Empty và Success */}
      {cinemasQuery.isPending ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-label="Đang tải danh sách rạp">
          {Array.from({ length: 6 }).map((_, index) => (
            <SkeletonBlock key={index} className="h-52 w-full rounded-xl" />
          ))}
        </div>
      ) : cinemasQuery.isError ? (
        <ErrorState
          title="Không thể tải danh sách cụm rạp"
          message={
            cinemasQuery.error instanceof AppApiError
              ? cinemasQuery.error.message
              : 'Vui lòng kiểm tra kết nối và thử lại.'
          }
          onRetry={() => void cinemasQuery.refetch()}
        />
      ) : cinemas.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-7 w-7" strokeWidth={1.75} />}
          title={hasFilters ? 'Không tìm thấy cụm rạp phù hợp' : 'Hiện chưa có cụm rạp nào'}
          description={
            hasFilters
              ? 'Thử đổi tên rạp hoặc khu vực tìm kiếm để xem các cụm rạp khác.'
              : 'Danh sách hệ thống rạp sẽ sớm được cập nhật.'
          }
          action={
            hasFilters ? (
              <Button type="button" variant="secondary" onClick={handleClearFilters}>
                Xem tất cả rạp
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Lưới thẻ thông tin từng cụm rạp */}
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {cinemas.map((cinema) => {
              // Tra cứu nhãn hiển thị và xác định rạp có đang mở lịch chiếu hay không.
              const statusMeta = CINEMA_STATUS_META[cinema.status];
              const isOpenForShowtimes = cinema.status === 'ACTIVE';

              return (
                <article
                  key={cinema.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-app-border bg-app-surface p-5"
                >
                  <div className="space-y-3">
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
                        <span className="break-words">{cinema.address}</span>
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
                  <div className="border-t border-app-border pt-4">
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
            })}
          </div>

          {/* Thanh phân trang server khi có từ 2 trang trở lên */}
          {totalPages > 1 && (
            <nav
              aria-label="Phân trang cụm rạp"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-app-border bg-app-surface px-4 py-3 text-xs text-app-secondary"
            >
              <p className="font-mono font-tabular">
                Tổng <strong className="text-app-text">{pagination?.totalItems ?? cinemas.length}</strong>{' '}
                cụm rạp · Trang{' '}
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
