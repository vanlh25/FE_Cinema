import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquareText } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PagerBar } from '../../../shared/components/PagerBar';
import { RatingStars, STAR_VALUES } from '../../../shared/components/RatingStars';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { fetchAdminPage, patchSearchParams } from '../../../shared/utils/adminPage';
import { parsePublicId } from '../../../shared/utils/publicSchedule';
import { setReviewHidden, type AdminReview } from '../services/adminReviewsApi';

const REVIEWS_KEY = ['admin-reviews'];
const fieldClass = 'mt-1 h-11 w-full rounded-lg border border-app-border-strong bg-app-surface px-3 focus-visible:outline-brand';

/** Quản lý đánh giá phim: lọc theo sao, ẩn bài vi phạm. */
export default function AdminReviewsPage() {
  const [params, setParams] = useSearchParams();
  const client = useQueryClient();
  // Giá trị sửa tay sai trên địa chỉ thì coi như không lọc.
  const rating = STAR_VALUES.find((value) => String(value) === params.get('rating'));
  const visibility = params.get('visibility') === 'hidden' ? 'hidden' : params.get('visibility') === 'visible' ? 'visible' : '';
  const query = { page: parsePublicId(params.get('page')) ?? 1, pageSize: 10, rating, visibility };
  const setFilter = (patch: Record<string, string>) => setParams(patchSearchParams(params, patch));

  const list = useQuery({ queryKey: [...REVIEWS_KEY, query], queryFn: ({ signal }) => fetchAdminPage<AdminReview>('/reviews', query, signal) });
  const toggle = useMutation({ mutationFn: setReviewHidden, onSuccess: () => client.invalidateQueries({ queryKey: REVIEWS_KEY }) });

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">Đánh giá phim</h1>
      <div className="grid gap-3 rounded-xl border border-app-border bg-app-surface p-4 text-sm sm:grid-cols-2 lg:max-w-xl">
        <label>
          Số sao
          <select value={rating ?? ''} onChange={(event) => setFilter({ rating: event.target.value })} className={fieldClass}>
            <option value="">Tất cả</option>
            {STAR_VALUES.map((value) => <option key={value} value={value}>{value} sao</option>)}
          </select>
        </label>
        <label>
          Trạng thái
          <select value={visibility} onChange={(event) => setFilter({ visibility: event.target.value })} className={fieldClass}>
            <option value="">Tất cả</option>
            <option value="visible">Đang hiện</option>
            <option value="hidden">Đã ẩn</option>
          </select>
        </label>
      </div>
      {toggle.isError && <p role="alert" className="text-sm text-surface-danger-text">{toggle.error.message}</p>}
      {list.isPending ? <SkeletonBlock className="h-72 w-full rounded-xl" /> : list.isError ? (
        <ErrorState title="Không tải được đánh giá" message={list.error.message} onRetry={() => void list.refetch()} />
      ) : list.data.pagination.totalItems === 0 ? (
        <EmptyState icon={<MessageSquareText className="h-6 w-6" strokeWidth={1.75} />} title="Không có đánh giá nào" description="Đánh giá của khách đã xem phim sẽ hiện ở đây." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-app-border bg-app-surface">
          <ul className="divide-y divide-app-border">
            {list.data.items.map((review) => (
              <li key={review.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                <div className="min-w-0 flex-1 basis-72 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Link to={'/movies/' + review.movieId} className="rounded-sm font-semibold hover:underline focus-visible:outline-brand">{review.movieTitle}</Link>
                    <RatingStars rating={review.rating} />
                    {review.isHidden && <Badge variant="warning">Đã ẩn</Badge>}
                  </div>
                  {review.comment ? <p className="whitespace-pre-line break-words text-sm">{review.comment}</p> : <p className="text-sm text-app-muted">Không có nhận xét</p>}
                  <p className="break-words text-xs text-app-secondary">{review.authorName} · {review.authorEmail} · {formatVietnamDateTime(review.createdAt)}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={toggle.isPending}
                  isLoading={toggle.isPending && toggle.variables.id === review.id}
                  aria-label={`${review.isHidden ? 'Hiện lại' : 'Ẩn'} đánh giá của ${review.authorName}`}
                  onClick={() => toggle.mutate({ id: review.id, isHidden: !review.isHidden })}
                >
                  {review.isHidden ? 'Hiện lại' : 'Ẩn'}
                </Button>
              </li>
            ))}
          </ul>
          <PagerBar pagination={list.data.pagination} unit="đánh giá" onPageChange={(page) => setFilter({ page: String(page) })} />
        </div>
      )}
    </div>
  );
}
