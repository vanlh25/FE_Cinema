import { useQuery } from '@tanstack/react-query';
import { AppApiError } from '../../../core/types/api.types';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PosterCardSkeleton } from '../../../shared/components/Skeleton';
import { loadBanners } from '../../news/services/newsApi';
import { HomeNews } from '../components/HomeNews';
import { HomeHighlights } from '../components/HomeHighlights';
import { HomeHero } from '../components/HomeHero';
import { HomeMovieSection } from '../components/HomeMovieSection';
import { useHomeData } from '../hooks/useHomeData';

/** Trang chủ public hiển thị dữ liệu thật từ GET /home và banner phim từ GET /banners/active. */
export default function HomePage() {
  const { data, isPending, isError, error, refetch } = useHomeData();
  const bannersQuery = useQuery({
    queryKey: ['home-banners'],
    queryFn: ({ signal }) => loadBanners(signal),
  });

  if (isPending) {
    return <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"><div className="grid grid-cols-2 gap-4 sm:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <PosterCardSkeleton key={index} />)}</div></main>;
  }

  if (isError) {
    const message = error instanceof AppApiError ? error.message : 'Không thể tải nội dung trang chủ lúc này.';
    return <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6"><ErrorState message={message} onRetry={() => void refetch()} /></main>;
  }

  if (!data) return <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6"><EmptyState title="Trang chủ chưa có dữ liệu" description="Vui lòng thử lại sau ít phút." /></main>;

  const heroMovie = data.audiencePick ?? data.nowShowing[0] ?? data.comingSoon[0] ?? null;

  return (
    <>
      <HomeHero banners={Array.isArray(bannersQuery.data) ? bannersQuery.data : []} movie={heroMovie} isBestSeller={data.isBestSeller} />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <HomeMovieSection id="dang-chieu" title="Đang chiếu" description="Những bộ phim bạn có thể xem ngay tại rạp." movies={data.nowShowing} emptyDescription="Hiện chưa có phim đang chiếu. Hãy quay lại sau." showCatalogLink />
        <HomeMovieSection id="sap-chieu" title="Sắp chiếu" description="Đặt lịch trước cho những câu chuyện sắp ra mắt." movies={data.comingSoon} emptyDescription="Chưa có lịch phim sắp chiếu được công bố." />
        <HomeHighlights data={data} />
        <HomeNews />
      </main>
    </>
  );
}
