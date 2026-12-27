import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ADMIN_STATISTICS_QUERY_KEY } from '../../admin-dashboard/hooks/useAdminDashboard';
import { useImpactConfirm } from '../../../shared/hooks/useImpactConfirm';
import {
  buildVietnamIsoDateTime,
  bulkCreateAdminShowtimes,
  createAdminShowtime,
  deleteAdminShowtime,
  fetchAdminShowtimes,
  fetchShowtimeCinemaOptions,
  fetchShowtimeMovieOptions,
  parseShowtimeQuery,
  serializeShowtimeQuery,
  updateAdminShowtime,
} from '../services/adminShowtimesService';
import type {
  AdminShowtimeRecord,
  BulkCreateShowtimePayload,
  BulkCreateShowtimeResult,
  ShowtimeFilterPatch,
  ShowtimeFormValues,
} from '../types/adminShowtimes.types';

// Tiền tố cache cho danh sách suất chiếu trong khu vực Quản trị.
export const ADMIN_SHOWTIMES_QUERY_KEY = ['admin-showtimes'] as const;

/**
 * Hook điều phối trang Quản lý suất chiếu (P6.05 đơn lẻ & P6.06 hàng loạt):
 * đồng bộ bộ lọc URL, quản lý modal thêm/sửa/xóa/tạo hàng loạt và làm mới cache công khai.
 */
