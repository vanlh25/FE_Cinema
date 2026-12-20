import { useCallback, useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { seatLabel } from "../account/services/ticketHistoryApi";
import { formatVietnamDateTime } from "../../core/utils/formatters";
import { AppApiError } from "../../core/types/api.types";
import { CameraScanner } from "./CameraScanner";
import { checkInTicket, lookupTicket, type TicketLookup } from "./staffApi";

export default function CheckinPage() {
  // Giữ mã tra cứu và rạp đang trực trong phiên làm việc của màn hình.
  const [code, setCode] = useState("");
  const [cinemaId, setCinemaId] = useState("");
  const [result, setResult] = useState<TicketLookup | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [message, setMessage] = useState("");
  const isSubmitting = useRef(false);
  // Làm mới lịch sử sau khi máy chủ xác nhận thao tác ghi.
  const queryClient = useQueryClient();
  const closeCamera = useCallback(() => setIsCameraOpen(false), []);
  const lookup = useMutation({
    mutationFn: lookupTicket,
    onMutate: () => {
      setResult(null);
      setMessage("");
    },
    onSuccess: setResult,
  });
  const checkin = useMutation({
    mutationFn: checkInTicket,
    onSuccess: (ticket) => {
      setMessage("Đã soát vé thành công.");
      setResult((current) =>
        current
          ? {
              ...current,
              tickets: current.tickets.map((item) =>
                item.id === ticket.id
                  ? { ...item, ...ticket, isCheckedIn: true }
                  : item,
              ),
            }
          : current,
      );
      void queryClient.invalidateQueries({ queryKey: ["staff-checkins"] });
    },
    onError: (error) => {
      // Nếu mất phản hồi, tra cứu lại thay vì gửi lại một thao tác có thể đã thành công.
      if (error instanceof AppApiError && error.status === 0) {
        setResult(null);
        setMessage("Chưa nhận được kết quả. Hãy tra cứu lại vé trước khi thử tiếp.");
      }
    },
    onSettled: () => {
      isSubmitting.current = false;
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (code.trim() && !isCameraOpen && !lookup.isPending && !checkin.isPending) lookup.mutate(code.trim());
  };
  const scan = (value: string) => {
    // Camera và nhập tay cùng sử dụng thao tác tra cứu không ghi trạng thái.
    closeCamera();
    setCode(value);
    lookup.mutate(value);
  };
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Soát vé</h1>
        <p className="mt-2 text-app-secondary">
          Tra cứu mã vé hoặc mã đặt vé trước khi xác nhận.
        </p>
      </div>
      <form
        onSubmit={submit}
        className="space-y-3 rounded-xl border border-app-border bg-app-surface p-5"
      >
        <label htmlFor="ticket-code" className="block font-medium">
          Mã vé hoặc mã đặt vé
        </label>
        <input
          id="ticket-code"
          value={code}
          disabled={lookup.isPending || checkin.isPending || isCameraOpen}
          onChange={(event) => {
            setCode(event.target.value);
            setResult(null);
            setMessage("");
          }}
          className="w-full rounded-lg border border-app-border-strong px-3 py-2"
          required
          maxLength={100}
        />
        <label htmlFor="cinema-id" className="block font-medium">
          Mã rạp đang soát (nếu có)
        </label>
        <input
          id="cinema-id"
          type="number"
          min="1"
          step="1"
          value={cinemaId}
          onChange={(event) => setCinemaId(event.target.value)}
          className="w-full rounded-lg border border-app-border-strong px-3 py-2"
        />
        <div className="flex flex-wrap gap-3">
          <button
            disabled={lookup.isPending || checkin.isPending || isCameraOpen}
            className="rounded-lg bg-brand px-4 py-2 text-white"
          >
            {lookup.isPending ? "Đang tra cứu…" : "Tra cứu"}
          </button>
          <button
            type="button"
            disabled={lookup.isPending || checkin.isPending || isCameraOpen}
            onClick={() => setIsCameraOpen(true)}
            className="rounded-lg border border-app-border-strong px-4 py-2"
          >
            Quét mã QR
          </button>
        </div>
        {isCameraOpen && <CameraScanner onClose={closeCamera} onScan={scan} />}
      </form>
      {lookup.isError && (
        <p role="alert" className="text-surface-danger-text">
          {lookup.error.message}
        </p>
      )}
      {checkin.isError && (
        <p role="alert" className="text-surface-danger-text">
          {checkin.error.message}
        </p>
      )}
      {message && (
        <p role="status" className="text-app-secondary">
          {message}
        </p>
      )}
      {result && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Đơn {result.bookingCode}</h2>
          {result.tickets.length === 0 && <p>Đơn này chưa có vé.</p>}
          {result.tickets.map((ticket) => (
            <article
              key={ticket.id}
              className="space-y-2 rounded-xl border border-app-border bg-app-surface p-5"
            >
              <h3 className="font-semibold">
                {ticket.showtime?.movie?.title || "Phim chưa rõ"}
              </h3>
              <p>
                {ticket.showtime?.room?.cinema?.name} ·{" "}
                {ticket.showtime?.room?.name} · Ghế {seatLabel(ticket.seat)}
              </p>
              <p>
                {ticket.showtime?.publicStartTime
                  ? formatVietnamDateTime(ticket.showtime.publicStartTime)
                  : "Chưa rõ giờ chiếu"}
              </p>
              <p>
                {ticket.isCheckedIn
                  ? "Đã soát"
                  : ticket.status === "CANCELLED"
                    ? "Đã hủy"
                    : "Chưa soát"}
              </p>
              <button
                disabled={
                  checkin.isPending ||
                  isCameraOpen ||
                  ticket.isCheckedIn ||
                  ticket.status !== "ACTIVE" ||
                  !ticket.qrCode ||
                  result.bookingStatus !== "PAID" ||
                  (cinemaId !== "" &&
                    (!Number.isInteger(Number(cinemaId)) ||
                      Number(cinemaId) < 1))
                }
                onClick={() => {
                  if (ticket.qrCode && !isSubmitting.current) {
                    isSubmitting.current = true;
                    checkin.mutate({
                      code: ticket.qrCode,
                      ...(cinemaId ? { cinemaId: Number(cinemaId) } : {}),
                    });
                  }
                }}
                className="rounded-lg bg-brand px-4 py-2 text-white disabled:opacity-50"
              >
                Xác nhận soát vé
              </button>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
