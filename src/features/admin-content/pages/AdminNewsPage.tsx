import { Link } from 'react-router-dom';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { ContentListPage } from '../components/ContentListPage';
import { NewsFormModal } from '../components/NewsFormModal';
import type { AdminNewsPost } from '../services/adminContentApi';

/** Quản lý tin tức, gồm cả bản nháp. */
export default function AdminNewsPage() {
  return (
    <ContentListPage<AdminNewsPost>
      kind="news"
      path="/news/admin"
      title="Tin tức"
      addLabel="Viết bài"
      unit="bài viết"
      emptyTitle="Chưa có bài viết nào"
      emptyDescription="Bài đã đăng hiện ở trang chủ và trang Tin tức."
      renderItem={(post) => (
        <div className="space-y-1">
          <p className="break-words font-semibold">
            {/* Bản nháp chưa có trang công khai để mở. */}
            {post.isPublished ? <Link to={'/news/' + post.slug} className="rounded-sm hover:underline focus-visible:outline-brand">{post.title}</Link> : post.title}
          </p>
          <p className="line-clamp-2 break-words text-sm text-app-secondary">{post.summary}</p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-app-secondary">
            <Badge variant={post.isPublished ? 'success' : 'neutral'}>{post.isPublished ? 'Đã đăng' : 'Bản nháp'}</Badge>
            <span>{post.isPublished && post.publishedAt ? 'Đăng ' + formatVietnamDateTime(post.publishedAt) : 'Sửa ' + formatVietnamDateTime(post.updatedAt)}</span>
          </div>
        </div>
      )}
      renderForm={(post, onClose) => <NewsFormModal post={post} onClose={onClose} />}
    />
  );
}
