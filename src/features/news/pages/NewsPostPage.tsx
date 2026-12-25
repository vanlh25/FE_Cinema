import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { AppApiError } from '../../../core/types/api.types';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { loadNewsPost } from '../services/newsApi';
import { resizeImage } from '../../../shared/utils/imageUrl';

/** Trang đọc một bài tin. */
export default function NewsPostPage() {
  const { slug = '' } = useParams();
  const post = useQuery({ queryKey: ['news', 'post', slug], queryFn: ({ signal }) => loadNewsPost(slug, signal) });
  // Bài bị gỡ hoặc địa chỉ sai khác với lỗi mạng.
  const isMissing = post.error instanceof AppApiError && post.error.status === 404;
  return (
    <div className="mx-auto max-w-3xl px-4 pb-14 pt-6 sm:px-6 sm:pt-9">
      <Link to="/news" className="inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /> Tin tức
      </Link>
      {post.isPending ? <PageLoader label="Đang mở bài viết…" /> : isMissing ? (
        <EmptyState title="Không tìm thấy bài viết" description="Bài viết đã được gỡ hoặc đường dẫn không đúng." />
      ) : post.isError ? (
        <ErrorState title="Không thể mở bài viết" message={post.error.message} onRetry={() => void post.refetch()} />
      ) : (
        <article className="mt-3">
          <h1 className="break-words text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{post.data.title}</h1>
          <time dateTime={post.data.publishedAt} className="mt-3 block text-sm text-app-muted">{formatVietnamDateTime(post.data.publishedAt)}</time>
          {post.data.coverUrl && <img src={resizeImage(post.data.coverUrl, 1600)} alt="" className="mt-6 aspect-video w-full rounded-xl object-cover" />}
          <p className="mt-6 break-words text-lg font-medium leading-relaxed">{post.data.summary}</p>
          {/* Chữ thuần: React tự thoát ký tự HTML, xuống dòng giữ nguyên như lúc soạn. */}
          <div className="mt-5 whitespace-pre-line break-words leading-relaxed text-app-secondary">{post.data.content}</div>
        </article>
      )}
    </div>
  );
}
