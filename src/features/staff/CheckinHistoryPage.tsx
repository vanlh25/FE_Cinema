import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { formatVietnamDateTime } from "../../core/utils/formatters";
import { seatLabel } from "../account/services/ticketHistoryApi";
import { loadCheckins } from "./staffApi";

export default function CheckinHistoryPage() {
  // URL là nguồn bộ lọc để có thể quay lại hoặc tải lại trang.
  const [params, setParams] = useSearchParams();
  const query = useQuery({
    queryKey: ["staff-checkins", params.toString()],
    queryFn: ({ signal }) => loadCheckins(params, signal),
  });
  const update = (name: string, value: string) => {
    // Đổi điều kiện lọc luôn bắt đầu lại từ trang đầu tiên.
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== "page") next.delete("page");
    setParams(next);
  };
  const page = query.data?.pagination?.page ?? 1;
  const totalPages = query.data?.pagination?.totalPages ?? 0;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Lịch sử soát vé</h1>
      <div className="grid gap-3 rounded-xl border border-app-border bg-app-surface p-5 sm:grid-cols-2 lg:grid-cols-4">
        <label>
          Mã đơn
          <input
            value={params.get("bookingCode") ?? ""}
            onChange={(event) => update("bookingCode", event.target.value)}
            maxLength={50}
            className="mt-1 w-full rounded-lg border border-app-border-strong px-3 py-2"
          />
        </label>
        <label>
          Mã suất chiếu
          <input
            type="number"
            min="1"
            value={params.get("showtimeId") ?? ""}
            onChange={(event) => update("showtimeId", event.target.value)}
            className="mt-1 w-full rounded-lg border border-app-border-strong px-3 py-2"
          />
        </label>
        <label>
          Mã rạp
          <input
            type="number"
            min="1"
            value={params.get("cinemaId") ?? ""}
            onChange={(event) => update("cinemaId", event.target.value)}
            className="mt-1 w-full rounded-lg border border-app-border-strong px-3 py-2"
          />
        </label>
        <label>
          Trạng thái
          <select
            value={params.get("isCheckedIn") ?? ""}
            onChange={(event) => update("isCheckedIn", event.target.value)}
            className="mt-1 w-full rounded-lg border border-app-border-strong px-3 py-2"
          >
            <option value="">Tất cả</option>
            <option value="true">Đã soát</option>
            <option value="false">Chưa soát</option>
          </select>
        </label>
      </div>
      {query.isLoading && <p>Đang tải lịch sử…</p>}
      {query.isError && (
        <div role="alert">
          <p>{query.error.message}</p>
          <button onClick={() => void query.refetch()} className="underline">
            Thử lại
          </button>
        </div>
      )}
      {query.data && (
        <>
          <p>
            Tổng vé: {query.data.summary.totalTickets} · Đã soát:{" "}
            {query.data.summary.checkedInCount} · Chưa soát:{" "}
            {query.data.summary.pendingCount}
          </p>
          {query.data.items.length === 0 ? (
            <p>Không tìm thấy vé phù hợp.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-app-border bg-app-surface">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-app-subtle">
                  <tr>
                    <th className="p-3">Mã đơn</th>
                    <th>Phim / suất</th>
                    <th>Ghế</th>
                    <th>Trạng thái</th>
                    <th>Thời gian soát</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.items.map((ticket) => (
                    <tr key={ticket.id} className="border-t border-app-border">
                      <td className="p-3">{ticket.booking?.bookingCode}</td>
                      <td>
                        {ticket.showtime?.movie?.title}{" "}
                        {ticket.showtime?.publicStartTime &&
                          formatVietnamDateTime(
                            ticket.showtime.publicStartTime,
                          )}
                      </td>
                      <td>{seatLabel(ticket.seat)}</td>
                      <td>{ticket.isCheckedIn ? "Đã soát" : "Chưa soát"}</td>
                      <td>
                        {ticket.checkedInAt
                          ? formatVietnamDateTime(ticket.checkedInAt)
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex gap-4">
            <button
              disabled={page <= 1}
              onClick={() => update("page", String(page - 1))}
              className="underline disabled:opacity-50"
            >
              Trang trước
            </button>
            <span>
              Trang {page} / {Math.max(totalPages, 1)}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => update("page", String(page + 1))}
              className="underline disabled:opacity-50"
            >
              Trang sau
            </button>
          </div>
        </>
      )}
    </div>
  );
}
