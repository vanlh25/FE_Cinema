import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../../shared/components/EmptyState';
import { MovieCard } from '../../../shared/components/MovieCard';
import { FavoriteButton } from '../../favorites/components/FavoriteButton';
import type { IHomeMovie } from '../types/home.types';

interface IHomeMovieSectionProps {
  id: string;
  title: string;
  description: string;
  movies: IHomeMovie[];
  emptyDescription: string;
  showCatalogLink?: boolean;
}

/** Hiển thị một nhóm phim có cùng nhịp bố cục và trạng thái rỗng. */
export function HomeMovieSection({
  id,
  title,
  description,
  movies,
  emptyDescription,
  showCatalogLink = false,
}: IHomeMovieSectionProps) {
  return (
    <section id={id} className="scroll-mt-24 py-10 sm:py-14">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-app-text sm:text-3xl">{title}</h2>
          <p className="mt-1.5 text-sm text-app-secondary">{description}</p>
        </div>
        {showCatalogLink && (
          <Link
            to="/movies"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold text-brand-text-light hover:bg-brand-soft-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Xem danh sách <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        )}
      </div>
      {movies.length === 0 ? (
        <EmptyState title="Chưa có phim để hiển thị" description={emptyDescription} />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
          {/* Dùng cùng thẻ poster với trang danh sách phim và cho bấm vào để xem chi tiết. */}
          {movies.map((movie) => <MovieCard key={movie.id} movie={movie} posterAction={<FavoriteButton movieId={movie.id} title={movie.title} />} />)}
        </div>
      )}
    </section>
  );
}
