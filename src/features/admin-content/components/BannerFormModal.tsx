import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Film } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../../../shared/components/Button';
import { ImageFileField } from '../../../shared/components/ImageFileField';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { MOVIE_STATUS_LABELS } from '../../movies/types/movies.types';
import { contentKey, fetchBannerMovies, saveContent, type AdminBanner, type AdminBannerMovie } from '../services/adminContentApi';

// Khớp quy tắc của máy chủ: trang trong web hoặc địa chỉ https.
const SAFE_LINK = /^(\/(?![/\\])|https:\/\/)\S*$/;
const schema = z.object({
  movieId: z.string().trim().regex(/^[1-9]\d*$/, 'Vui lòng chọn phim hiển thị trên banner.'),
  title: z.string().trim().max(150, 'Nhãn nổi bật tối đa 150 ký tự.'),
  linkUrl: z.string().trim().max(500, 'Đường dẫn tối đa 500 ký tự.').refine((value) => !value || SAFE_LINK.test(value), 'Bắt đầu bằng / hoặc https://'),
  sortOrder: z.string().trim().regex(/^\d{1,3}$/, 'Nhập số từ 0 đến 999.'),
  startDate: z.string(),
  endDate: z.string(),
  isActive: z.boolean(),
}).refine((value) => !value.startDate || !value.endDate || value.endDate >= value.startDate, { path: ['endDate'], message: 'Ngày kết thúc không được trước ngày bắt đầu.' });

