import { useRef } from 'react';
import { AppApiError } from '../../../core/types/api.types';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { MovieCard } from '../../../shared/components/MovieCard';
import { PosterCardSkeleton } from '../../../shared/components/Skeleton';
import { FavoriteButton } from '../../favorites/components/FavoriteButton';
import { MovieFilters } from '../components/MovieFilters';
import { MoviePagination } from '../components/MoviePagination';
import { useMovieSearchParams } from '../hooks/useMovieSearchParams';
import { MOVIE_STATUS_LABELS } from '../types/movies.types';

// Lưới tải và lưới kết quả có cùng kích thước để không dịch chuyển poster.
const POSTER_GRID = 'grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5';
// Giới hạn số skeleton để deep link pageSize lớn không tạo hàng trăm placeholder.
const MAX_PLACEHOLDERS = 10;

/** Danh sách phim công khai; chỉ xử lý khám phá và lọc phim. */
export default function MoviesPage() {
  // Tất cả trạng thái được áp dụng đều bắt đầu từ URL hiện tại.
  const { query, result, isCorrectingPage, setFilters, setPage, clearFilters } = useMovieSearchParams();
  // Trong lúc chuyển trang, trả focus về đầu danh sách trước khi các nút unmount.
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  // Không hiển thị thông báo rỗng trong lúc điều chỉnh số trang ở deep link.
  const isLoading = result.isPending || isCorrectingPage;
  // Phân biệt catalog chưa có dữ liệu với không khớp điều kiện.
  const hasFilters = Boolean(query.search || query.genres.length || query.status || query.sortBy !== 'id');
  // Chuẩn hóa lời báo lỗi khi request không có thông tin chi tiết.
  const errorMessage = result.error instanceof AppApiError
    ? result.error.message
    : 'Vui lòng kiểm tra kết nối rồi thử lại.';
  // Đọc dữ liệu của đúng query đang hoạt động, không dùng của bộ lọc trước.
  const data = result.data;

  // PublicLayout đã cung cấp thẻ main và bề mặt Light-First.
  return (
    <div className="mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <h1 className="mb-6 text-3xl font-bold tracking-tight sm:text-4xl">Phim chiếu rạp</h1>
      {/* Giữ bộ lọc luôn hoạt động ngay cả khi request trước vẫn đang tải. */}
      <MovieFilters query={query} onChange={setFilters} onClear={clearFilters} />

      {/* Thông báo tổng số kết quả và chuyển focus có chủ đích khi phân trang. */}
      <section aria-labelledby="movie-results" className="mt-7">
        <h2
          ref={resultsHeading}
          id="movie-results"
          tabIndex={-1}
          className="scroll-mt-28 text-lg font-semibold focus-visible:outline-brand"
        >
          Kết quả
        </h2>
        <p role="status" className="mb-4 mt-1 min-h-5 text-sm text-app-secondary">
          {isLoading ? 'Đang tải phim…' : !result.isError && data ? data.pagination.totalItems + ' phim' : null}
        </p>

        {/* Các trạng thái phản hồi chỉ thay đổi vùng kết quả, không thay thanh lọc. */}
        {isLoading ? (
          <div className={POSTER_GRID} aria-hidden="true">
            {Array.from({ length: Math.min(query.pageSize, MAX_PLACEHOLDERS) }, (_, index) => (
              <PosterCardSkeleton key={index} />
            ))}
          </div>
        ) : result.isError ? (
          <ErrorState title="Không thể tải danh sách phim" message={errorMessage} onRetry={() => void result.refetch()} />
        ) : data && data.movies.length > 0 ? (
          <>
            <div className={POSTER_GRID}>
              {data.movies.map((movie) => (
                <MovieCard
                  key={movie.id}
                  movie={{
                    id: movie.id,
                    // Endpoint phim dùng name, còn thẻ dùng title.
                    title: movie.name,
                    // Ưu tiên posterUrl, hỗ trợ trường tên cũ khi dữ liệu thiếu.
                    posterUrl: movie.posterUrl?.trim() || movie.imageUrl,
                    // Giữ thể loại, thời lượng và nhãn độ tuổi từ server.
                    genre: movie.genre,
                    durationMinutes: movie.durationMinutes,
                    ageRating: movie.ageRating,
                    status: movie.status,
                    ratingAverage: movie.ratingAverage,
                  }}
                  posterAction={<FavoriteButton movieId={movie.id} title={movie.name} />}
                >
                  {/* Phim đang chiếu đã có nút đặt vé, chỉ phim sắp chiếu cần nhãn. */}
                  {movie.status === 'COMING_SOON' && <Badge variant="info" size="sm">{MOVIE_STATUS_LABELS.COMING_SOON}</Badge>}
                </MovieCard>
              ))}
            </div>
            <MoviePagination
              pagination={data.pagination}
              onPageChange={(page) => {
                // Trên mobile, đưa người dùng về đầu danh sách sau thao tác ở cuối trang.
                resultsHeading.current?.focus({ preventScroll: true });
                resultsHeading.current?.scrollIntoView?.();
                // Ghi trang mới thành một mục riêng trong history.
                setPage(page);
              }}
            />
          </>
        ) : (
          <EmptyState
            title={hasFilters ? 'Không tìm thấy phim phù hợp' : 'Chưa có phim để hiển thị'}
            description={hasFilters ? 'Thử đổi từ khóa hoặc bỏ bớt điều kiện lọc.' : 'Danh sách phim sẽ được cập nhật khi có phim mới.'}
            action={hasFilters ? <Button variant="outline" onClick={clearFilters}>Bỏ lọc và xem tất cả</Button> : undefined}
          />
        )}
      </section>
    </div>
  );
}
