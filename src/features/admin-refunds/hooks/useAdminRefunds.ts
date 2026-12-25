import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { completeRefund, fetchRefunds, parseRefundQuery, serializeRefundQuery } from '../services/adminRefundsService';
import type { AdminRefund, CompleteRefundValues, RefundQuery } from '../types/adminRefunds.types';

/** Điều phối danh sách hoàn tiền: bộ lọc trên địa chỉ trang và ghi nhận đã hoàn. */
export function useAdminRefunds() {
  const client = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  // Chỉ tính lại bộ lọc khi địa chỉ trang đổi
  const query = useMemo(() => parseRefundQuery(searchParams), [searchParams]);
  // Khoản đang mở hộp ghi nhận
  const [selected, setSelected] = useState<AdminRefund | null>(null);
  // Thông báo ngắn sau khi ghi nhận thành công
  const [feedback, setFeedback] = useState<string | null>(null);

  const list = useQuery({
    queryKey: ['admin-refunds', query],
    queryFn: ({ signal }) => fetchRefunds(query, signal),
  });

  const complete = useMutation({
    mutationFn: (input: { refund: AdminRefund; values: CompleteRefundValues }) => completeRefund(input.refund.id, input.values),
    onSuccess: (_data, { refund }) => {
      // Đóng hộp thoại rồi báo đúng mã đơn vừa xử lý
      setSelected(null);
      setFeedback(`Đã ghi nhận hoàn tiền cho đơn ${refund.booking.bookingCode}.`);
    },
    // Tải lại cả khi lỗi, vì người khác có thể vừa xử lý khoản này
    onSettled: () => Promise.all([
      client.invalidateQueries({ queryKey: ['admin-refunds'] }),
      client.invalidateQueries({ queryKey: ['admin-booking-detail'] }),
    ]),
  });

  /** Đổi bộ lọc thì quay về trang 1, chuyển trang thì giữ bộ lọc. */
  const updateQuery = (patch: Partial<RefundQuery>) => {
    setSearchParams(serializeRefundQuery({ ...query, page: 1, ...patch }));
  };

  return {
    query, list, selected, feedback, complete, updateQuery,
    openRefund: (refund: AdminRefund) => {
      // Xóa lỗi và thông báo của lần trước
      complete.reset();
      setFeedback(null);
      setSelected(refund);
    },
    closeRefund: () => {
      // Không cho đóng khi đang lưu
      if (!complete.isPending) setSelected(null);
    },
  };
}
