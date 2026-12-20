import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import CheckinPage from "./CheckinPage";
import { checkInTicket, lookupTicket } from "./staffApi";
import { AppApiError } from "../../core/types/api.types";

vi.mock("./staffApi", () => ({
  lookupTicket: vi.fn(),
  checkInTicket: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
});

it('yêu cầu tra cứu lại khi không nhận được phản hồi soát vé', async () => {
  const ticket = { id: 1, bookingId: 1, qrCode: 'TKT-TEST', status: 'ACTIVE' as const, isCheckedIn: false, price: 10 };
  vi.mocked(lookupTicket).mockResolvedValue({ lookupType: 'TICKET', bookingCode: 'BK-TEST', bookingStatus: 'PAID', tickets: [ticket] });
  vi.mocked(checkInTicket).mockRejectedValue(new AppApiError('Mất kết nối', 0, 'NETWORK_ERROR'));
  render(<QueryClientProvider client={new QueryClient()}><CheckinPage /></QueryClientProvider>);
  fireEvent.change(screen.getByLabelText('Mã vé hoặc mã đặt vé'), { target: { value: 'TKT-TEST' } });
  fireEvent.click(screen.getByRole('button', { name: 'Tra cứu' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Xác nhận soát vé' }));
  expect(await screen.findByText('Chưa nhận được kết quả. Hãy tra cứu lại vé trước khi thử tiếp.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Xác nhận soát vé' })).not.toBeInTheDocument();
});

it("chỉ ghi nhận sau khi xác nhận và không cho soát lại vé đã soát", async () => {
  const ticket = {
    id: 1,
    bookingId: 1,
    qrCode: "TKT-TEST",
    status: "ACTIVE" as const,
    isCheckedIn: false,
    price: 10,
  };
  vi.mocked(lookupTicket).mockResolvedValue({
    lookupType: "TICKET",
    bookingCode: "BK-TEST",
    bookingStatus: "PAID",
    tickets: [ticket],
  });
  vi.mocked(checkInTicket).mockResolvedValue({
    ...ticket,
    isCheckedIn: true,
    status: "USED",
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CheckinPage />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText("Mã vé hoặc mã đặt vé"), {
    target: { value: "TKT-TEST" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Tra cứu" }));
  const button = await screen.findByRole("button", {
    name: "Xác nhận soát vé",
  });
  expect(checkInTicket).not.toHaveBeenCalled();
  fireEvent.click(button);
  await waitFor(() => expect(checkInTicket).toHaveBeenCalledTimes(1));
  expect(await screen.findByText("Đã soát")).toBeInTheDocument();
  expect(button).toBeDisabled();
});
