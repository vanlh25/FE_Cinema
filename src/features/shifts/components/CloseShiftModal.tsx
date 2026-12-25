import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { cn } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { formatMoneyInput, parseMoneyInput } from '../../../shared/utils/moneyInput';
import { SHIFTS_QUERY_KEY } from '../hooks/useCurrentShift';
import { describeDifference } from '../services/shiftDifference';
import { closeShift, type ShiftSummary } from '../services/shiftsApi';
import { ShiftTotals } from './ShiftTotals';

interface CloseShiftModalProps {
  shift: ShiftSummary;
  onClose: () => void;
  // Nhận ca đã chốt để trang báo kết quả.
  onClosed: (shift: ShiftSummary) => void;
}

/** Chốt ca: nhập tiền mặt đếm được, lệch thì phải ghi lý do. */
export function CloseShiftModal({ shift, onClose, onClosed }: CloseShiftModalProps) {
  const client = useQueryClient();
  const [cash, setCash] = useState('');
  const [note, setNote] = useState('');
  const countedCash = parseMoneyInput(cash);
  // Chỉ là số xem trước, máy chủ tính lại khi chốt.
  const difference = countedCash === null ? null : countedCash - shift.expectedCash;
  const needsNote = difference !== null && difference !== 0;
  const close = useMutation({
    mutationFn: closeShift,
    onSuccess: onClosed,
    // Tải lại cả khi lỗi: có thể vừa có đơn mới hoặc quản lý đã chốt giúp.
    onSettled: () => client.invalidateQueries({ queryKey: SHIFTS_QUERY_KEY }),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    // Nút đã bị khóa trong các trường hợp này, kiểm tra lại cho phím Enter.
    if (countedCash === null || (needsNote && !note.trim()) || close.isPending) return;
    close.mutate({ shiftId: shift.id, countedCash, note: note.trim() || undefined });
  }

  return (
    // Không đóng giữa chừng khi đang lưu.
    <Modal isOpen onClose={() => { if (!close.isPending) onClose(); }} size="md">
      <Modal.Header title="Chốt ca bán vé" description={`${shift.staffName} · ${shift.cinemaName}`} />
      <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
        <Modal.Body className="space-y-4">
          <ShiftTotals shift={shift} />
          <Input label="Tiền mặt đếm được (đ)" inputMode="numeric" value={cash} onChange={(event) => setCash(formatMoneyInput(event.target.value))} />
          {difference !== null && (
            <p role="status" className={cn('rounded-lg px-3 py-2 text-sm font-semibold', needsNote ? 'bg-surface-warning-bg text-surface-warning-text' : 'bg-surface-success-bg text-surface-success-text')}>
              {describeDifference(difference)}
            </p>
          )}
          {needsNote && <Input label="Lý do lệch tiền" maxLength={500} required value={note} onChange={(event) => setNote(event.target.value)} />}
          {close.isError && <p role="alert" className="text-sm text-surface-danger-text">{close.error.message}</p>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" disabled={close.isPending} onClick={onClose}>Quay lại</Button>
          <Button type="submit" isLoading={close.isPending} disabled={countedCash === null || (needsNote && !note.trim())}>Chốt ca</Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
