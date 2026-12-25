import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  createAdminConcession,
  deleteAdminConcession,
  fetchAdminConcessions,
  parseConcessionQuery,
  serializeConcessionQuery,
  updateAdminConcession,
  updateAdminConcessionFromForm,
} from '../services/adminConcessionsService';
import type {
  AdminConcessionProduct,
  ConcessionFilterPatch,
  ConcessionFormValues,
} from '../types/adminConcessions.types';

// Tiền tố cache cho danh sách bắp nước Admin.
export const ADMIN_CONCESSIONS_QUERY_KEY = ['admin-concessions'] as const;

/**
 * Hook điều phối trang Quản lý bắp nước, combo và tồn kho (/admin/concessions — P6.08).
 */
export function useAdminConcessions() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = useMemo(() => parseConcessionQuery(searchParams), [searchParams]);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminConcessionProduct | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<AdminConcessionProduct | null>(null);
  // Sản phẩm đang mở hộp nhập kho.
  const [stockProduct, setStockProduct] = useState<AdminConcessionProduct | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Truy vấn danh sách sản phẩm bắp nước có lọc và phân trang.
  const listQuery = useQuery({
    queryKey: [...ADMIN_CONCESSIONS_QUERY_KEY, query],
    queryFn: ({ signal }) => fetchAdminConcessions(query, signal),
  });

  const pagination = listQuery.data?.pagination;
  const isCorrectingPage = Boolean(
    pagination && pagination.totalPages > 0 && query.page > pagination.totalPages,
  );

  // Đưa về trang cuối hợp lệ khi số trang vượt quá tổng số trang.
  useEffect(() => {
    if (!pagination || pagination.totalPages <= 0) return;
    if (query.page <= pagination.totalPages) return;
    setSearchParams(
      serializeConcessionQuery({ ...query, page: pagination.totalPages }, searchParams),
      { replace: true },
    );
  }, [pagination, query, searchParams, setSearchParams]);

  // Đồng bộ làm mới cache bắp nước ở cả Admin, luồng đặt vé khách hàng và POS nhân viên.
  const invalidateConcessionCaches = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ADMIN_CONCESSIONS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['concessions'] }),
      queryClient.invalidateQueries({ queryKey: ['booking-concessions'] }),
      queryClient.invalidateQueries({ queryKey: ['pos-concessions'] }),
    ]);
  };

  // Mutation thêm mới hoặc chỉnh sửa sản phẩm.
  const upsertMutation = useMutation({
    mutationFn: async (input: {
      productId: number | null;
      values: ConcessionFormValues;
    }) => {
      if (input.productId !== null) {
        return updateAdminConcessionFromForm(input.productId, input.values);
      }
      return createAdminConcession(input.values);
    },
    onSuccess: async (saved, input) => {
      await invalidateConcessionCaches();
      setIsFormOpen(false);
      setEditingProduct(null);
      setFeedbackMessage(
        input.productId !== null
          ? `Đã cập nhật sản phẩm "${saved.name}".`
          : `Đã thêm sản phẩm mới "${saved.name}".`,
      );
    },
  });

  // Mutation bật/tắt trạng thái đang bán nhanh trên bảng.
  const toggleActiveMutation = useMutation({
    mutationFn: (product: AdminConcessionProduct) =>
      updateAdminConcession(product.id, { isActive: !product.isActive }),
    onSuccess: async (updated) => {
      await invalidateConcessionCaches();
      setFeedbackMessage(
        updated.isActive
          ? `Đã mở bán lại "${updated.name}".`
          : `Đã chuyển "${updated.name}" sang ngừng kinh doanh.`,
      );
    },
  });

  // Mutation xóa (hoặc ngừng bán mềm nếu đã phát sinh đơn hàng).
  const deleteMutation = useMutation({
    mutationFn: (productId: number) => deleteAdminConcession(productId),
    onSuccess: async (serverMessage) => {
      await invalidateConcessionCaches();
      setDeletingProduct(null);
      setFeedbackMessage(serverMessage);
    },
  });

  const setFilters = (patch: ConcessionFilterPatch) => {
    setSearchParams(
      serializeConcessionQuery({ ...query, ...patch, page: 1 }, searchParams),
    );
  };

  const clearFilters = () => {
    setSearchParams(
      serializeConcessionQuery(
        {
          search: '',
          inStockOnly: false,
          includeInactive: true,
          cinemaId: null,
          page: 1,
          pageSize: query.pageSize,
        },
        searchParams,
      ),
    );
  };

  const setPage = (nextPage: number) => {
    setSearchParams(serializeConcessionQuery({ ...query, page: nextPage }, searchParams));
  };

  const openCreateModal = () => {
    upsertMutation.reset();
    setEditingProduct(null);
    setIsFormOpen(true);
  };

  const openEditModal = (product: AdminConcessionProduct) => {
    upsertMutation.reset();
    setEditingProduct(product);
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    if (upsertMutation.isPending) return;
    upsertMutation.reset();
    setIsFormOpen(false);
    setEditingProduct(null);
  };

  // Lưu kho xong thì đóng hộp thoại và tải lại số tồn ở mọi nơi.
  const finishStock = async () => {
    setFeedbackMessage(`Đã cập nhật kho "${stockProduct?.name}".`);
    setStockProduct(null);
    await invalidateConcessionCaches();
  };

  const openDeleteModal = (product: AdminConcessionProduct) => {
    deleteMutation.reset();
    setDeletingProduct(product);
  };

  const closeDeleteModal = () => {
    if (deleteMutation.isPending) return;
    deleteMutation.reset();
    setDeletingProduct(null);
  };

  return {
    query,
    listQuery,
    isCorrectingPage,
    isFormOpen,
    editingProduct,
    deletingProduct,
    stockProduct,
    setStockProduct,
    finishStock,
    feedbackMessage,
    setFeedbackMessage,
    upsertMutation,
    toggleActiveMutation,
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
