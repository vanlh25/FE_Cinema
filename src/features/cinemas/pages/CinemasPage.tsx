import { useQuery } from '@tanstack/react-query';
import { Building2, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppApiError } from '../../../core/types/api.types';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { Input } from '../../../shared/components/Input';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { CinemaCard } from '../components/CinemaCard';
import { CinemaMapModal } from '../components/CinemaMapModal';
import {
  fetchCinemaCities,
  fetchPublicCinemasDirectory,
  parsePublicCinemaQuery,
  serializePublicCinemaQuery,
  type PublicCinemaDirectoryItem,
} from '../services/publicCinemasService';

/**
 * Trang Hệ thống cụm rạp công khai (/cinemas).
 * Kết nối trực tiếp GET /cinemas, hỗ trợ tìm theo tên, tỉnh thành và chuyển nhanh sang lịch chiếu của từng rạp.
 */
export default function CinemasPage() {
  // Đồng bộ bộ lọc tìm kiếm và phân trang với thanh địa chỉ URL.
  const [searchParams, setSearchParams] = useSearchParams();
  const query = useMemo(() => parsePublicCinemaQuery(searchParams), [searchParams]);

  // Trạng thái cục bộ cho ô nhập tên rạp trước khi bấm Tìm.
  const [nameInput, setNameInput] = useState(query.name);
  // Rạp đang mở bản đồ.
  const [mapCinema, setMapCinema] = useState<PublicCinemaDirectoryItem | null>(null);

  // Đồng bộ lại ô nhập khi người dùng bấm Back/Forward trên trình duyệt.
  useEffect(() => {
    setNameInput(query.name);
  }, [query.name]);

  // Tải danh sách cụm rạp từ Backend qua TanStack Query.
  const cinemasQuery = useQuery({
    queryKey: ['public-cinemas-directory', query],
    queryFn: ({ signal }) => fetchPublicCinemasDirectory(query, signal),
  });

  // Danh sách tỉnh thành lấy từ các rạp thật, ít thay đổi.
  const cities = useQuery({ queryKey: ['cinema-cities'], queryFn: ({ signal }) => fetchCinemaCities(signal), staleTime: Infinity });

  // Cập nhật bộ lọc lên URL và quay về trang 1 khi gửi biểu mẫu tìm kiếm.
  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextParams = serializePublicCinemaQuery(
      { ...query, name: nameInput.trim(), page: 1 },
      searchParams,
    );
    setSearchParams(nextParams);
  };

  // Đổi tỉnh thành thì áp dụng ngay, giữ tên rạp đang tìm.
  const handleCityChange = (city: string) => {
    setSearchParams(serializePublicCinemaQuery({ ...query, city, page: 1 }, searchParams));
  };

  // Xóa sạch điều kiện lọc và tải lại danh sách đầy đủ từ trang 1.
  const handleClearFilters = () => {
    setNameInput('');
    setSearchParams(
      serializePublicCinemaQuery({ ...query, name: '', city: '', page: 1 }, searchParams),
    );
  };

  // Chuyển trang danh sách cụm rạp theo phản hồi phân trang từ server.
  const handlePageChange = (nextPage: number) => {
    setSearchParams(serializePublicCinemaQuery({ ...query, page: nextPage }, searchParams));
  };

  // Trích xuất dữ liệu hiển thị và cờ đang có bộ lọc hoạt động.
  const hasFilters = Boolean(query.name || query.city);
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

      {/* Thanh tìm kiếm cụm rạp theo tên và tỉnh thành */}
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
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium">
          Tỉnh thành
          <select
            value={query.city}
            onChange={({ currentTarget }) => handleCityChange(currentTarget.value)}
            className="h-[42px] w-full rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <option value="">Tất cả tỉnh thành</option>
            {/* Tỉnh thành trên đường dẫn vẫn hiện khi danh sách chưa tải xong. */}
            {[...new Set([...(cities.data ?? []), ...(query.city ? [query.city] : [])])].map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
        </label>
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
              ? 'Thử đổi tên rạp hoặc tỉnh thành để xem các cụm rạp khác.'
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
            {cinemas.map((cinema) => <CinemaCard key={cinema.id} cinema={cinema} onOpenMap={setMapCinema} />)}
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
      <CinemaMapModal cinema={mapCinema} onClose={() => setMapCinema(null)} />
    </div>
  );
}
