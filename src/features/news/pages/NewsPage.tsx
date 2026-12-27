import { useQuery } from '@tanstack/react-query';
import { Newspaper } from 'lucide-react';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { AccountPagination } from '../../account/components/AccountPagination';
import { useAccountPageNumber } from '../../account/hooks/useAccountPageNumber';
import { NewsCard } from '../components/NewsCard';
import { loadNews, NEWS_PAGE_SIZE } from '../services/newsApi';

/** Danh sách tin tức công khai, số trang nằm trên địa chỉ. */
export default function NewsPage() {
  const page = useAccountPageNumber();
  const news = useQuery({ queryKey: ['news', 'list', page], queryFn: ({ signal }) => loadNews(page, NEWS_PAGE_SIZE, signal) });
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Tin tức</h1>
      {news.isPending ? <PageLoader label="Đang tải tin tức…" /> : news.isError ? (
        <ErrorState title="Không thể tải tin tức" message={news.error.message} onRetry={() => void news.refetch()} />
      ) : news.data.items.length === 0 ? (
        <EmptyState icon={<Newspaper className="h-6 w-6" strokeWidth={1.75} />} title="Chưa có tin tức" description="Thông tin về phim và chương trình của rạp sẽ được đăng tại đây." />
      ) : (
        <>
          <div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {news.data.items.map((post) => <NewsCard key={post.id} post={post} />)}
          </div>
          <AccountPagination pagination={news.data.pagination} />
        </>
      )}
    </div>
  );
}
