import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { NewsCard } from '../../news/components/NewsCard';
import { loadNews } from '../../news/services/newsApi';

// Trang chủ chỉ giới thiệu vài bài mới nhất.
const HOME_NEWS_COUNT = 3;

/** Tin mới ở trang chủ, ẩn hẳn khi rạp chưa đăng bài nào. */
export function HomeNews() {
  const news = useQuery({ queryKey: ['news', 'home'], queryFn: ({ signal }) => loadNews(1, HOME_NEWS_COUNT, signal) });
  if (!news.data?.items.length) return null;
  return (
    <section aria-labelledby="home-news" className="py-10 sm:py-14">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h2 id="home-news" className="text-2xl font-bold tracking-tight sm:text-3xl">Tin tức</h2>
        <Link to="/news" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold text-brand-text-light hover:bg-brand-soft-light focus-visible:outline-brand">
          Xem tất cả <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>
      <div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        {news.data.items.map((post) => <NewsCard key={post.id} post={post} />)}
      </div>
    </section>
  );
}
