import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EUserStatus } from '../../../core/types/auth.types';
import {
  fetchAdminUsers,
  parseUserQuery,
  serializeUserQuery,
  updateAdminUserStatus,
} from '../services/adminUsersService';
import type { AdminUserRecord, UserFilterPatch } from '../types/adminUsers.types';

// Tiền tố cache cho danh sách người dùng Admin.
export const ADMIN_USERS_QUERY_KEY = ['admin-users'] as const;

/**
 * Hook điều phối trang Quản lý người dùng & quyền (/admin/users — P6.11).
 */
export function useAdminUsers() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = useMemo(() => parseUserQuery(searchParams), [searchParams]);

  // Tài khoản đang mở hộp thoại xác nhận khóa hoặc mở khóa.
  const [targetUser, setTargetUser] = useState<AdminUserRecord | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Truy vấn danh sách người dùng theo bộ lọc URL.
  const listQuery = useQuery({
    queryKey: [...ADMIN_USERS_QUERY_KEY, query],
    queryFn: ({ signal }) => fetchAdminUsers(query, signal),
  });

  const pagination = listQuery.data?.pagination;
  const isCorrectingPage = Boolean(
    pagination && pagination.totalPages > 0 && query.page > pagination.totalPages,
  );

  useEffect(() => {
    if (!pagination || pagination.totalPages <= 0) return;
    if (query.page <= pagination.totalPages) return;
    setSearchParams(
      serializeUserQuery({ ...query, page: pagination.totalPages }, searchParams),
      { replace: true },
    );
  }, [pagination, query, searchParams, setSearchParams]);

  // Mutation khóa hoặc mở khóa tài khoản (chỉ ADMIN).
  const statusMutation = useMutation({
    mutationFn: (input: { userId: number; nextStatus: EUserStatus }) =>
      updateAdminUserStatus(input.userId, input.nextStatus),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
      setTargetUser(null);
      setFeedbackMessage(
        updated.status === EUserStatus.BLOCKED
          ? `Đã khóa tài khoản "${updated.fullName}" và thu hồi các phiên đăng nhập hiện có.`
          : `Đã mở khóa tài khoản "${updated.fullName}".`,
      );
    },
  });

  const setFilters = (patch: UserFilterPatch) => {
    setSearchParams(serializeUserQuery({ ...query, ...patch, page: 1 }, searchParams));
  };

  const clearFilters = () => {
    setSearchParams(
      serializeUserQuery(
        { keyword: '', role: '', status: '', page: 1, pageSize: query.pageSize },
        searchParams,
      ),
    );
  };

  const setPage = (nextPage: number) => {
    setSearchParams(serializeUserQuery({ ...query, page: nextPage }, searchParams));
  };

  const openStatusModal = (user: AdminUserRecord) => {
    statusMutation.reset();
    setTargetUser(user);
  };

  const closeStatusModal = () => {
    if (statusMutation.isPending) return;
    statusMutation.reset();
    setTargetUser(null);
  };

  return {
    query,
    listQuery,
    isCorrectingPage,
    targetUser,
    feedbackMessage,
    setFeedbackMessage,
    statusMutation,
    setFilters,
    clearFilters,
    setPage,
    openStatusModal,
    closeStatusModal,
  };
}
