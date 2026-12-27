import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../../app/router';
import {
  AuthContext,
  type IAuthContextValue,
} from '../../../core/auth/authContextInstance';
import { AppApiError } from '../../../core/types/api.types';
import { EUserRole, EUserStatus, type IAuthUser } from '../../../core/types/auth.types';
import * as ticketPricesService from '../services/adminTicketPricesService';
import * as priceRulesService from '../services/priceRulesService';

vi.mock('../services/adminTicketPricesService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/adminTicketPricesService')>();
  return {
    ...actual,
    fetchAdminTicketPrices: vi.fn(),
    createAdminTicketPrice: vi.fn(),
    updateAdminTicketPrice: vi.fn(),
    deleteAdminTicketPrice: vi.fn(),
    bulkSaveAdminTicketPrices: vi.fn(),
  };
});

vi.mock('../services/priceRulesService', () => ({
  fetchPriceRules: vi.fn(),
  savePriceRules: vi.fn(),
  addHoliday: vi.fn(),
  removeHoliday: vi.fn(),
}));

// Bộ quy tắc giá mẫu dùng cho mọi ca.
const PRICE_RULES = {
  settings: {
    vipSeatSurcharge: 20_000, coupleSeatSurcharge: 20_000, format3dSurcharge: 20_000,
    holidaySurcharge: 20_000, studentDiscount: 20_000, childDiscount: 30_000,
  },
  timeSlots: [{ startTime: '00:00', amount: -10_000 }, { startTime: '17:00', amount: 10_000 }],
  holidays: [{ id: 3, date: '2027-01-01', name: 'Tết Dương lịch' }],
};

const fetchPricesMock = vi.mocked(ticketPricesService.fetchAdminTicketPrices);
const createPriceMock = vi.mocked(ticketPricesService.createAdminTicketPrice);
const deletePriceMock = vi.mocked(ticketPricesService.deleteAdminTicketPrice);
const bulkSaveMock = vi.mocked(ticketPricesService.bulkSaveAdminTicketPrices);

const ADMIN_USER: IAuthUser = {
  id: 1,
  email: 'admin@cinepulse.test',
  fullName: 'Quản Trị Viên',
  role: EUserRole.ADMIN,
  phone: '0901234567',
  status: EUserStatus.ACTIVE,
  loyaltyPoints: 0,
};

const STAFF_USER: IAuthUser = { ...ADMIN_USER, id: 2, role: EUserRole.STAFF };

function UrlProbe() {
  const { pathname } = useLocation();
  return <output aria-label="URL hiện tại">{pathname}</output>;
}

function renderPage(user: IAuthUser = ADMIN_USER) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const authValue: IAuthContextValue = {
    user,
    isAuthenticated: true,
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
        <MemoryRouter initialEntries={['/admin/ticket-prices']}>
          <AppRouter />
          <UrlProbe />
        </MemoryRouter>
      </AuthContext>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup() };
}

