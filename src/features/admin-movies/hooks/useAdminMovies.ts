import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ADMIN_STATISTICS_QUERY_KEY } from '../../admin-dashboard/hooks/useAdminDashboard';
import { useImpactConfirm } from '../../../shared/hooks/useImpactConfirm';
import {
  parseMovieQuery,
  serializeMovieQuery,
} from '../../movies/services/movieListParams';
import { fetchMovies } from '../../movies/services/moviesService';
import type { MovieFiltersUpdate, MovieListItem } from '../../movies/types/movies.types';
import {
  createAdminMovie,
  deleteAdminMovie,
  fetchAdminMovieDetail,
  hideAdminMovie,
  updateAdminMovie,
} from '../services/adminMoviesService';
import type { AdminMovieFormValues } from '../types/adminMovies.types';

// Tiền tố cache riêng cho danh sách phim trong màn Admin.
const ADMIN_MOVIES_QUERY_KEY = ['admin-movies'] as const;

/**
 * Hook quản lý danh sách phim Admin (đồng bộ bộ lọc URL, mở form thêm/sửa,
 * xác nhận xóa/ẩn và làm mới cache công khai sau khi thay đổi dữ liệu).
 */
export function useAdminMovies() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  // Chuẩn hóa bộ lọc và trang hiện tại từ URL.
  const query = useMemo(() => parseMovieQuery(searchParams), [searchParams]);

  // Trạng thái hộp thoại thêm/sửa và hộp thoại xác nhận xóa phim.
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMovieId, setEditingMovieId] = useState<number | null>(null);
  const [deletingMovie, setDeletingMovie] = useState<MovieListItem | null>(null);
  // Thông báo phản hồi ngắn gọn trên đầu trang sau các thao tác ghi thành công.
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Tải danh sách phim theo bộ lọc và phân trang từ server.
  const listQuery = useQuery({
    queryKey: [...ADMIN_MOVIES_QUERY_KEY, query],
    queryFn: ({ signal }) => fetchMovies(query, signal),
  });

  // Khi mở form sửa, tải đầy đủ chi tiết từ GET /movies/get-movie/:id (có screeningEndDate).
  const detailQuery = useQuery({
    queryKey: ['admin-movie-detail', editingMovieId],
    queryFn: ({ signal }) => {
      if (editingMovieId === null) {
        throw new Error('Thiếu mã phim cần chỉnh sửa.');
      }
      return fetchAdminMovieDetail(editingMovieId, signal);
    },
    enabled: isFormOpen && editingMovieId !== null,
  });

  const pagination = listQuery.data?.pagination;
  const isCorrectingPage = Boolean(
    pagination && pagination.totalPages > 0 && query.page > pagination.totalPages,
  );

  // Nếu deep link trang vượt tổng số trang thực tế, tự điều chỉnh về trang cuối hợp lệ.
  useEffect(() => {
    if (!pagination || pagination.totalPages <= 0) return;
    if (query.page <= pagination.totalPages) return;
    setSearchParams(
      serializeMovieQuery({ ...query, page: pagination.totalPages }, searchParams),
      { replace: true },
    );
  }, [pagination, query, searchParams, setSearchParams]);

  // Làm mới toàn bộ cache liên quan cả trang Admin lẫn các trang công khai (/ & /movies).
  const invalidateAllMovieCaches = async (movieId?: number) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ADMIN_MOVIES_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['movies'] }),
      queryClient.invalidateQueries({ queryKey: ['home-page'] }),
      queryClient.invalidateQueries({ queryKey: ADMIN_STATISTICS_QUERY_KEY }),
      movieId
        ? queryClient.invalidateQueries({ queryKey: ['movie-detail', movieId] })
        : Promise.resolve(),
      movieId
        ? queryClient.invalidateQueries({ queryKey: ['admin-movie-detail', movieId] })
        : Promise.resolve(),
    ]);
  };

  // Hỏi lại quản lý khi thao tác ảnh hưởng tới vé đã bán.
  const { question: impactQuestion, withConfirm } = useImpactConfirm();

  // Mutation thêm phim mới hoặc cập nhật phim hiện có.
  const upsertMutation = useMutation({
    mutationFn: async (input: {
      movieId: number | null;
      values: AdminMovieFormValues;
      posterFile: File | null;
    }) => {
      const { movieId } = input;
      if (movieId !== null) {
        return withConfirm((isConfirmed) =>
          updateAdminMovie(movieId, input.values, input.posterFile, isConfirmed),
        );
      }
      return createAdminMovie(input.values, input.posterFile);
    },
    onSuccess: async (savedMovie, input) => {
      await invalidateAllMovieCaches(savedMovie.id);
      setIsFormOpen(false);
      setEditingMovieId(null);
      setFeedbackMessage(
        input.movieId !== null
          ? `Đã cập nhật phim "${savedMovie.title}".`
          : `Đã thêm phim mới "${savedMovie.title}".`,
      );
    },
  });

  // Mutation xóa vĩnh viễn phim.
  const deleteMutation = useMutation({
    mutationFn: (movieId: number) => deleteAdminMovie(movieId),
    onSuccess: async (_data, movieId) => {
      const removedTitle = deletingMovie?.name ?? '';
      await invalidateAllMovieCaches(movieId);
      setDeletingMovie(null);
      setFeedbackMessage(
        removedTitle ? `Đã xóa phim "${removedTitle}".` : 'Đã xóa phim thành công.',
      );
    },
  });

  // Mutation chuyển phim sang Đã ngừng chiếu khi không thể xóa cứng do đã có suất chiếu.
  const hideMutation = useMutation({
    mutationFn: (movieId: number) =>
      withConfirm((isConfirmed) => hideAdminMovie(movieId, isConfirmed)),
    onSuccess: async (updatedMovie) => {
      await invalidateAllMovieCaches(updatedMovie.id);
      setDeletingMovie(null);
      setFeedbackMessage(
        `Đã chuyển phim "${updatedMovie.title}" sang trạng thái Đã ngừng chiếu.`,
      );
    },
  });

  // Cập nhật bộ lọc tìm kiếm/trạng thái/sắp xếp và quay về trang 1.
  const setFilters = (update: MovieFiltersUpdate) => {
    const next = { ...query, ...update, page: 1 };
    setSearchParams(serializeMovieQuery(next, searchParams));
  };

  // Xóa toàn bộ bộ lọc về mặc định.
  const clearFilters = () => {
    setSearchParams(
      serializeMovieQuery(
        {
          search: '',
          genres: [],
          status: '',
          sortBy: 'id',
          page: 1,
          pageSize: query.pageSize,
        },
        searchParams,
      ),
    );
  };

  // Chuyển sang trang khác trên URL.
  const setPage = (page: number) => {
    setSearchParams(serializeMovieQuery({ ...query, page }, searchParams));
  };

  // Mở hộp thoại thêm phim mới (reset lỗi mutation cũ).
  const openCreateModal = () => {
    upsertMutation.reset();
    setEditingMovieId(null);
    setIsFormOpen(true);
  };

  // Mở hộp thoại sửa phim theo ID.
  const openEditModal = (movieId: number) => {
    upsertMutation.reset();
    setEditingMovieId(movieId);
    setIsFormOpen(true);
  };

  // Đóng hộp thoại thêm/sửa phim.
  const closeFormModal = () => {
    if (upsertMutation.isPending) return;
    setIsFormOpen(false);
    setEditingMovieId(null);
    upsertMutation.reset();
  };

  // Mở hộp thoại xác nhận xóa/ẩn phim.
  const openDeleteModal = (movie: MovieListItem) => {
    deleteMutation.reset();
    hideMutation.reset();
    setDeletingMovie(movie);
  };

  // Đóng hộp thoại xác nhận xóa/ẩn phim.
  const closeDeleteModal = () => {
    if (deleteMutation.isPending || hideMutation.isPending) return;
    setDeletingMovie(null);
    deleteMutation.reset();
    hideMutation.reset();
  };

  return {
    impactQuestion,
    query,
    listQuery,
    isCorrectingPage,
    isFormOpen,
    editingMovieId,
    detailQuery,
    deletingMovie,
    feedbackMessage,
    dismissFeedback: () => setFeedbackMessage(null),
    upsertMutation,
    deleteMutation,
    hideMutation,
    setFilters,
    clearFilters,
    setPage,
    openCreateModal,
    openEditModal,
    closeFormModal,
    openDeleteModal,
    closeDeleteModal,
  };
}
