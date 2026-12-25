import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useAuth } from '../../../core/auth/useAuth';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { ErrorState } from '../../../shared/components/ErrorState';
import { RatingStars } from '../../../shared/components/RatingStars';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { loadMovieReviews, loadMyReview, reviewsKey, type MovieReviews } from '../services/reviewsApi';
import { MyReviewForm } from './MyReviewForm';

/** Điểm trung bình và số bài theo từng mức sao. */
function RatingOverview({ reviews }: { reviews: MovieReviews }) {
  if (reviews.ratingAverage === null) return null;
  return (
    <div className="flex flex-wrap items-center gap-6 rounded-xl border border-app-border bg-app-surface p-4 sm:p-5">
      <div className="text-center">
        <p className="text-4xl font-bold">{reviews.ratingAverage.toLocaleString('vi-VN', { minimumFractionDigits: 1 })}</p>
        <RatingStars rating={reviews.ratingAverage} className="mt-1" />
        <p className="mt-1 text-xs text-app-secondary">{reviews.ratingCount} đánh giá</p>
      </div>
      <dl className="min-w-48 flex-1 space-y-1 text-xs">
        {reviews.distribution.map(({ rating, count }) => (
          <div key={rating} className="flex items-center gap-2">
            <dt className="w-10 shrink-0 text-app-secondary">{rating} sao</dt>
            {/* Thanh chỉ để so sánh nhanh, con số bên cạnh mới là dữ liệu chính. */}
            <div aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-app-subtle">
              <div className="h-full rounded-full bg-vip" style={{ width: (count / reviews.ratingCount) * 100 + '%' }} />
            </div>
            <dd className="w-8 shrink-0 text-right font-mono font-tabular">{count}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Đánh giá của khán giả ở cuối trang phim, kèm form cho khách đã xem. */
export function MovieReviewsSection({ movieId }: { movieId: number }) {
  const { user } = useAuth();
  // Trang đánh giá chỉ là phần phụ của trang phim nên không đưa lên địa chỉ trang.
  const [page, setPage] = useState(1);
  const reviews = useQuery({
    queryKey: [...reviewsKey(movieId), 'page', page],
    queryFn: ({ signal }) => loadMovieReviews(movieId, page, signal),
    // Giữ danh sách cũ trong lúc chuyển trang để màn hình không giật.
    placeholderData: (previous) => previous,
  });
  const mine = useQuery({
    queryKey: [...reviewsKey(movieId), 'mine', user?.id],
    queryFn: ({ signal }) => loadMyReview(movieId, signal),
    enabled: Boolean(user),
  });

  return (
    <section aria-labelledby="movie-reviews" className="mt-9 space-y-4 border-t border-app-border pt-6">
      <h2 id="movie-reviews" className="text-xl font-semibold">Đánh giá của khán giả</h2>
      {/* Form chỉ mở cho khách máy chủ xác nhận đã xem phim. */}
      {mine.data && (mine.data.canReview ? (
        <MyReviewForm key={mine.data.review?.id ?? 'new'} movieId={movieId} review={mine.data.review} />
      ) : (
        <p className="text-sm text-app-secondary">Bạn đánh giá được sau khi xem phim này tại rạp.</p>
      ))}
      {reviews.isPending ? <SkeletonBlock className="h-32 w-full rounded-xl" /> : reviews.isError ? (
        <ErrorState title="Không thể tải đánh giá" message={reviews.error.message} onRetry={() => void reviews.refetch()} />
      ) : (
        <>
          <RatingOverview reviews={reviews.data} />
          {reviews.data.items.length === 0 ? <p className="text-sm text-app-secondary">Chưa có đánh giá nào.</p> : (
            <ul className="divide-y divide-app-border">
              {reviews.data.items.map((review) => (
                <li key={review.id} className="space-y-1.5 py-4">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-sm font-semibold">{review.authorName}</span>
                    <RatingStars rating={review.rating} />
                    <time dateTime={review.createdAt} className="text-xs text-app-muted">{formatVietnamDateTime(review.createdAt)}</time>
                  </div>
                  {review.comment && <p className="max-w-3xl whitespace-pre-line break-words text-sm text-app-secondary">{review.comment}</p>}
                </li>
              ))}
            </ul>
          )}
          {reviews.data.pagination.totalPages > 1 && (
            <div className="flex items-center gap-2 text-sm">
              <Button variant="outline" size="sm" disabled={page <= 1 || reviews.isPlaceholderData} onClick={() => setPage(page - 1)}>Mới hơn</Button>
              <span className="text-app-secondary">Trang {page}/{reviews.data.pagination.totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= reviews.data.pagination.totalPages || reviews.isPlaceholderData} onClick={() => setPage(page + 1)}>Cũ hơn</Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
