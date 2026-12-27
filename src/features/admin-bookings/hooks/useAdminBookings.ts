import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ADMIN_STATISTICS_QUERY_KEY } from '../../admin-dashboard/hooks/useAdminDashboard';
import { fetchShowtimeCinemaOptions } from '../../admin-showtimes/services/adminShowtimesService';
import type { BookingListQuery } from '../types/adminBookings.types';
import {
  cancelAdminPendingBooking,
  fetchAdminBookingDetail,
  fetchAdminBookings,
  parseBookingQuery,
  serializeBookingQuery,
} from '../services/adminBookingsService';

// Tiền tố cache cho danh sách và chi tiết đơn đặt vé Admin.
export const ADMIN_BOOKINGS_QUERY_KEY = ['admin-bookings'] as const;

/**
 * Hook điều phối trang Tra cứu & quản lý đơn đặt vé (/admin/bookings — P6.10).
 */
export function useAdminBookings() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = useMemo(() => parseBookingQuery(searchParams), [searchParams]);

  // Mã ID đơn đang mở xem chi tiết trong hộp thoại (null khi đóng).
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(null);
  // Thông báo phản hồi sau thao tác hủy đơn PENDING thành công.
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Truy vấn danh sách đơn đặt vé có phân trang server.
  const listQuery = useQuery({
    queryKey: [...ADMIN_BOOKINGS_QUERY_KEY, query],
    queryFn: ({ signal }) => fetchAdminBookings(query, signal),
  });

  // Truy vấn chi tiết đơn đặt vé khi quản trị viên mở một dòng hoặc tra cứu theo ID.
  const detailQuery = useQuery({
    queryKey: ['admin-booking-detail', selectedBookingId],
    queryFn:
      selectedBookingId !== null
        ? ({ signal }) => fetchAdminBookingDetail(selectedBookingId, signal)
        : skipToken,
  });

  // Tên rạp cho ô lọc.
  const cinemasQuery = useQuery({
    queryKey: ['admin-booking-cinemas'],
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
      serializeBookingQuery({ ...query, page: pagination.totalPages }, searchParams),
      { replace: true },
    );
  }, [pagination, query, searchParams, setSearchParams]);

  // Mutation hủy đơn đang chờ thanh toán (PENDING) theo đúng quyền BE cho phép.
  const cancelMutation = useMutation({
    mutationFn: (bookingId: number) => cancelAdminPendingBooking(bookingId),
    onSuccess: async (_data, bookingId) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ADMIN_BOOKINGS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ['admin-booking-detail', bookingId] }),
        queryClient.invalidateQueries({ queryKey: ADMIN_STATISTICS_QUERY_KEY }),
      ]);
      setFeedbackMessage(`Đã hủy đơn đặt vé #${bookingId} và hoàn trả ghế/điểm liên quan.`);
    },
  });

  const setPage = (nextPage: number) => {
    setSearchParams(serializeBookingQuery({ ...query, page: nextPage }, searchParams));
  };

  // Đổi điều kiện lọc luôn quay về trang đầu.
  const setFilters = (patch: Partial<BookingListQuery>) => {
    setSearchParams(serializeBookingQuery({ ...query, ...patch, page: 1 }, searchParams));
  };

  // Bỏ toàn bộ điều kiện lọc.
  const clearFilters = () => setFilters({ search: '', status: '', date: '', cinemaId: null });

  const openDetail = (bookingId: number) => {
    cancelMutation.reset();
    setSelectedBookingId(bookingId);
  };

  const closeDetail = () => {
    if (cancelMutation.isPending) return;
    cancelMutation.reset();
    setSelectedBookingId(null);
  };

  return {
    query,
    cinemas: cinemasQuery.data ?? [],
    setFilters,
    clearFilters,
    listQuery,
    detailQuery,
    selectedBookingId,
    isCorrectingPage,
    feedbackMessage,
    setFeedbackMessage,
    cancelMutation,
    setPage,
    openDetail,
    closeDetail,
  };
}
