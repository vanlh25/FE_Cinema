import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import CheckinPage from "./CheckinPage";
import { checkInOrder, checkInTicket, deliverConcessions, lookupTicket } from "./staffApi";
import { AppApiError } from "../../core/types/api.types";

vi.mock("./staffApi", () => ({
  lookupTicket: vi.fn(),
  checkInTicket: vi.fn(),
  checkInOrder: vi.fn(),
  deliverConcessions: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
});

it('yêu cầu tra cứu lại khi không nhận được phản hồi soát vé', async () => {
  const ticket = { id: 1, bookingId: 1, qrCode: 'TKT-TEST', status: 'ACTIVE' as const, isCheckedIn: false, price: 10 };
  vi.mocked(lookupTicket).mockResolvedValue({ lookupType: 'TICKET', bookingCode: 'BK-TEST', bookingStatus: 'PAID', tickets: [ticket] });
  vi.mocked(checkInTicket).mockRejectedValue(new AppApiError('Mất kết nối', 0, 'NETWORK_ERROR'));
  render(<QueryClientProvider client={new QueryClient()}><CheckinPage /></QueryClientProvider>);
  fireEvent.change(screen.getByLabelText('Mã vé, mã đơn hoặc số điện thoại'), { target: { value: 'TKT-TEST' } });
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
  fireEvent.change(screen.getByLabelText("Mã vé, mã đơn hoặc số điện thoại"), {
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

it('tìm theo số điện thoại thì chọn đơn rồi mới soát', async () => {
  vi.mocked(lookupTicket)
    .mockResolvedValueOnce({
      lookupType: 'PHONE', bookingCode: '', bookingStatus: null, tickets: [],
      orders: [{ bookingCode: 'BK-A', customerName: 'Khách Lẻ', movieTitle: 'Phim', publicStartTime: '2099-01-01T10:00:00Z', seatLabels: 'A1' }],
    })
    .mockResolvedValueOnce({ lookupType: 'BOOKING', bookingCode: 'BK-A', bookingStatus: 'PAID', tickets: [] });
  render(<QueryClientProvider client={new QueryClient()}><CheckinPage /></QueryClientProvider>);
  fireEvent.change(screen.getByLabelText('Mã vé, mã đơn hoặc số điện thoại'), { target: { value: '0901234567' } });
  fireEvent.click(screen.getByRole('button', { name: 'Tra cứu' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Mở đơn BK-A' }));
  expect(await screen.findByText('Đơn BK-A')).toBeInTheDocument();
  expect(vi.mocked(lookupTicket).mock.calls.map(([code]) => code)).toEqual(['0901234567', 'BK-A']);
});

it('vé học sinh phải xác nhận đã xem thẻ', async () => {
  const ticket = {
    id: 1, bookingId: 1, qrCode: 'TKT-TEST', status: 'ACTIVE' as const, isCheckedIn: false, price: 10, audienceType: 'STUDENT' as const,
  };
  vi.mocked(lookupTicket).mockResolvedValue({ lookupType: 'TICKET', bookingCode: 'BK-TEST', bookingStatus: 'PAID', tickets: [ticket] });
  vi.mocked(checkInTicket).mockResolvedValue({ ...ticket, isCheckedIn: true, status: 'USED' });
  render(<QueryClientProvider client={new QueryClient()}><CheckinPage /></QueryClientProvider>);
  fireEvent.change(screen.getByLabelText('Mã vé, mã đơn hoặc số điện thoại'), { target: { value: 'TKT-TEST' } });
  fireEvent.click(screen.getByRole('button', { name: 'Tra cứu' }));
  expect(await screen.findByText(/Kiểm tra thẻ học sinh, sinh viên/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Xác nhận soát vé' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Đã xem giấy tờ, cho vào' }));
  await waitFor(() => expect(vi.mocked(checkInTicket).mock.calls[0]?.[0]).toEqual({ code: 'TKT-TEST', isIdChecked: true }));
});

const groupTicket = (id: number, change: object = {}) => ({
  id, bookingId: 1, qrCode: 'TKT-' + id, status: 'ACTIVE' as const, isCheckedIn: false, price: 10,
  seat: { row: 'A', number: id }, ...change,
});
const openCode = (code: string) => {
  render(<QueryClientProvider client={new QueryClient()}><CheckinPage /></QueryClientProvider>);
  fireEvent.change(screen.getByLabelText('Mã vé, mã đơn hoặc số điện thoại'), { target: { value: code } });
  fireEvent.click(screen.getByRole('button', { name: 'Tra cứu' }));
};

it('soát cả đơn một lần, bỏ được người chưa tới và phải xem giấy tờ vé giảm giá', async () => {
  const adult = groupTicket(1);
  const student = groupTicket(2, { audienceType: 'STUDENT' });
  const late = groupTicket(3);
  const tickets = [adult, student, late];
  vi.mocked(lookupTicket).mockResolvedValue({ lookupType: 'BOOKING', bookingId: 1, bookingCode: 'BK-A', bookingStatus: 'PAID', pendingTicketCount: 3, tickets });
  vi.mocked(checkInOrder).mockResolvedValue([
    { ...adult, status: 'USED', isCheckedIn: true }, { ...student, status: 'USED', isCheckedIn: true }, late,
  ]);
  openCode('BK-A');
  fireEvent.click(await screen.findByLabelText(/Ghế A3/));
  const button = screen.getByRole('button', { name: 'Soát 2 vé' });
  expect(button).toBeDisabled();
  fireEvent.click(screen.getByLabelText('Đã xem giấy tờ của ghế A2'));
  fireEvent.click(button);
  await waitFor(() => expect(vi.mocked(checkInOrder).mock.calls[0]?.[0]).toEqual({ bookingCode: 'BK-A', ticketIds: [1, 2], isIdChecked: true }));
  // Vé của người đến sau vẫn soát tiếp được.
  expect(await screen.findByRole('button', { name: 'Soát 1 vé' })).toBeEnabled();
  expect(screen.getByLabelText(/Ghế A1/)).toBeDisabled();
});

it('quét một vé của nhóm thì mở được cả đơn', async () => {
  vi.mocked(lookupTicket)
    .mockResolvedValueOnce({ lookupType: 'TICKET', bookingId: 1, bookingCode: 'BK-A', bookingStatus: 'PAID', pendingTicketCount: 2, tickets: [groupTicket(1)] })
    .mockResolvedValue({ lookupType: 'BOOKING', bookingId: 1, bookingCode: 'BK-A', bookingStatus: 'PAID', pendingTicketCount: 2, tickets: [groupTicket(1), groupTicket(2)] });
  openCode('TKT-1');
  fireEvent.click(await screen.findByRole('button', { name: 'Soát cả đơn (2 vé chưa soát)' }));
  expect(await screen.findByRole('button', { name: 'Soát 2 vé' })).toBeEnabled();
});

it('giao bắp nước xong thì không còn nút giao', async () => {
  const order = {
    lookupType: 'BOOKING' as const, bookingId: 1, bookingCode: 'BK-A', bookingStatus: 'PAID', pendingTicketCount: 1,
    tickets: [groupTicket(1)], concessions: [{ name: 'Bắp caramel', quantity: 2 }], concessionsDeliveredAt: null,
  };
  vi.mocked(lookupTicket).mockResolvedValueOnce(order).mockResolvedValue({ ...order, concessionsDeliveredAt: new Date().toISOString() });
  vi.mocked(deliverConcessions).mockResolvedValue();
  openCode('BK-A');
  fireEvent.click(await screen.findByRole('button', { name: 'Xác nhận đã giao bắp nước' }));
  expect(await screen.findByText('Đã giao')).toBeInTheDocument();
  expect(deliverConcessions).toHaveBeenCalledWith(1);
  expect(screen.queryByRole('button', { name: 'Xác nhận đã giao bắp nước' })).not.toBeInTheDocument();
});
