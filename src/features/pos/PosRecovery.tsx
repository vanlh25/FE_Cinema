import { useState } from 'react';
import { getRecentStaffOrders, readStaffOrder, type PosOrder } from './posApi';

/** Chỉ khôi phục đơn đúng nhân viên, suất và nhóm ghế đã gửi. */
export function PosRecovery({
  userId,
  showtimeId,
  pendingKey,
  onFound,
  onRetry,
}: {
  userId: number;
  showtimeId: number;
  pendingKey: string;
  onFound: (id: number) => void;
  onRetry: () => Promise<boolean>;
}) {
  const [id, setId] = useState('');
  const [message, setMessage] = useState('');
  const [isWorking, setIsWorking] = useState(false);
  const [candidates, setCandidates] = useState<PosOrder[]>([]);
  const [hasCheckedRecent, setHasCheckedRecent] = useState(false);
  function matches(order: PosOrder) {
    const [, started, seats] = (sessionStorage.getItem(pendingKey) ?? '').split(
      ':',
    );
    const held = (seats ?? '').split(',').map(Number);
    const matchesSeats =
      order.seatHolds.length === held.length &&
      order.seatHolds.every((seat) => held.includes(seat.seatId));
    return (
      order.source === 'OFFLINE' &&
      order.staffId === userId &&
      order.showtimeId === showtimeId &&
      matchesSeats &&
      Boolean(started) &&
      Number.isFinite(Date.parse(order.createdAt)) &&
      Date.parse(order.createdAt) >= Number(started) - 60_000
    );
  }
  async function findRecent() {
    if (isWorking) return;
    setIsWorking(true);
    setMessage('');
    try {
      const found = (await getRecentStaffOrders()).filter(matches);
      setCandidates(found);
      setHasCheckedRecent(true);
      if (!found.length)
        setMessage('Không thấy đơn phù hợp trong các đơn gần đây.');
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Không tải được đơn gần đây.',
      );
    } finally {
      setIsWorking(false);
    }
  }
  async function verify() {
    const bookingId = Number(id);
    if (!Number.isSafeInteger(bookingId) || bookingId < 1 || isWorking) return;
    setIsWorking(true);
    setMessage('');
    try {
      const order = await readStaffOrder(bookingId);
      if (!matches(order)) {
        setMessage('Đơn không khớp phiên đang chờ.');
        return;
      }
      sessionStorage.setItem(pendingKey, String(order.id));
      onFound(order.id);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Không kiểm tra được đơn.',
      );
    } finally {
      setIsWorking(false);
    }
  }
  return (
    <section className="space-y-3 rounded-xl border border-app-border bg-app-surface p-5">
      <h2 className="text-lg font-semibold">Kiểm tra đơn chưa rõ kết quả</h2>
      <p>
        Yêu cầu trước có thể đã tạo đơn. Kiểm tra đơn gần đây hoặc nhập ID đơn
        để đối chiếu trước khi thu tiền.
      </p>
      <button
        disabled={isWorking}
        onClick={() => void findRecent()}
        className="rounded-lg border border-app-border-strong px-4 py-2"
      >
        Tìm đơn gần đây
      </button>
      {candidates.map((order) => (
        <button
          key={order.id}
          onClick={() => setId(String(order.id))}
          className="block underline"
        >
          {order.bookingCode}
        </button>
      ))}
      {hasCheckedRecent && candidates.length === 0 && (
        <button
          disabled={isWorking}
          onClick={async () => {
            setIsWorking(true);
            try {
              if (!(await onRetry()))
                setMessage(
                  'Không thể xác minh phiên giữ ghế. Hãy kiểm tra đơn trước khi tiếp tục.',
                );
            } finally {
              setIsWorking(false);
            }
          }}
          className="block rounded-lg border border-app-border-strong px-4 py-2"
        >
          Kiểm tra ghế để thử lại
        </button>
      )}
      <label htmlFor="recover-order">ID đơn</label>
      <input
        id="recover-order"
        type="number"
        min="1"
        value={id}
        onChange={(event) => setId(event.target.value)}
        className="block w-full rounded-lg border border-app-border-strong px-3 py-2"
      />
      <button
        disabled={isWorking || !id}
        onClick={() => void verify()}
        className="rounded-lg bg-brand px-4 py-2 text-white disabled:opacity-50"
      >
        Kiểm tra đơn
      </button>
      {message && <p role="alert">{message}</p>}
    </section>
  );
}
