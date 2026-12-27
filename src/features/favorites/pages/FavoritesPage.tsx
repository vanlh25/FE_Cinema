import { useQuery } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../core/auth/useAuth';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { MovieCard } from '../../../shared/components/MovieCard';
import { PageLoader } from '../../../shared/components/PageLoader';
import { AccountPagination } from '../../account/components/AccountPagination';
import { useAccountPageNumber } from '../../account/hooks/useAccountPageNumber';
import { FavoriteButton } from '../components/FavoriteButton';
import { favoritesKey, loadFavorites } from '../services/favoritesApi';

/** Các phim khách đã thích, mới thích đứng trước. */
function FavoriteList({ userId }: { userId: number }) {
  const page = useAccountPageNumber();
  const favorites = useQuery({
    queryKey: [...favoritesKey(userId), 'page', page],
    queryFn: ({ signal }) => loadFavorites(page, signal),
  });
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Phim yêu thích</h1>
        <p className="mt-2 text-sm text-app-secondary">Phim chưa có lịch chiếu sẽ được báo cho bạn khi mở bán.</p>
      </header>
      {favorites.isPending ? <PageLoader label="Đang tải phim yêu thích…" /> : favorites.isError ? (
        <ErrorState title="Không thể tải phim yêu thích" message={favorites.error.message} onRetry={() => void favorites.refetch()} />
      ) : (
        <>
          {favorites.data.items.length === 0 ? (
            <EmptyState
              icon={<Heart className="h-6 w-6" strokeWidth={1.75} />}
              title="Chưa có phim yêu thích"
              description="Bấm hình trái tim trên phim bạn muốn theo dõi."
              action={<Link to="/movies" className="inline-flex min-h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:outline-brand">Xem danh sách phim</Link>}
            />
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
              {favorites.data.items.map((movie) => (
                <MovieCard key={movie.id} movie={movie} posterAction={<FavoriteButton movieId={movie.id} title={movie.title} />} />
              ))}
            </div>
          )}
          <AccountPagination pagination={favorites.data.pagination} />
        </>
      )}
    </div>
  );
}

export default function FavoritesPage() {
  const { user } = useAuth();
  return user ? <FavoriteList userId={user.id} /> : null;
}
