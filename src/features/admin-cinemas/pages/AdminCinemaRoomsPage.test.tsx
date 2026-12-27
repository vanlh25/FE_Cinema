import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../../app/router';
import {
  AuthContext,
  type IAuthContextValue,
} from '../../../core/auth/authContextInstance';
import { AppApiError } from '../../../core/types/api.types';
import { EUserRole, EUserStatus, type IAuthUser } from '../../../core/types/auth.types';
import * as adminCinemasService from '../services/adminCinemasService';

vi.mock('../services/adminCinemasService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/adminCinemasService')>();
  return {
    ...actual,
    fetchAdminCinemaById: vi.fn(),
    fetchRoomsByCinema: vi.fn(),
    fetchSeatsByRoom: vi.fn(),
    createAdminRoom: vi.fn(),
    updateAdminRoom: vi.fn(),
    deleteAdminRoom: vi.fn(),
    regenerateRoomSeats: vi.fn(),
    updateAdminSeatStatus: vi.fn(),
    fetchRoomLayout: vi.fn(),
    saveRoomLayout: vi.fn(),
  };
});

const fetchCinemaByIdMock = vi.mocked(adminCinemasService.fetchAdminCinemaById);
const fetchRoomsMock = vi.mocked(adminCinemasService.fetchRoomsByCinema);
const fetchSeatsMock = vi.mocked(adminCinemasService.fetchSeatsByRoom);
const createRoomMock = vi.mocked(adminCinemasService.createAdminRoom);
const updateRoomMock = vi.mocked(adminCinemasService.updateAdminRoom);
const deleteRoomMock = vi.mocked(adminCinemasService.deleteAdminRoom);
const regenerateSeatsMock = vi.mocked(adminCinemasService.regenerateRoomSeats);
const updateSeatStatusMock = vi.mocked(adminCinemasService.updateAdminSeatStatus);

const ADMIN_USER: IAuthUser = {
  id: 1,
  email: 'admin@cinepulse.test',
  fullName: 'Quản Trị Viên',
  role: EUserRole.ADMIN,
  phone: '0901234567',
  status: EUserStatus.ACTIVE,
  loyaltyPoints: 0,
};

function renderCinemaRooms(url = '/admin/cinemas/7/rooms', user: IAuthUser | null = ADMIN_USER) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const authValue: IAuthContextValue = {
    user,
    isAuthenticated: Boolean(user),
    isInitializing: false,
    setSession: vi.fn(),
    updateProfileIdentity: vi.fn(),
    clearSession: vi.fn(),
    logout: vi.fn(),
    refreshSession: vi.fn(),
  };

  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext value={authValue}>
        <MemoryRouter initialEntries={[url]}>
          <AppRouter />
        </MemoryRouter>
      </AuthContext>
    </QueryClientProvider>,
  );

  return userEvent.setup();
}