export function useAdminShowtimes() {
  // Lấy QueryClient để đồng bộ cache sau mỗi thao tác ghi.
  const queryClient = useQueryClient();
  // Đọc và ghi tham số bộ lọc suất chiếu trên URL.
  const [searchParams, setSearchParams] = useSearchParams();
  // Chuẩn hóa bộ lọc hiện tại từ URL.
  const query = useMemo(() => parseShowtimeQuery(searchParams), [searchParams]);

  // Trạng thái đóng/mở hộp thoại tạo/sửa suất đơn lẻ (P6.05).
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingShowtime, setEditingShowtime] = useState<AdminShowtimeRecord | null>(null);
  // Trạng thái hộp thoại xác nhận xóa suất chiếu (P6.05).
  const [deletingShowtime, setDeletingShowtime] = useState<AdminShowtimeRecord | null>(null);
  // Trạng thái hộp thoại tạo lịch hàng loạt (P6.06).
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  // Lưu kết quả đợt tạo hàng loạt gần nhất để hiển thị ngay trong modal.
  const [bulkResult, setBulkResult] = useState<BulkCreateShowtimeResult | null>(null);
  // Thông báo phản hồi thành công hiển thị trên đầu trang.
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Truy vấn danh sách suất chiếu theo bộ lọc URL.
  const listQuery = useQuery({
    queryKey: [...ADMIN_SHOWTIMES_QUERY_KEY, query],
    queryFn: ({ signal }) => fetchAdminShowtimes(query, signal),
  });

  // Truy vấn danh mục phim dùng cho bộ lọc và biểu mẫu suất chiếu.
  const moviesQuery = useQuery({
    queryKey: ['admin-showtime-movie-options'],
    queryFn: ({ signal }) => fetchShowtimeMovieOptions(signal),
    staleTime: 60_000,
  });

  // Truy vấn danh mục rạp dùng cho bộ lọc và biểu mẫu suất chiếu.
  const cinemasQuery = useQuery({
    queryKey: ['admin-showtime-cinema-options'],
    queryFn: ({ signal }) => fetchShowtimeCinemaOptions(signal),
    staleTime: 60_000,
  });

  // Kiểm tra trường hợp số trang trên URL vượt quá tổng số trang thực tế.
  const pagination = listQuery.data?.pagination;
  const isCorrectingPage = Boolean(
    pagination && pagination.totalPages > 0 && query.page > pagination.totalPages,
  );

  // Tự đưa về trang cuối hợp lệ khi dữ liệu thay đổi làm giảm tổng số trang.
  useEffect(() => {
    if (!pagination || pagination.totalPages <= 0) return;
    if (query.page <= pagination.totalPages) return;
    setSearchParams(
      serializeShowtimeQuery({ ...query, page: pagination.totalPages }, searchParams),
      { replace: true },
    );
  }, [pagination, query, searchParams, setSearchParams]);

  // Đồng bộ làm mới toàn bộ cache liên quan đến lịch chiếu ở cả Admin và trang công khai.
  const invalidateShowtimeCaches = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ADMIN_SHOWTIMES_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['admin-room-schedule'] }),
      queryClient.invalidateQueries({ queryKey: ['movie-showtimes'] }),
      queryClient.invalidateQueries({ queryKey: ['cinema-showtimes'] }),
      queryClient.invalidateQueries({ queryKey: ['home-page'] }),
      queryClient.invalidateQueries({ queryKey: ADMIN_STATISTICS_QUERY_KEY }),
    ]);
  };

  // Hỏi lại quản lý khi thao tác ảnh hưởng tới vé đã bán.
  const { question: impactQuestion, withConfirm } = useImpactConfirm();

  // Mutation thêm mới hoặc chỉnh sửa một suất chiếu đơn lẻ (P6.05).
  const upsertMutation = useMutation({
    mutationFn: async (input: {
      showtimeId: number | null;
      values: ShowtimeFormValues;
    }) => {
      const { showtimeId } = input;
      if (showtimeId !== null) {
        return withConfirm((isConfirmed) => updateAdminShowtime(showtimeId, {
          publicStartTime: buildVietnamIsoDateTime(
            input.values.showDate,
            input.values.showTime,
          ),
          preShowMinutes: Number(input.values.preShowMinutes),
          postMovieBufferMinutes: Number(input.values.postMovieBufferMinutes),
          format: input.values.format,
          languageVersion: input.values.languageVersion || undefined,
          status: input.values.status,
          isEarlyScreening: input.values.isEarlyScreening,
          isConfirmed,
        }));
      }
      return withConfirm((isConfirmed) => createAdminShowtime(input.values, isConfirmed));
    },
    onSuccess: async (_saved, input) => {
      await invalidateShowtimeCaches();
      setIsFormOpen(false);
      setEditingShowtime(null);
      setFeedbackMessage(
        input.showtimeId !== null
          ? `Đã cập nhật suất chiếu #${input.showtimeId}.`
          : 'Đã tạo suất chiếu mới thành công.',
      );
    },
  });

  // Mutation xóa vĩnh viễn suất chiếu chưa có đơn/vé (P6.05).
  const deleteMutation = useMutation({
    mutationFn: (showtimeId: number) => deleteAdminShowtime(showtimeId),
    onSuccess: async (_data, showtimeId) => {
      await invalidateShowtimeCaches();
      setDeletingShowtime(null);
      setFeedbackMessage(`Đã xóa suất chiếu #${showtimeId}.`);
    },
  });

  // Mutation chuyển nhanh trạng thái suất chiếu sang Đã hủy khi gặp 409 SHOWTIME_IN_USE.
  const cancelShowtimeMutation = useMutation({
    mutationFn: (showtimeId: number) =>
      withConfirm((isConfirmed) =>
        updateAdminShowtime(showtimeId, { status: 'CANCELLED', isConfirmed }),
      ),
    onSuccess: async (_updated, showtimeId) => {
      await invalidateShowtimeCaches();
      setDeletingShowtime(null);
      setFeedbackMessage(`Đã chuyển suất chiếu #${showtimeId} sang trạng thái Đã hủy.`);
    },
  });

  // Mutation tạo hàng loạt suất chiếu (P6.06).
  const bulkMutation = useMutation({
    mutationFn: (payload: BulkCreateShowtimePayload) =>
      withConfirm((isConfirmed) => bulkCreateAdminShowtimes({ ...payload, isConfirmed })),
    onSuccess: async (result) => {
      // Chỉ lưu kết quả chi tiết khi BE hoàn tất giao dịch trả về hợp đồng thành công.
      setBulkResult(result);
      if (result.successCount > 0) {
        await invalidateShowtimeCaches();
        setFeedbackMessage(
          result.failedCount > 0
            ? `Đã tạo ${result.successCount} suất chiếu; có ${result.failedCount} khung giờ bị bỏ qua do kẹt phòng hoặc quá hạn.`
            : `Đã tạo hàng loạt ${result.successCount} suất chiếu thành công.`,
        );
      }
    },
  });

  // Cập nhật bộ lọc và đưa trang về 1.
  const setFilters = (patch: ShowtimeFilterPatch) => {
    setSearchParams(serializeShowtimeQuery({ ...query, ...patch, page: 1 }, searchParams));
  };

  // Xóa toàn bộ điều kiện lọc đang áp dụng.
  const clearFilters = () => {
    setSearchParams(
      serializeShowtimeQuery(
        {
          cinemaId: null,
          movieId: null,
          status: '',
          date: '',
          page: 1,
          pageSize: query.pageSize,
        },
        searchParams,
      ),
    );
  };

  // Chuyển sang trang mới trên URL.
  const setPage = (nextPage: number) => {
    setSearchParams(serializeShowtimeQuery({ ...query, page: nextPage }, searchParams));
  };

  // Mở hộp thoại thêm suất chiếu đơn lẻ.
  const openCreateModal = () => {
    upsertMutation.reset();
    setEditingShowtime(null);
    setIsFormOpen(true);
  };

  // Mở hộp thoại chỉnh sửa suất chiếu đơn lẻ.
  const openEditModal = (showtime: AdminShowtimeRecord) => {
    upsertMutation.reset();
    setEditingShowtime(showtime);
    setIsFormOpen(true);
  };

  // Đóng hộp thoại thêm/sửa suất đơn lẻ.
  const closeFormModal = () => {
    if (upsertMutation.isPending) return;
    upsertMutation.reset();
    setIsFormOpen(false);
    setEditingShowtime(null);
  };

  // Mở hộp thoại xác nhận xóa suất chiếu.
  const openDeleteModal = (showtime: AdminShowtimeRecord) => {
    deleteMutation.reset();
    cancelShowtimeMutation.reset();
    setDeletingShowtime(showtime);
  };

  // Đóng hộp thoại xác nhận xóa suất chiếu.
  const closeDeleteModal = () => {
    if (deleteMutation.isPending || cancelShowtimeMutation.isPending) return;
    deleteMutation.reset();
    cancelShowtimeMutation.reset();
    setDeletingShowtime(null);
  };

  // Mở hộp thoại tạo hàng loạt suất chiếu (P6.06).
  const openBulkModal = () => {
    bulkMutation.reset();
    setBulkResult(null);
    setIsBulkOpen(true);
  };

  // Đóng hộp thoại tạo hàng loạt khi không đang gửi yêu cầu.
  const closeBulkModal = () => {
    if (bulkMutation.isPending) return;
    bulkMutation.reset();
    setBulkResult(null);
    setIsBulkOpen(false);
  };

  return {
    impactQuestion,
    query,
    listQuery,
    movies: moviesQuery.data ?? [],
    cinemas: cinemasQuery.data ?? [],
    isCatalogLoading: moviesQuery.isPending || cinemasQuery.isPending,
    isCorrectingPage,
    isFormOpen,
    editingShowtime,
    deletingShowtime,
    isBulkOpen,
    bulkResult,
    feedbackMessage,
    setFeedbackMessage,
    upsertMutation,
    deleteMutation,
    cancelShowtimeMutation,
    bulkMutation,
    setFilters,
    clearFilters,
    setPage,
    openCreateModal,
    openEditModal,
    closeFormModal,
    openDeleteModal,
    closeDeleteModal,
    openBulkModal,
    closeBulkModal,
    clearBulkResult: () => setBulkResult(null),
  };
}