/** Thêm hoặc sửa một banner đầu trang chủ gắn với bộ phim được chọn. */
export function BannerFormModal({ banner, onClose }: { banner: AdminBanner | null; onClose: () => void }) {
  const client = useQueryClient();
  // Ảnh tùy chỉnh vừa chọn; nếu không chọn thì banner tự dùng poster gốc của phim.
  const [file, setFile] = useState<File | null>(null);
  const [clearSavedImage, setClearSavedImage] = useState(false);
  const [movieSearch, setMovieSearch] = useState('');

  const moviesQuery = useQuery({
    queryKey: ['admin-banner-movies'],
    queryFn: ({ signal }) => fetchBannerMovies(signal),
    staleTime: 60_000,
  });

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      movieId: banner?.movieId ? String(banner.movieId) : '',
      // Khi sửa banner mà tiêu đề đang trùng tên phim thì để trống ô nhãn nổi bật cho gọn.
      title: banner && banner.movie && banner.title === banner.movie.title ? '' : (banner?.title ?? ''),
      linkUrl: banner?.linkUrl ?? '',
      sortOrder: String(banner?.sortOrder ?? 0),
      startDate: banner?.startDate?.slice(0, 10) ?? '',
      endDate: banner?.endDate?.slice(0, 10) ?? '',
      isActive: banner?.isActive ?? true,
    },
  });

  const selectedMovieId = Number(watch('movieId')) || null;

  // Giữ cả phim đang gắn trên banner cũ nếu phim đó đã chuyển sang ngừng chiếu.
  const allMovies = useMemo<AdminBannerMovie[]>(() => {
    const list = [...(moviesQuery.data ?? [])];
    if (banner?.movie && !list.some((item) => item.id === banner.movie?.id)) {
      list.unshift(banner.movie);
    }
    return list;
  }, [moviesQuery.data, banner?.movie]);

  const filteredMovies = useMemo(() => {
    const keyword = movieSearch.trim().toLowerCase();
    if (!keyword) return allMovies;
    return allMovies.filter(
      (movie) => movie.id === selectedMovieId || movie.title.toLowerCase().includes(keyword),
    );
  }, [allMovies, movieSearch, selectedMovieId]);

  const selectedMovie = useMemo(
    () => allMovies.find((item) => item.id === selectedMovieId) ?? null,
    [allMovies, selectedMovieId],
  );

  const savedImageUrl = clearSavedImage ? null : (banner?.imageUrl ?? null);

  const save = useMutation({
    mutationFn: saveContent,
    onSuccess: async () => {
      // Trang chủ cũng phải lấy lại banner mới ngay lập tức.
      await Promise.all([
        client.invalidateQueries({ queryKey: contentKey('banners') }),
        client.invalidateQueries({ queryKey: ['home-banners'] }),
      ]);
      onClose();
    },
  });

  const close = () => { if (!save.isPending) onClose(); };

  const submit = handleSubmit((values) => {
    save.mutate({
      kind: 'banners',
      id: banner?.id ?? null,
      imageField: 'imageUrl',
      file,
      values: {
        movieId: Number(values.movieId),
        title: values.title || null,
        linkUrl: values.linkUrl || null,
        sortOrder: Number(values.sortOrder),
        startDate: values.startDate || null,
        endDate: values.endDate || null,
        isActive: values.isActive,
        imageUrl: savedImageUrl,
      },
    });
  });

  return (
    <Modal isOpen onClose={close} size="md" shouldCloseOnBackdrop={false}>
      <Modal.Header
        title={banner ? 'Sửa banner trang chủ' : 'Thêm banner trang chủ'}
        description="Chọn phim để hiển thị trên Hero Banner đầu trang chủ."
      />
      <form noValidate onSubmit={(event) => void submit(event)} className="flex min-h-0 flex-1 flex-col">
        <Modal.Body className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="banner-movie-select" className="block text-sm font-medium text-app-text">
              Bộ phim hiển thị <span className="text-brand">*</span>
            </label>
            {allMovies.length > 8 && (
              <input
                type="search"
                value={movieSearch}
                onChange={(event) => setMovieSearch(event.currentTarget.value)}
                placeholder="Tìm nhanh theo tên phim…"
                aria-label="Tìm nhanh theo tên phim"
                disabled={save.isPending}
                className="h-9 w-full rounded-lg border border-app-border bg-app-bg px-3 text-sm text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              />
            )}
            <select
              id="banner-movie-select"
              disabled={save.isPending || moviesQuery.isPending}
              className="h-11 w-full rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              {...register('movieId')}
            >
              <option value="">{moviesQuery.isPending ? 'Đang tải danh sách phim…' : '— Chọn phim —'}</option>
              {filteredMovies.map((movie) => (
                <option key={movie.id} value={movie.id}>
                  {movie.title} ({MOVIE_STATUS_LABELS[movie.status]})
                </option>
              ))}
            </select>
            {errors.movieId?.message && (
              <p role="alert" className="text-xs font-medium text-surface-danger-text">{errors.movieId.message}</p>
            )}
            {moviesQuery.isError && (
              <p role="alert" className="text-xs text-surface-danger-text">Không tải được danh sách phim. Hãy đóng và mở lại hộp thoại.</p>
            )}
          </div>

          {/* Xem nhanh phim đang chọn để quản lý đối chiếu đúng poster và thông tin */}
          {selectedMovie && (
            <div className="flex items-center gap-3 rounded-lg border border-app-border bg-app-subtle/60 p-3">
              {selectedMovie.posterUrl ? (
                <img src={selectedMovie.posterUrl} alt="" className="aspect-[2/3] w-12 shrink-0 rounded-md object-cover" />
              ) : (
                <div className="flex aspect-[2/3] w-12 shrink-0 items-center justify-center rounded-md bg-app-surface text-app-muted">
                  <Film className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </div>
              )}
              <div className="min-w-0 flex-1 text-xs">
                <p className="truncate text-sm font-semibold text-app-text">{selectedMovie.title}</p>
                <p className="mt-0.5 text-app-secondary">
                  {MOVIE_STATUS_LABELS[selectedMovie.status]} · {selectedMovie.genre} · {selectedMovie.durationMinutes} phút
                </p>
              </div>
            </div>
          )}

          <Input
            label="Nhãn nổi bật (tùy chọn)"
            placeholder="Ví dụ: Bom tấn tuần này, Suất chiếu đặc biệt…"
            maxLength={150}
            disabled={save.isPending}
            error={errors.title?.message}
            helperText="Để trống sẽ tự hiển thị trạng thái và tên của bộ phim đã chọn."
            {...register('title')}
          />

          <div className="space-y-2">
            <ImageFileField
              label="Ảnh tùy chỉnh (tùy chọn — để trống sẽ dùng poster gốc của phim)"
              file={file}
              onChange={(next) => { setFile(next); if (next) setClearSavedImage(false); }}
              renderPreview={(url) => {
                const preview = url ?? savedImageUrl ?? selectedMovie?.posterUrl ?? null;
                return preview ? (
                  <img src={preview} alt="Xem trước ảnh banner" className="mx-auto aspect-[2/3] max-h-48 rounded-md object-cover" />
                ) : (
                  <div className="flex h-32 items-center justify-center bg-app-subtle text-sm text-app-muted">
                    Tự động dùng poster của phim đã chọn
                  </div>
                );
              }}
            />
            {savedImageUrl && !file && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setClearSavedImage(true)}>
                Gỡ ảnh tùy chỉnh, dùng lại poster gốc của phim
              </Button>
            )}
          </div>

          <Input
            label="Đường dẫn khi bấm (tùy chọn)"
            placeholder={selectedMovie ? `/movies/${selectedMovie.id}` : '/movies/1'}
            maxLength={500}
            disabled={save.isPending}
            error={errors.linkUrl?.message}
            helperText="Để trống sẽ tự dẫn thẳng tới trang chi tiết & đặt vé của phim."
            {...register('linkUrl')}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Từ ngày" type="date" disabled={save.isPending} error={errors.startDate?.message} {...register('startDate')} />
            <Input label="Đến ngày" type="date" disabled={save.isPending} error={errors.endDate?.message} {...register('endDate')} />
            <Input label="Thứ tự" inputMode="numeric" maxLength={3} disabled={save.isPending} error={errors.sortOrder?.message} helperText="Số nhỏ đứng trước" {...register('sortOrder')} />
          </div>

          <label className="flex min-h-11 items-center gap-2 font-medium text-app-text">
            <input type="checkbox" disabled={save.isPending} className="h-4 w-4 accent-brand" {...register('isActive')} /> Hiển thị ở trang chủ
          </label>
          {save.isError && <p role="alert" className="text-surface-danger-text">{save.error.message}</p>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline" disabled={save.isPending} onClick={close}>Hủy</Button>
          <Button type="submit" isLoading={save.isPending}>Lưu</Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
