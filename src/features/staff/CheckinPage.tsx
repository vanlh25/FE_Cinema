import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState, type FormEvent } from 'react';
import { AppApiError } from '../../core/types/api.types';
import { Button } from '../../shared/components/Button';
import { Input } from '../../shared/components/Input';
import { discountedAudience, type AccountTicket } from '../account/services/ticketHistoryApi';
import { ResendTicketsButton } from '../booking/components/ResendTicketsButton';
import { resendTickets } from '../booking/services/bookingApi';
import { CameraScanner } from './CameraScanner';
import { ConcessionHandover } from './ConcessionHandover';
import { OrderCheckinPanel } from './OrderCheckinPanel';
import { PhoneOrderList } from './PhoneOrderList';
import { checkInOrder, checkInTicket, lookupTicket, type TicketLookup } from './staffApi';
import { TicketCheckinCard } from './TicketCheckinCard';

/** Tra cứu vé, soát từng vé hoặc cả đơn, và giao bắp nước. */
export default function CheckinPage() {
  // Giữ mã tra cứu trong phiên làm việc của màn hình.
  const [code, setCode] = useState('');
  const [result, setResult] = useState<TicketLookup | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [message, setMessage] = useState('');
  // Chặn bấm hai lần trước khi React kịp khóa nút.
  const isSubmitting = useRef(false);
  const queryClient = useQueryClient();
  const closeCamera = useCallback(() => setIsCameraOpen(false), []);
  const lookup = useMutation({
    mutationFn: lookupTicket,
    onMutate: () => {
      setResult(null);
      setMessage('');
      // Lỗi của lần soát trước không thuộc về vé mới.
      checkin.reset();
      checkinOrder.reset();
    },
    onSuccess: setResult,
  });

  /** Thay các vé vừa soát trong kết quả đang hiện và làm mới lịch sử. */
  function applyChecked(tickets: AccountTicket[]) {
    setResult((current) => {
      if (!current) return current;
      // Chỉ đếm vé thật sự vừa chuyển sang đã soát.
      const changed = current.tickets.filter((item) => !item.isCheckedIn && tickets.some((ticket) => ticket.id === item.id && ticket.isCheckedIn)).length;
      return {
        ...current,
        pendingTicketCount: Math.max(0, (current.pendingTicketCount ?? 0) - changed),
        tickets: current.tickets.map((item) => ({ ...item, ...tickets.find((ticket) => ticket.id === item.id) })),
      };
    });
    void queryClient.invalidateQueries({ queryKey: ['staff-checkins'] });
  }

  /** Nếu mất phản hồi, tra cứu lại thay vì gửi lại một thao tác có thể đã thành công. */
  function handleError(error: Error) {
    if (error instanceof AppApiError && error.status === 0) {
      setResult(null);
      setMessage('Chưa nhận được kết quả. Hãy tra cứu lại vé trước khi thử tiếp.');
    }
  }

  const checkin = useMutation({
    mutationFn: checkInTicket,
    onSuccess: (ticket) => {
      setMessage('Đã soát vé thành công.');
      applyChecked([{ ...ticket, isCheckedIn: true }]);
    },
    onError: handleError,
    onSettled: () => { isSubmitting.current = false; },
  });
  const checkinOrder = useMutation({
    mutationFn: checkInOrder,
    onSuccess: (tickets, { ticketIds }) => {
      setMessage(`Đã soát ${ticketIds.length} vé.`);
      applyChecked(tickets);
    },
    onError: handleError,
    onSettled: () => { isSubmitting.current = false; },
  });
  const isChecking = checkin.isPending || checkinOrder.isPending;
  const isBusy = lookup.isPending || isChecking || isCameraOpen;
  const error = lookup.error ?? checkin.error ?? checkinOrder.error;

  /** Tra cứu không ghi trạng thái, dùng chung cho nhập tay, camera và danh sách đơn. */
  function open(value: string) {
    setCode(value);
    lookup.mutate(value);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (code.trim() && !isBusy) lookup.mutate(code.trim());
  }

  const isPaid = result?.bookingStatus === 'PAID';
  // Đơn từ hai vé trở lên hiện một bảng để soát chung.
  const isGroup = result?.lookupType === 'BOOKING' && result.tickets.length > 1;
  const pendingCount = result?.pendingTicketCount ?? 0;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Soát vé</h1>
        <p className="mt-2 text-app-secondary">Tra cứu bằng mã vé, mã đơn hoặc số điện thoại của khách trước khi xác nhận.</p>
      </div>
      <form onSubmit={submit} className="space-y-3 rounded-xl border border-app-border bg-app-surface p-5">
        <Input
          label="Mã vé, mã đơn hoặc số điện thoại"
          value={code}
          disabled={isBusy}
          maxLength={100}
          onChange={(event) => {
            // Đổi mã thì kết quả cũ không còn đúng nữa.
            setCode(event.target.value);
            setResult(null);
            setMessage('');
          }}
        />
        <div className="flex flex-wrap gap-3">
          <Button type="submit" isLoading={lookup.isPending} disabled={isBusy}>Tra cứu</Button>
          <Button variant="outline" disabled={isBusy} onClick={() => setIsCameraOpen(true)}>Quét mã QR</Button>
        </div>
        {isCameraOpen && <CameraScanner onClose={closeCamera} onScan={(value) => { closeCamera(); open(value); }} />}
      </form>
      {error && <p role="alert" className="text-surface-danger-text">{error.message}</p>}
      {message && <p role="status" className="text-app-secondary">{message}</p>}
      {/* Một số điện thoại có thể có nhiều đơn, nhân viên chọn đúng đơn rồi mới soát. */}
      {result?.orders && <PhoneOrderList orders={result.orders} isDisabled={lookup.isPending} onSelect={open} />}
      {result && !result.orders && (
        <section className="space-y-3">
          <h2 className="break-all text-lg font-semibold">Đơn {result.bookingCode}</h2>
          {result.tickets.length === 0 && <p>Đơn này chưa có vé.</p>}
          {isGroup ? (
            <OrderCheckinPanel
              // Đổi đơn hoặc soát xong một lượt thì các ô chọn trở về mặc định.
              key={result.bookingCode + ':' + pendingCount}
              tickets={result.tickets}
              isPaid={isPaid}
              isWorking={isChecking}
              onConfirm={(ticketIds, isIdChecked) => {
                if (isSubmitting.current) return;
                isSubmitting.current = true;
                checkinOrder.mutate({ bookingCode: result.bookingCode, ticketIds, isIdChecked });
              }}
            />
          ) : result.tickets.map((ticket) => (
            <TicketCheckinCard
              key={ticket.id}
              ticket={ticket}
              isPaid={isPaid}
              isDisabled={isChecking || isCameraOpen}
              onConfirm={() => {
                if (!ticket.qrCode || isSubmitting.current) return;
                isSubmitting.current = true;
                checkin.mutate({ code: ticket.qrCode, ...(discountedAudience(ticket) && { isIdChecked: true }) });
              }}
            />
          ))}
          {/* Quét một vé của nhóm thì mời mở cả đơn thay vì quét từng người. */}
          {result.lookupType === 'TICKET' && pendingCount > 1 && (
            <Button variant="outline" disabled={isBusy} onClick={() => open(result.bookingCode)}>Soát cả đơn ({pendingCount} vé chưa soát)</Button>
          )}
          {result.bookingId && !!result.concessions?.length && (
            <ConcessionHandover
              // Đơn khác thì không giữ lỗi của lần giao trước.
              key={result.bookingId}
              bookingId={result.bookingId}
              items={result.concessions}
              deliveredAt={result.concessionsDeliveredAt ?? null}
              canDeliver={isPaid}
              // Tra lại đúng mã đang mở để hiện giờ giao thật từ máy chủ.
              onChanged={() => void lookupTicket(code.trim()).then(setResult, () => setMessage('Chưa tải lại được đơn, hãy tra cứu lại.'))}
            />
          )}
          {result.bookingId && result.hasEmail && isPaid && pendingCount > 0 && (
            <ResendTicketsButton key={'mail-' + result.bookingId} onSend={() => resendTickets(result.bookingId ?? 0)} />
          )}
        </section>
      )}
    </div>
  );
}
