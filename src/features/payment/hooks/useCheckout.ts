import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppApiError } from '../../../core/types/api.types';
import type { BuyerId } from '../../booking/services/buyer';
import { getBookingReceipt } from '../../booking/services/bookingApi';
import { readPaymentById, startCheckout } from '../services/paymentApi';
import { openPaymentGateway, parseGatewayUrl } from '../services/paymentRedirect';
import { paymentResultHref } from '../services/paymentRoutes';
import { readSelectableMethod, type CustomerPaymentMethod } from '../types/payment.types';

// Các lỗi máy chủ đã giải thích rõ và khách tự xử lý được bằng cách thử lại hoặc đổi cổng.
const RETRYABLE_ERROR_CODES = ['PAYMENT_IN_PROGRESS', 'BOOKING_CHANGED', 'PAYMENT_AMOUNT_TOO_SMALL'];

// Backend yêu cầu enum method kể cả khi tổng tiền là 0; không mở cổng trong nhánh đó.
const FREE_ORDER_METHOD: CustomerPaymentMethod = 'MOMO';

/** Điều phối việc kiểm tra đơn, khóa gửi và chuyển hướng đến cổng. */
export function useCheckout(userId: BuyerId, bookingId: number) {
  const navigate = useNavigate();
  // Tách cache theo tài khoản và đơn; giá luôn lấy từ endpoint prepare.
  const receipt = useQuery({
    queryKey: ['payment-prepare', userId, bookingId],
    queryFn: ({ signal }) => getBookingReceipt(bookingId, signal),
    staleTime: 0,
  });
  const status = useQuery({
    queryKey: ['payment-status', userId, bookingId],
    queryFn: ({ signal }) => readPaymentById(bookingId, signal),
    staleTime: 0,
  });
  const checkout = useMutation({
    mutationFn: (method: CustomerPaymentMethod) => startCheckout(bookingId, method),
    retry: false,
  });
  // Người dùng có thể chọn lại khi quay về, ưu tiên phương thức đã gắn với đơn.
  const [selection, setSelection] = useState<CustomerPaymentMethod>();
  const selected = selection ?? readSelectableMethod(status.data?.paymentMethod)?.value;
  const [message, setMessage] = useState('');
  const [gatewayUrl, setGatewayUrl] = useState<string>();
  const [isSending, setIsSending] = useState(false);
  // Ref khóa ngay trong cùng một tick, trước khi React kịp disable nút.
  const submissionLock = useRef(false);
  // Khi refresh Back/Forward từ cache trình duyệt, không giữ nút bị khóa từ lần redirect trước.
  const { refetch: refreshReceipt } = receipt;
  const { refetch: refreshStatus } = status;
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      submissionLock.current = false;
      setIsSending(false);
      setGatewayUrl(undefined);
      void refreshReceipt();
      void refreshStatus();
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, [refreshReceipt, refreshStatus]);

  // Tính hạn từ thời điểm nhận response; chỉ dùng timestamp khi payload cũ thiếu số giây.
  const prepared = receipt.data;
  const deadline = prepared?.secondsRemaining !== undefined
    ? receipt.dataUpdatedAt + prepared.secondsRemaining * 1_000
    : Date.parse(prepared?.expiredAt ?? '');
  const [reachedDeadline, setReachedDeadline] = useState<number>();
  useEffect(() => {
    if (!Number.isFinite(deadline) || deadline <= Date.now()) return;
    // Giới hạn thời gian timer cho cả bản ghi cũ có hạn rất xa.
    const timer = window.setTimeout(() => setReachedDeadline(deadline), Math.min(deadline - Date.now(), 2_147_483_647));
    return () => window.clearTimeout(timer);
  }, [deadline]);
  const isExpired = Number.isFinite(deadline) && (deadline <= Date.now() || reachedDeadline === deadline);
  // Không biến dữ liệu lỗi thành số 0 và tự đi vào nhánh đơn miễn phí.
  const rawAmount = prepared?.totalAmount;
  const amount = typeof rawAmount === 'number'
    ? rawAmount
    : typeof rawAmount === 'string' && /^\d+(?:\.\d+)?$/.test(rawAmount.trim()) ? Number(rawAmount) : NaN;
  const isAmountValid = Number.isSafeInteger(amount) && amount >= 0 && prepared?.bookingId === bookingId;
  const isFree = isAmountValid && amount === 0;
  const confirmedCode = status.data?.bookingCode;

  /** Chỉ bắt đầu một lần, rồi xác minh trạng thái ở trang đích. */
  async function submitCheckout() {
    const method = isFree ? FREE_ORDER_METHOD : selected;
    if (!method || !confirmedCode || status.data?.status !== 'PENDING' || !isAmountValid
      || isExpired || (Number.isFinite(deadline) && Date.now() >= deadline) || submissionLock.current) return;
    submissionLock.current = true;
    setIsSending(true);
    setMessage('');
    setGatewayUrl(undefined);
    let isLeaving = false;
    try {
      const payment = await checkout.mutateAsync(method);
      if (!payment.paymentRequired) {
        // Không suy ra PAID ở đây: trang kết quả sẽ hỏi API trạng thái.
        navigate(paymentResultHref(confirmedCode), { replace: true });
        return;
      }
      const safeUrl = parseGatewayUrl(payment.payUrl, method);
      if (!safeUrl) {
        setMessage('Không xác minh được địa chỉ cổng thanh toán. Hãy kiểm tra trạng thái của đơn.');
        return;
      }
      // Lưu link hợp lệ trong bộ nhớ để người dùng mở lại nếu trình duyệt không chuyển trang.
      setGatewayUrl(safeUrl);
      openPaymentGateway(safeUrl);
      isLeaving = true;
    } catch (error) {
      if (error instanceof AppApiError && ['BOOKING_NOT_PENDING', 'BOOKING_EXPIRED'].includes(error.code)) {
        // Trạng thái có thể đổi giữa lúc tra giá và gọi tạo liên kết.
        navigate(paymentResultHref(confirmedCode), { replace: true });
        return;
      }
      if (error instanceof AppApiError && RETRYABLE_ERROR_CODES.includes(error.code)) {
        // Số tiền có thể vừa đổi nên tải lại đơn trước khi khách bấm lần nữa.
        await refreshReceipt();
        setMessage(error.message);
        return;
      }
      // Không gửi lại POST khi máy chủ không phản hồi. GET để biết đơn đã đổi trạng thái chưa.
      const fresh = await refreshStatus();
      if (fresh.data && fresh.data.status !== 'PENDING') {
        navigate(paymentResultHref(fresh.data.bookingCode), { replace: true });
        return;
      }
      setMessage('Chưa thể mở cổng thanh toán. Hãy kiểm tra trạng thái đơn trước khi thử lại.');
    } finally {
      if (!isLeaving) {
        submissionLock.current = false;
        setIsSending(false);
      }
    }
  }

  return { receipt, status, deadline, amount, isAmountValid, isFree, isExpired, selected, setSelection, isSending, message, gatewayUrl, submitCheckout };
}
