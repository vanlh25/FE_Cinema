import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchShowtimeCinemaOptions, fetchShowtimeMovieOptions } from '../../admin-showtimes/services/adminShowtimesService';
import {
  createAdminPromotion,
  deleteAdminPromotion,
  fetchAdminPromotions,
  parsePromotionQuery,
  serializePromotionQuery,
  updateAdminPromotion,
  updateAdminPromotionFromForm,
} from '../services/adminPromotionsService';
import type {
  AdminPromotionRecord,
  PromotionFormValues,
} from '../types/adminPromotions.types';

// Tiền tố cache cho danh sách khuyến mãi Admin.
export const ADMIN_PROMOTIONS_QUERY_KEY = ['admin-promotions'] as const;

/**
 * Hook điều phối trang Quản lý khuyến mãi & voucher (/admin/promotions — P6.09).
 */
export function useAdminPromotions() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = useMemo(() => parsePromotionQuery(searchParams), [searchParams]);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<AdminPromotionRecord | null>(null);
  const [deletingPromotion, setDeletingPromotion] = useState<AdminPromotionRecord | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Truy vấn danh sách khuyến mãi có phân trang.
  const listQuery = useQuery({
    queryKey: [...ADMIN_PROMOTIONS_QUERY_KEY, query],
    queryFn: ({ signal }) => fetchAdminPromotions(query, signal),
  });

  // Tái sử dụng danh mục phim để chọn điều kiện áp dụng theo phim.
  const moviesQuery = useQuery({
    queryKey: ['admin-showtime-movie-options'],
    queryFn: ({ signal }) => fetchShowtimeMovieOptions(signal),
    staleTime: 60_000,
  });

  // Danh mục rạp để chọn nơi áp dụng, dùng chung cache với trang suất chiếu.
  const cinemasQuery = useQuery({
    queryKey: ['admin-showtime-cinema-options'],
    queryFn: ({ signal }) => fetchShowtimeCinemaOptions(signal),
    staleTime: 60_000,
  });

  const pagination = listQuery.data?.pagination;
  const isCorrectingPage = Boolean(
    pagination && pagination.totalPages > 0 && query.page > pagination.totalPages,
  );

  useEffect(() => {
    if (!pagination || pagination.totalPages <= 0) return;
    if (query.page <= pagination.totalPages) return;
    setSearchParams(
      serializePromotionQuery({ ...query, page: pagination.totalPages }, searchParams),
      { replace: true },
    );
  }, [pagination, query, searchParams, setSearchParams]);

  // Làm mới cache khuyến mãi và Trang chủ khi có thay đổi.
  const invalidatePromotionCaches = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ADMIN_PROMOTIONS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['home-page'] }),
    ]);
  };

  // Mutation tạo mới hoặc cập nhật khuyến mãi.
  const upsertMutation = useMutation({
    mutationFn: async (input: {
      promotionId: number | null;
      values: PromotionFormValues;
    }) => {
      if (input.promotionId !== null) {
        return updateAdminPromotionFromForm(input.promotionId, input.values);
      }
      return createAdminPromotion(input.values);
    },
    onSuccess: async (saved, input) => {
      await invalidatePromotionCaches();
      setIsFormOpen(false);
      setEditingPromotion(null);
      setFeedbackMessage(
        input.promotionId !== null
          ? `Đã cập nhật mã khuyến mãi ${saved.code}.`
          : `Đã tạo mã khuyến mãi mới ${saved.code}.`,
      );
    },
  });

  // Mutation bật/tắt trạng thái áp dụng nhanh trên bảng.
  const toggleActiveMutation = useMutation({
    mutationFn: (promotion: AdminPromotionRecord) =>
      updateAdminPromotion(promotion.id, { isActive: !promotion.isActive }),
    onSuccess: async (updated) => {
      await invalidatePromotionCaches();
      setFeedbackMessage(
        updated.isActive
          ? `Đã kích hoạt lại mã ${updated.code}.`
          : `Đã ngừng áp dụng mã ${updated.code}.`,
      );
    },
  });

  // Mutation xóa (hoặc vô hiệu hóa mềm nếu mã đã dùng trong đơn đặt vé).
  const deleteMutation = useMutation({
    mutationFn: (promotionId: number) => deleteAdminPromotion(promotionId),
    onSuccess: async (serverMessage) => {
      await invalidatePromotionCaches();
      setDeletingPromotion(null);
      setFeedbackMessage(serverMessage);
    },
  });

  const setPage = (nextPage: number) => {
    setSearchParams(serializePromotionQuery({ ...query, page: nextPage }, searchParams));
  };

  const openCreateModal = () => {
    upsertMutation.reset();
    setEditingPromotion(null);
    setIsFormOpen(true);
  };

  const openEditModal = (promotion: AdminPromotionRecord) => {
    upsertMutation.reset();
    setEditingPromotion(promotion);
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    if (upsertMutation.isPending) return;
    upsertMutation.reset();
    setIsFormOpen(false);
    setEditingPromotion(null);
  };

  const openDeleteModal = (promotion: AdminPromotionRecord) => {
    deleteMutation.reset();
    setDeletingPromotion(promotion);
  };

  const closeDeleteModal = () => {
    if (deleteMutation.isPending) return;
    deleteMutation.reset();
    setDeletingPromotion(null);
  };

  return {
    listQuery,
    movies: moviesQuery.data ?? [],
    cinemas: cinemasQuery.data ?? [],
    isCorrectingPage,
    isFormOpen,
    editingPromotion,
    deletingPromotion,
    feedbackMessage,
    setFeedbackMessage,
    upsertMutation,
    toggleActiveMutation,
    deleteMutation,
    setPage,
    openCreateModal,
    openEditModal,
    closeFormModal,
    openDeleteModal,
    closeDeleteModal,
  };
}