describe('AdminTicketPricesPage (P6.07)', () => {
  beforeEach(() => {
    vi.mocked(priceRulesService.fetchPriceRules).mockResolvedValue(PRICE_RULES);
    fetchPricesMock.mockReset();
    createPriceMock.mockReset();
    deletePriceMock.mockReset();
    bulkSaveMock.mockReset();
    fetchPricesMock.mockResolvedValue([
      { id: 1, roomType: 'STANDARD', dayType: 'WEEKDAY', price: 75000 },
      { id: 2, roomType: 'STANDARD', dayType: 'WEEKEND', price: 95000 },
    ]);
  });

  it('chặn nhân viên không phải ADMIN vào trang bảng giá vé', async () => {
    renderPage(STAFF_USER);
    await waitFor(() => {
      expect(screen.getByLabelText('URL hiện tại')).toHaveTextContent('/403');
    });
  });

  it('lưu bảng giá hàng loạt và xử lý lỗi trùng cặp (409) / đang sử dụng (409)', async () => {
    bulkSaveMock.mockResolvedValueOnce([
      { id: 1, roomType: 'STANDARD', dayType: 'WEEKDAY', price: 80000 },
      { id: 2, roomType: 'STANDARD', dayType: 'WEEKEND', price: 95000 },
    ]);
    createPriceMock.mockRejectedValueOnce(
      new AppApiError('Giá vé cho loại phòng và loại ngày này đã tồn tại', 409, 'TICKET_PRICE_EXISTS'),
    );
    deletePriceMock.mockRejectedValueOnce(
      new AppApiError('Không thể xóa mức giá đã được sử dụng để xuất vé', 409, 'TICKET_PRICE_IN_USE'),
    );

    const { user } = renderPage();
    const standardWeekdayInput = await screen.findByLabelText(
      'Giá Phòng Thường (2D) - Ngày thường',
    );
    await user.clear(standardWeekdayInput);
    await user.type(standardWeekdayInput, '80000');

    await user.click(screen.getByRole('button', { name: 'Lưu bảng giá hàng loạt' }));
    await waitFor(() => {
      expect(bulkSaveMock).toHaveBeenCalledWith(
        expect.arrayContaining([
          { roomType: 'STANDARD', dayType: 'WEEKDAY', price: 80000 },
          { roomType: 'STANDARD', dayType: 'WEEKEND', price: 95000 },
        ]),
      );
    });

    // Kiểm tra thêm trùng cặp nhận 409 TICKET_PRICE_EXISTS.
    await user.click(screen.getByRole('button', { name: 'Thêm mức giá' }));
    const createDialog = screen.getByRole('dialog');
    await user.click(within(createDialog).getByRole('button', { name: 'Thêm mức giá' }));
    expect(
      await within(createDialog).findByText('Giá vé cho loại phòng và loại ngày này đã tồn tại'),
    ).toBeInTheDocument();
    await user.click(within(createDialog).getByRole('button', { name: 'Hủy' }));

    // Kiểm tra xóa mức giá đang sử dụng nhận 409 TICKET_PRICE_IN_USE.
    await user.click(
      screen.getByRole('button', { name: 'Xóa giá Phòng Thường (2D) Ngày thường' }),
    );
    const deleteDialog = screen.getByRole('dialog');
    await user.click(within(deleteDialog).getByRole('button', { name: 'Xóa mức giá' }));
    expect(
      await within(deleteDialog).findByText('Không thể xóa mức giá đã được sử dụng để xuất vé'),
    ).toBeInTheDocument();
  });

  it('lưu phụ thu và khung giờ, chặn hai khung trùng giờ', async () => {
    vi.mocked(priceRulesService.savePriceRules).mockResolvedValue(PRICE_RULES);
    fetchPricesMock.mockResolvedValue([]);
    const { user } = renderPage();
    const vip = await screen.findByLabelText('Ghế VIP cộng thêm');
    await user.clear(vip);
    await user.type(vip, '25000');
    // Ô giờ của khung thứ hai.
    const second = () => {
      const input = screen.getAllByLabelText('Từ').at(1);
      if (!input) throw new Error('Thiếu khung giờ thứ hai');
      return input;
    };
    fireEvent.change(second(), { target: { value: '00:00' } });
    await user.click(screen.getByRole('button', { name: 'Lưu phụ thu' }));
    expect(await screen.findByText('Giờ này đã có khung khác.')).toBeInTheDocument();
    expect(priceRulesService.savePriceRules).not.toHaveBeenCalled();

    fireEvent.change(second(), { target: { value: '18:00' } });
    await user.click(screen.getByRole('button', { name: 'Lưu phụ thu' }));
    await waitFor(() => expect(vi.mocked(priceRulesService.savePriceRules).mock.calls[0]?.[0]).toEqual({
      ...PRICE_RULES.settings,
      vipSeatSurcharge: 25_000,
      timeSlots: [{ startTime: '00:00', amount: -10_000 }, { startTime: '18:00', amount: 10_000 }],
    }));
  });

  it('xóa ngày lễ mà không mất phần phụ thu đang gõ', async () => {
    vi.mocked(priceRulesService.removeHoliday).mockResolvedValue(undefined);
    fetchPricesMock.mockResolvedValue([]);
    const { user } = renderPage();
    const vip = await screen.findByLabelText('Ghế VIP cộng thêm');
    await user.clear(vip);
    await user.type(vip, '15000');
    vi.mocked(priceRulesService.fetchPriceRules).mockResolvedValue({ ...PRICE_RULES, holidays: [] });
    await user.click(screen.getByRole('button', { name: 'Xóa ngày lễ Tết Dương lịch 01/01/2027' }));
    expect(await screen.findByText('Chưa có ngày lễ nào.')).toBeInTheDocument();
    expect(vip).toHaveValue('15000');
  });
});
