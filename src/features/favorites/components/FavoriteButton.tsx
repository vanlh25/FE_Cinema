import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../core/auth/useAuth';
import { cn } from '../../../core/utils/formatters';
import { favoriteIdsKey, favoritesKey, loadFavoriteIds, setFavorite } from '../services/favoritesApi';

// Danh sách phim đã thích hiếm khi đổi từ nơi khác, không cần tải lại mỗi trang.
const IDS_STALE_TIME_MS = 5 * 60 * 1000;

interface FavoriteButtonProps {
  movieId: number;
  title: string;
  // Trang chi tiết có chỗ cho chữ, thẻ phim chỉ hiện trái tim.
  hasLabel?: boolean;
}

/** Nút trái tim: đổi trạng thái ngay, máy chủ báo lỗi thì trả lại như cũ. */
export function FavoriteButton({ movieId, title, hasLabel = false }: FavoriteButtonProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const client = useQueryClient();
  const idsKey = favoriteIdsKey(user?.id);
  // Mọi nút trên trang dùng chung một lần tải.
  const ids = useQuery({
    queryKey: idsKey,
    queryFn: ({ signal }) => loadFavoriteIds(signal),
    enabled: Boolean(user),
    staleTime: IDS_STALE_TIME_MS,
  });
  const isFavorite = ids.data?.includes(movieId) ?? false;

  const toggle = useMutation({
    mutationFn: (next: boolean) => setFavorite(movieId, next),
    onMutate: async (next) => {
      await client.cancelQueries({ queryKey: idsKey });
      // Chỉ thêm hoặc bỏ đúng phim này, không ghi đè thay đổi của nút khác.
      client.setQueryData<number[]>(idsKey, (current = []) =>
        next ? [...current.filter((id) => id !== movieId), movieId] : current.filter((id) => id !== movieId));
    },
    // Thành công hay lỗi đều lấy lại danh sách đúng từ máy chủ.
    onSettled: () => client.invalidateQueries({ queryKey: favoritesKey(user?.id) }),
  });

  const label = isFavorite ? 'Bỏ thích phim ' + title : 'Thích phim ' + title;
  return (
    <button
      type="button"
      aria-pressed={isFavorite}
      aria-label={hasLabel ? undefined : label}
      disabled={toggle.isPending || (Boolean(user) && ids.isPending)}
      onClick={() => {
        // Khách chưa đăng nhập được đưa về đúng trang này sau khi đăng nhập.
        if (!user) void navigate('/login', { state: { from: location } });
        else toggle.mutate(!isFavorite);
      }}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 border border-app-border bg-app-surface text-app-text transition-colors duration-150 hover:border-brand focus-visible:outline-brand disabled:cursor-default',
        hasLabel ? 'min-h-11 rounded-lg px-4 text-sm font-semibold' : 'h-10 w-10 rounded-full',
      )}
    >
      <Heart className={cn('h-5 w-5', isFavorite && 'fill-brand text-brand')} strokeWidth={1.75} aria-hidden="true" />
      {hasLabel && (isFavorite ? 'Đã thích' : 'Thích')}
    </button>
  );
}
