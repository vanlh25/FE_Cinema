import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EUserRole, EUserStatus } from '../../../core/types/auth.types';
import {
  createStaff,
  fetchAdminUsers,
  parseUserQuery,
  serializeUserQuery,
  updateAdminUserRole,
  updateAdminUserStatus,
  updateStaffCinema,
} from '../services/adminUsersService';
import { fetchShowtimeCinemaOptions } from '../../admin-showtimes/services/adminShowtimesService';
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

  // Tài khoản đang mở hộp thoại xác nhận khóa/mở khóa hoặc chuyển đổi vai trò.
  const [targetUser, setTargetUser] = useState<AdminUserRecord | null>(null);
  const [roleTargetUser, setRoleTargetUser] = useState<AdminUserRecord | null>(null);
  // Khách đang được sửa ngày sinh.
  const [birthTargetUser, setBirthTargetUser] = useState<AdminUserRecord | null>(null);
  // Hộp thoại thêm nhân viên.
  const [isCreatingStaff, setIsCreatingStaff] = useState(false);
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

  // Mutation chuyển đổi vai trò giữa Khách hàng và Nhân viên (chỉ ADMIN).
  const roleMutation = useMutation({
    mutationFn: (input: { userId: number; nextRole: EUserRole.CUSTOMER | EUserRole.STAFF }) =>
      updateAdminUserRole(input.userId, input.nextRole),
    onSuccess: async (updated) => {
      // Tải lại danh sách người dùng sau khi cập nhật vai trò trên máy chủ.
      await queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
      // Đóng hộp thoại xác nhận đổi vai trò.
      setRoleTargetUser(null);
      // Hiển thị thông báo kết quả rõ ràng kèm lưu ý thu hồi phiên cũ.
      setFeedbackMessage(
        updated.role === EUserRole.STAFF
          ? `Đã cấp quyền Nhân viên cho "${updated.fullName}" và thu hồi phiên đăng nhập cũ.`
          : `Đã chuyển "${updated.fullName}" về vai trò Khách hàng và thu hồi phiên đăng nhập cũ.`,
      );
    },
  });

  // Danh sách rạp chỉ cần tải khi có nhân viên trong bảng hoặc đang thêm nhân viên.
  const cinemasQuery = useQuery({
    queryKey: ['admin-users-cinemas'],
    queryFn: ({ signal }) => fetchShowtimeCinemaOptions(signal),
    enabled: isCreatingStaff || Boolean(listQuery.data?.users.some((item) => item.role === EUserRole.STAFF)),
  });

  // Mutation tạo tài khoản nhân viên mới.
  const createStaffMutation = useMutation({
    mutationFn: createStaff,
    onSuccess: async ({ user, isInviteSent }) => {
      // Tải lại danh sách để thấy nhân viên vừa thêm.
      await queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
      setIsCreatingStaff(false);
      // Email hỏng thì chỉ cách khác, tài khoản vẫn dùng được.
      setFeedbackMessage(
        isInviteSent
          ? `Đã tạo tài khoản cho "${user.fullName}" và gửi email mời.`
          : `Đã tạo tài khoản cho "${user.fullName}" nhưng chưa gửi được email. Hãy nhắn nhân viên bấm "Quên mật khẩu" để tự đặt mật khẩu.`,
      );
    },
  });

  // Mutation phân công rạp soát vé cho nhân viên.
  const cinemaMutation = useMutation({
    mutationFn: (input: { userId: number; cinemaId: number | null }) =>
      updateStaffCinema(input.userId, input.cinemaId),
    onSuccess: async (updated) => {
      // Tải lại danh sách để bảng hiển thị rạp mới.
      await queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
      setFeedbackMessage(`Đã cập nhật rạp phụ trách cho "${updated.fullName}".`);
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

  // Mở hộp thoại xác nhận đổi vai trò cho tài khoản được chọn.
  const openRoleModal = (user: AdminUserRecord) => {
    roleMutation.reset();
    setRoleTargetUser(user);
  };

  // Đóng hộp thoại đổi vai trò khi không có yêu cầu đang gửi.
  const closeRoleModal = () => {
    if (roleMutation.isPending) return;
    roleMutation.reset();
    setRoleTargetUser(null);
  };

  return {
    isCreatingStaff,
    createStaffMutation,
    openCreateStaff: () => {
      // Xóa lỗi của lần trước rồi mới mở.
      createStaffMutation.reset();
      setIsCreatingStaff(true);
    },
    closeCreateStaff: () => {
      if (!createStaffMutation.isPending) setIsCreatingStaff(false);
    },
    birthTargetUser,
    openBirthModal: setBirthTargetUser,
    closeBirthModal: () => setBirthTargetUser(null),
    handleBirthSaved: (updated: AdminUserRecord) => {
      setBirthTargetUser(null);
      setFeedbackMessage(`Đã sửa ngày sinh của "${updated.fullName}".`);
      void queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });
    },
    query,
    listQuery,
    isCorrectingPage,
    targetUser,
    roleTargetUser,
    feedbackMessage,
    setFeedbackMessage,
    statusMutation,
    roleMutation,
    cinemaMutation,
    cinemas: cinemasQuery.data ?? [],
    setFilters,
    clearFilters,
    setPage,
    openStatusModal,
    closeStatusModal,
    openRoleModal,
    closeRoleModal,
  };
}
