import { Newspaper } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import type { NewsListItem } from '../services/newsApi';
import { resizeImage } from '../../../shared/utils/imageUrl';

/** Thẻ một bài tin, bấm tiêu đề để đọc. */
export function NewsCard({ post }: { post: NewsListItem }) {
  return (
    <article className="flex h-full min-w-0 flex-col">
      <div className="aspect-video overflow-hidden rounded-lg bg-app-subtle">
        {post.coverUrl ? (
          <img src={resizeImage(post.coverUrl, 800)} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          // Bài không có ảnh bìa vẫn giữ khung để lưới thẳng hàng.
          <div className="flex h-full items-center justify-center text-app-muted"><Newspaper className="h-8 w-8" strokeWidth={1.75} aria-hidden="true" /></div>
        )}
      </div>
      <h3 className="mt-3 line-clamp-2 break-words font-semibold leading-snug">
        <Link to={'/news/' + post.slug} className="rounded-sm hover:underline focus-visible:outline-brand">{post.title}</Link>
      </h3>
      <p className="mt-1.5 line-clamp-3 break-words text-sm text-app-secondary">{post.summary}</p>
      <time dateTime={post.publishedAt} className="mt-2 text-xs text-app-muted">{formatVietnamDateTime(post.publishedAt)}</time>
    </article>
  );
}
