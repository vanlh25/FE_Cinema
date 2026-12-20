import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  bulkSaveAdminTicketPrices,
  createAdminTicketPrice,
  deleteAdminTicketPrice,
  fetchAdminTicketPrices,
  updateAdminTicketPrice,
} from '../services/adminTicketPricesService';
import type {
  AdminTicketPrice,
  TicketPriceFormValues,
  TicketPricePayload,
} from '../types/ticketPrices.types';

// Tiền tố cache cho bảng giá vé Admin.
export const ADMIN_TICKET_PRICES_QUERY_KEY = ['admin-ticket-prices'] as const;

/**
 * Hook điều phối trang Quản lý bảng giá vé (/admin/ticket-prices):
 * hỗ trợ cả lưu hàng loạt qua POST /tickets/prices/bulk lẫn thêm/sửa/xóa từng cấu hình.
 */
export function useAdminTicketPrices() {
  const queryClient = useQueryClient();
  // Trạng thái hộp thoại thêm/sửa và xác nhận xóa.
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPrice, setEditingPrice] = useState<AdminTicketPrice | null>(null);
  const [deletingPrice, setDeletingPrice] = useState<AdminTicketPrice | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Truy vấn toàn bộ cấu hình giá vé.
  const listQuery = useQuery({
    queryKey: ADMIN_TICKET_PRICES_QUERY_KEY,
    queryFn: ({ signal }) => fetchAdminTicketPrices(signal),
  });

  // Làm mới cache bảng giá vé sau mỗi thay đổi.
  const invalidatePriceCaches = async () => {
    await queryClient.invalidateQueries({ queryKey: ADMIN_TICKET_PRICES_QUERY_KEY });
  };

  // Mutation thêm hoặc sửa 1 cấu hình giá vé đơn lẻ.
  const upsertMutation = useMutation({
    mutationFn: async (input: { priceId: number | null; values: TicketPriceFormValues }) => {
      const payload: TicketPricePayload = {
        roomType: input.values.roomType,
        dayType: input.values.dayType,
        price: Number(input.values.price),
      };
      if (input.priceId !== null) {
        return updateAdminTicketPrice(input.priceId, payload);
      }
      return createAdminTicketPrice(payload);
    },
    onSuccess: async (_saved, input) => {
      await invalidatePriceCaches();
      setIsFormOpen(false);
      setEditingPrice(null);
      setFeedbackMessage(
        input.priceId !== null
          ? 'Đã cập nhật mức giá vé thành công.'
          : 'Đã thêm mức giá vé mới thành công.',
      );
    },
  });

  // Mutation lưu hàng loạt bảng giá vé (upsert transaction).
  const bulkSaveMutation = useMutation({
    mutationFn: (prices: TicketPricePayload[]) => bulkSaveAdminTicketPrices(prices),
    onSuccess: async (saved) => {
      await invalidatePriceCaches();
      setFeedbackMessage(`Đã lưu hàng loạt ${saved.length} cấu hình giá vé.`);
    },
  });

  // Mutation xóa cấu hình giá vé.
  const deleteMutation = useMutation({
    mutationFn: (priceId: number) => deleteAdminTicketPrice(priceId),
    onSuccess: async () => {
      await invalidatePriceCaches();
      setDeletingPrice(null);
      setFeedbackMessage('Đã xóa cấu hình giá vé thành công.');
    },
  });

  const openCreateModal = () => {
    upsertMutation.reset();
    setEditingPrice(null);
    setIsFormOpen(true);
  };

  const openEditModal = (item: AdminTicketPrice) => {
    upsertMutation.reset();
    setEditingPrice(item);
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    if (upsertMutation.isPending) return;
    upsertMutation.reset();
    setIsFormOpen(false);
    setEditingPrice(null);
  };

  const openDeleteModal = (item: AdminTicketPrice) => {
    deleteMutation.reset();
    setDeletingPrice(item);
  };

  const closeDeleteModal = () => {
    if (deleteMutation.isPending) return;
    deleteMutation.reset();
    setDeletingPrice(null);
  };

  return {
    listQuery,
    isFormOpen,
    editingPrice,
    deletingPrice,
    feedbackMessage,
    setFeedbackMessage,
    upsertMutation,
    bulkSaveMutation,
    deleteMutation,
    openCreateModal,
    openEditModal,
    closeFormModal,
    openDeleteModal,
    closeDeleteModal,
  };
}