describe('AdminCinemaRoomsPage (P6.04)', () => {
  beforeEach(() => {
    fetchCinemaByIdMock.mockReset();
    fetchRoomsMock.mockReset();
    fetchSeatsMock.mockReset();
    createRoomMock.mockReset();
    updateRoomMock.mockReset();
    deleteRoomMock.mockReset();
    regenerateSeatsMock.mockReset();
    updateSeatStatusMock.mockReset();
  });

  it('hiển thị phòng ghế đôi Sweetbox, cho phép bảo trì từng ghế lẻ và xử lý 409 ROOM_IN_USE / SEAT_IN_USE', async () => {
    fetchCinemaByIdMock.mockResolvedValue({
      id: 7,
      name: 'CinePulse Quận 1',
      address: '123 Nguyễn Huệ',
      city: 'TP. Hồ Chí Minh',
      imageUrl: null,
      phone: '02838221234',
      email: 'q1@cinepulse.vn',
      status: 'ACTIVE',
    });
    fetchRoomsMock.mockResolvedValue([
      {
        id: 21,
        cinemaId: 7,
        name: 'Phòng Couple 01',
        totalSeats: 20,
        rows: 2,
        columns: 10,
        isCouple: true,
        roomType: 'COUPLE',
        status: 'ACTIVE',
      },
    ]);
    fetchSeatsMock.mockResolvedValue([
      { id: 1, roomId: 21, row: 'A', number: 1, label: 'A1', status: 'EMPTY', seatType: 'COUPLE', gridRow: 1, gridColumn: 1 },
      { id: 2, roomId: 21, row: 'A', number: 2, label: 'A2', status: 'MAINTENANCE', seatType: 'COUPLE', gridRow: 1, gridColumn: 3 },
    ]);
    updateRoomMock.mockRejectedValueOnce(
      new AppApiError(
        'Không thể xóa hoặc tạo lại sơ đồ ghế vì phòng đã có suất chiếu hoặc vé phát sinh',
        409,
        'ROOM_IN_USE',
      ),
    );
    regenerateSeatsMock.mockRejectedValueOnce(
      new AppApiError(
        'Không thể xóa hoặc tạo lại sơ đồ ghế vì phòng đã có suất chiếu hoặc vé phát sinh',
        409,
        'ROOM_IN_USE',
      ),
    );

    const user = renderCinemaRooms();

    // Kiểm tra tên rạp, sơ đồ ghế đôi và nút thao tác bảo trì trực tiếp từng ghế lẻ.
    expect(await screen.findByText('Phòng chiếu — CinePulse Quận 1')).toBeInTheDocument();
    expect(await screen.findByText('A1')).toBeInTheDocument();
    expect(screen.getByText('Ghế đôi')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Ghế A2 đang bảo trì, nhấn để mở lại' }),
    ).toBeInTheDocument();

    // Bấm vào ghế A1 đang hoạt động -> báo lỗi 409 SEAT_IN_USE khi ghế đang có vé bán ở suất sắp tới.
    updateSeatStatusMock.mockRejectedValueOnce(
      new AppApiError(
        'Không thể chuyển ghế sang bảo trì vì ghế đang có vé đã bán hoặc đang được giữ ở suất chiếu sắp tới',
        409,
        'SEAT_IN_USE',
      ),
    );
    await user.click(screen.getByRole('button', { name: 'Ghế A1 đang hoạt động, nhấn để bảo trì' }));
    await user.click(screen.getByRole('button', { name: 'Chuyển sang bảo trì' }));
    await waitFor(() => {
      expect(updateSeatStatusMock).toHaveBeenCalledWith(21, 1, 'MAINTENANCE');
    });
    expect(
      await screen.findByText(/Không thể chuyển ghế sang bảo trì vì ghế đang có vé đã bán/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Đóng' }));

    // Bấm vào ghế A2 đang bảo trì -> mở lại thành công sang EMPTY.
    updateSeatStatusMock.mockResolvedValueOnce({
      id: 2,
      roomId: 21,
      row: 'A',
      number: 2,
      label: 'A2',
      status: 'EMPTY',
      seatType: 'COUPLE',
      gridRow: 1,
      gridColumn: 3,
    });
    await user.click(screen.getByRole('button', { name: 'Ghế A2 đang bảo trì, nhấn để mở lại' }));
    await user.click(screen.getByRole('button', { name: 'Mở lại ghế' }));
    await waitFor(() => {
      expect(updateSeatStatusMock).toHaveBeenCalledWith(21, 2, 'EMPTY');
    });
    expect(await screen.findByText('Đã mở lại ghế A2 để hoạt động.')).toBeInTheDocument();

    // Đổi loại phòng -> hiện cảnh báo sinh lại ghế và báo lỗi 409 từ BE.
    await user.click(screen.getByRole('button', { name: 'Sửa phòng Phòng Couple 01' }));
    await user.selectOptions(screen.getByLabelText('Loại phòng chiếu'), 'VIP');
    expect(
      screen.getByText(/4 hàng × 10 cột = 40 ghế/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Đổi loại phòng sẽ xóa và sinh lại toàn bộ sơ đồ ghế/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    expect(
      await screen.findByText(
        'Không thể xóa hoặc tạo lại sơ đồ ghế vì phòng đã có suất chiếu hoặc vé phát sinh',
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hủy' }));

    // Bấm Sinh lại sơ đồ ghế -> bắt xác nhận modal và hiển thị 409 ROOM_IN_USE khi bị chặn.
    await user.click(screen.getByRole('button', { name: 'Sinh lại sơ đồ ghế' }));
    await user.click(screen.getByRole('button', { name: 'Xác nhận sinh lại ghế' }));
    await waitFor(() => {
      expect(regenerateSeatsMock).toHaveBeenCalledWith(21);
    });
    expect(
      await screen.findByText(
        'Không thể xóa hoặc tạo lại sơ đồ ghế vì phòng đã có suất chiếu hoặc vé phát sinh',
      ),
    ).toBeInTheDocument();
  });

  it('tạo phòng chiếu mới theo cấu hình chuẩn của loại phòng', async () => {
    fetchCinemaByIdMock.mockResolvedValue({
      id: 7,
      name: 'CinePulse Quận 1',
      address: '123 Nguyễn Huệ',
      city: 'TP. Hồ Chí Minh',
      imageUrl: null,
      phone: null,
      email: null,
      status: 'ACTIVE',
    });
    fetchRoomsMock.mockResolvedValue([]);
    createRoomMock.mockResolvedValue({
      id: 30,
      cinemaId: 7,
      name: 'Phòng IMAX 01',
      totalSeats: 120,
      rows: 10,
      columns: 12,
      isCouple: false,
      roomType: 'IMAX',
      status: 'ACTIVE',
    });

    const user = renderCinemaRooms();

    await user.click(await screen.findByRole('button', { name: 'Thêm phòng đầu tiên' }));
    await user.type(screen.getByLabelText(/Tên phòng chiếu/), 'Phòng IMAX 01');
    await user.selectOptions(screen.getByLabelText('Loại phòng chiếu'), 'IMAX');
    expect(screen.getByText(/10 hàng × 12 cột = 120 ghế/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tạo phòng' }));
    await waitFor(() => {
      expect(createRoomMock).toHaveBeenCalledWith(7, {
        name: 'Phòng IMAX 01',
        roomType: 'IMAX',
        status: 'ACTIVE',
      });
    });
    expect(await screen.findByText('Đã tạo phòng "Phòng IMAX 01" kèm 120 ghế.')).toBeInTheDocument();
  });

  it('vẽ thêm ghế VIP, bỏ qua ghế đang có khách và lưu sơ đồ', async () => {
    fetchCinemaByIdMock.mockResolvedValue({
      id: 7, name: 'CinePulse Quận 1', address: '1 Đường A', phone: null, email: null, city: null, imageUrl: null, status: 'ACTIVE',
    });
    fetchRoomsMock.mockResolvedValue([
      { id: 21, cinemaId: 7, name: 'Phòng 1', totalSeats: 2, rows: 1, columns: 3, isCouple: false, roomType: 'STANDARD', status: 'ACTIVE' },
    ]);
    fetchSeatsMock.mockResolvedValue([]);
    const seat = (number: number, gridColumn: number, isLocked: boolean) => ({
      id: number, row: 'A', number, seatType: 'STANDARD' as const, gridRow: 1, gridColumn, isUsed: isLocked, isLocked,
    });
    const layout = {
      roomId: 21, roomType: 'STANDARD' as const, allowedSeatTypes: ['STANDARD' as const, 'VIP' as const, 'COUPLE' as const],
      seats: [seat(1, 1, true), seat(2, 3, false)],
    };
    vi.mocked(adminCinemasService.fetchRoomLayout).mockResolvedValue(layout);
    vi.mocked(adminCinemasService.saveRoomLayout).mockResolvedValue(layout);

    const user = renderCinemaRooms();
    await user.click(await screen.findByRole('button', { name: 'Vẽ sơ đồ' }));
    await user.click(await screen.findByRole('radio', { name: 'Ghế VIP' }));
    // A1 đang có khách nên không đổi loại, ô trống giữa hàng thành ghế mới.
    await user.click(screen.getByRole('button', { name: 'Ghế A1, ghế thường, đang có khách' }));
    await user.click(screen.getByRole('button', { name: 'Ô trống hàng 1 cột 2' }));
    await user.click(screen.getByRole('button', { name: 'Lưu sơ đồ' }));

    await waitFor(() => expect(adminCinemasService.saveRoomLayout).toHaveBeenCalledTimes(1));
    const saved = vi.mocked(adminCinemasService.saveRoomLayout).mock.calls[0];
    expect(saved?.[0]).toBe(21);
    expect(saved?.[1].map((item) => [item.id, item.row + item.number, item.seatType, item.gridColumn])).toEqual([
      [1, 'A1', 'STANDARD', 1],
      [undefined, 'A2', 'VIP', 2],
      [2, 'A3', 'STANDARD', 3],
    ]);
    expect(await screen.findByText('Đã lưu sơ đồ ghế phòng "Phòng 1".')).toBeInTheDocument();
  });
});
