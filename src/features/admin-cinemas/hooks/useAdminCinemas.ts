import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ADMIN_STATISTICS_QUERY_KEY } from '../../admin-dashboard/hooks/useAdminDashboard';
import { useImpactConfirm } from '../../../shared/hooks/useImpactConfirm';
import {
  createAdminCinema,
  deleteAdminCinema,
  fetchAdminCinemas,
  parseCinemaQuery,
  serializeCinemaQuery,
  updateAdminCinema,
  uploadCinemaImage,
} from '../services/adminCinemasService';
import type {
  AdminCinema,
  CinemaFilterPatch,
  CinemaFormValues,
} from '../types/adminCinemas.types';

// Tiền tố cache cho danh sách rạp trong khu vực Admin.
export const ADMIN_CINEMAS_QUERY_KEY = ['admin-cinemas'] as const;

/**
 * Hook điều phối danh sách rạp chiếu Admin (đồng bộ bộ lọc URL, thêm/sửa/xóa rạp
 * và làm mới cache công khai khi có thay đổi).
 */
export function useAdminCinemas() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  // Đọc bộ lọc rạp và số trang hiện tại từ URL.
  const query = useMemo(() => parseCinemaQuery(searchParams), [searchParams]);

  // Trạng thái mở/đóng hộp thoại thêm/sửa và xác nhận xóa rạp.
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCinema, setEditingCinema] = useState<AdminCinema | null>(null);
  const [deletingCinema, setDeletingCinema] = useState<AdminCinema | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Truy vấn danh sách rạp có phân trang theo tham số server hỗ trợ.
  const listQuery = useQuery({
    queryKey: [...ADMIN_CINEMAS_QUERY_KEY, query],
    queryFn: ({ signal }) => fetchAdminCinemas(query, signal),
  });

  const pagination = listQuery.data?.pagination;
  const isCorrectingPage = Boolean(
    pagination && pagination.totalPages > 0 && query.page > pagination.totalPages,
  );

  // Tự đưa trang vượt phạm vi về trang cuối hợp lệ khi mở deep link.
  useEffect(() => {
    if (!pagination || pagination.totalPages <= 0) return;
    if (query.page <= pagination.totalPages) return;
    setSearchParams(
      serializeCinemaQuery({ ...query, page: pagination.totalPages }, searchParams),
      { replace: true },
    );
  }, [pagination, query, searchParams, setSearchParams]);

  // Đồng bộ làm mới cache rạp Admin, danh mục rạp lịch chiếu công khai, Trang chủ và Dashboard.
  const invalidateCinemaCaches = async (cinemaId?: number) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ADMIN_CINEMAS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['schedule-cinemas'] }),
      queryClient.invalidateQueries({ queryKey: ['public-cinemas-directory'] }),
      queryClient.invalidateQueries({ queryKey: ['cinema-cities'] }),
      queryClient.invalidateQueries({ queryKey: ['home-page'] }),
      queryClient.invalidateQueries({ queryKey: ADMIN_STATISTICS_QUERY_KEY }),
      cinemaId
        ? queryClient.invalidateQueries({ queryKey: ['admin-cinema-detail', cinemaId] })
        : Promise.resolve(),
    ]);
  };

  // Hỏi lại quản lý khi thao tác ảnh hưởng tới vé đã bán.
  const { question: impactQuestion, withConfirm } = useImpactConfirm();

  // Mutation thêm hoặc cập nhật rạp chiếu.
  const upsertMutation = useMutation({
    mutationFn: async (input: { cinemaId: number | null; values: CinemaFormValues; imageFile: File | null }) => {
      const { cinemaId, imageFile } = input;
      setImageError(null);
      const saved = cinemaId !== null
        ? await withConfirm((isConfirmed) => updateAdminCinema(cinemaId, input.values, isConfirmed))
        : await createAdminCinema(input.values);
      // Quản lý không đồng ý ở bước xác nhận thì không tải ảnh.
      if (!imageFile) return saved;
      try {
        return await uploadCinemaImage(saved.id, imageFile);
      } catch (error) {
        // Rạp đã lưu xong; báo riêng lỗi ảnh để không tạo trùng rạp khi bấm lưu lại.
        setImageError(`Đã lưu rạp nhưng chưa tải được ảnh: ${error instanceof Error ? error.message : 'vui lòng thử lại.'}`);
        return saved;
      }
    },
    onSuccess: async (savedCinema, input) => {
      await invalidateCinemaCaches(savedCinema.id);
      setIsFormOpen(false);
      setEditingCinema(null);
      setFeedbackMessage(
        input.cinemaId !== null
          ? `Đã cập nhật rạp "${savedCinema.name}".`
          : `Đã thêm rạp mới "${savedCinema.name}".`,
      );
    },
  });

  // Mutation xóa rạp chiếu.
  const deleteMutation = useMutation({
    mutationFn: (cinemaId: number) => deleteAdminCinema(cinemaId),
    onSuccess: async (_data, cinemaId) => {
      const removedName = deletingCinema?.name ?? '';
      await invalidateCinemaCaches(cinemaId);
      setDeletingCinema(null);
      setFeedbackMessage(
        removedName ? `Đã xóa rạp "${removedName}".` : 'Đã xóa rạp chiếu thành công.',
      );
    },
  });

  // Cập nhật điều kiện lọc và luôn quay về trang 1.
  const setFilters = (patch: CinemaFilterPatch) => {
    setSearchParams(serializeCinemaQuery({ ...query, ...patch, page: 1 }, searchParams));
  };

  // Xóa toàn bộ bộ lọc tìm kiếm rạp.
  const clearFilters = () => {
    setSearchParams(
      serializeCinemaQuery(
        { name: '', address: '', phone: '', email: '', page: 1, pageSize: query.pageSize },
        searchParams,
      ),
    );
  };

  // Chuyển sang trang khác trên URL.
  const setPage = (page: number) => {
    setSearchParams(serializeCinemaQuery({ ...query, page }, searchParams));
  };

  const openCreateModal = () => {
    upsertMutation.reset();
    setEditingCinema(null);
    setIsFormOpen(true);
  };

  const openEditModal = (cinema: AdminCinema) => {
    upsertMutation.reset();
    setEditingCinema(cinema);
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    if (upsertMutation.isPending) return;
    setIsFormOpen(false);
    setEditingCinema(null);
    upsertMutation.reset();
  };

  const openDeleteModal = (cinema: AdminCinema) => {
    deleteMutation.reset();
    setDeletingCinema(cinema);
  };

  const closeDeleteModal = () => {
    if (deleteMutation.isPending) return;
    setDeletingCinema(null);
    deleteMutation.reset();
  };

  return {
    impactQuestion,
    query,
    listQuery,
    isCorrectingPage,
    isFormOpen,
    editingCinema,
    deletingCinema,
    feedbackMessage,
    imageError,
    dismissFeedback: () => setFeedbackMessage(null),
    upsertMutation,
    deleteMutation,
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
