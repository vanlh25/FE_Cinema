import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../../app/router';
import {
  AuthContext,
  type IAuthContextValue,
} from '../../../core/auth/authContextInstance';
import { EUserRole, EUserStatus, type IAuthUser } from '../../../core/types/auth.types';
import * as concessionsService from '../services/adminConcessionsService';

vi.mock('../services/adminConcessionsService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/adminConcessionsService')>();
  return {
    ...actual,
    fetchAdminConcessions: vi.fn(),
    createAdminConcession: vi.fn(),
    updateAdminConcession: vi.fn(),
    deleteAdminConcession: vi.fn(),
  };
});

const fetchConcessionsMock = vi.mocked(concessionsService.fetchAdminConcessions);
const createConcessionMock = vi.mocked(concessionsService.createAdminConcession);
const updateConcessionMock = vi.mocked(concessionsService.updateAdminConcession);
const deleteConcessionMock = vi.mocked(concessionsService.deleteAdminConcession);

const ADMIN_USER: IAuthUser = {
  id: 1,
  email: 'admin@cinepulse.test',
  fullName: 'Quản Trị Viên',
  role: EUserRole.ADMIN,
  phone: '0901234567',
  status: EUserStatus.ACTIVE,
  loyaltyPoints: 0,
};

function UrlProbe() {
  const { pathname, search } = useLocation();
  return <output aria-label="URL hiện tại">{pathname + search}</output>;
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const authValue: IAuthContextValue = {
    user: ADMIN_USER,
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
        <MemoryRouter initialEntries={['/admin/concessions']}>
          <AppRouter />
          <UrlProbe />
        </MemoryRouter>
      </AuthContext>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup() };
}

describe('AdminConcessionsPage (P6.08)', () => {
  beforeEach(() => {
    fetchConcessionsMock.mockReset();
    createConcessionMock.mockReset();
    updateConcessionMock.mockReset();
    deleteConcessionMock.mockReset();

    fetchConcessionsMock.mockResolvedValue({
      products: [
        {
          id: 7,
          name: 'Combo Bắp Phô Mai',
          description: '1 bắp lớn + 2 nước ngọt',
          imageUrl: null,
          price: 89000,
          stockQuantity: 0,
          isActive: true,
        },
      ],
      pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
    });
  });

  it('hiển thị tồn kho 0, đồng bộ lọc URL, tạo sản phẩm và hiển thị thông điệp ngừng bán mềm khi xóa', async () => {
    createConcessionMock.mockResolvedValueOnce({
      id: 8,
      name: 'Nước Suối',
      description: null,
      imageUrl: null,
      price: 20000,
      stockQuantity: 0,
      isActive: true,
    });
    updateConcessionMock.mockResolvedValueOnce({
      id: 7,
      name: 'Combo Bắp Phô Mai',
      description: '1 bắp lớn + 2 nước ngọt',
      imageUrl: null,
      price: 89000,
      stockQuantity: 0,
      isActive: false,
    });
    deleteConcessionMock.mockResolvedValueOnce(
      'Sản phẩm đã có trong lịch sử đơn hàng nên đã được chuyển sang ngừng kinh doanh',
    );

    const { user } = renderPage();
    expect(await screen.findByText('Combo Bắp Phô Mai')).toBeInTheDocument();
    expect(screen.getByText('Hết hàng')).toBeInTheDocument();

    // Lọc chỉ còn hàng đồng bộ lên URL.
    await user.click(screen.getByLabelText('Chỉ hiện món còn tồn kho'));
    await waitFor(() => {
      expect(screen.getByLabelText('URL hiện tại')).toHaveTextContent('inStockOnly=true');
    });

    // Thêm sản phẩm với tồn kho = 0 hợp lệ.
    await user.click(screen.getByRole('button', { name: 'Thêm sản phẩm' }));
    const formDialog = screen.getByRole('dialog');
    await user.type(within(formDialog).getByLabelText('Tên sản phẩm / Combo'), 'Nước Suối');
    const stockInput = within(formDialog).getByLabelText('Số lượng tồn kho');
    await user.clear(stockInput);
    await user.type(stockInput, '0');
    await user.click(within(formDialog).getByRole('button', { name: 'Thêm sản phẩm' }));
    await waitFor(() => {
      expect(createConcessionMock).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Nước Suối', stockQuantity: '0' }),
      );
    });

    // Bật/tắt trạng thái kinh doanh trực tiếp.
    await user.click(screen.getByRole('button', { name: 'Ngừng bán' }));
    await waitFor(() => {
      expect(updateConcessionMock).toHaveBeenCalledWith(7, { isActive: false });
    });

    // Xóa sản phẩm đã có đơn -> hiển thị thông điệp ngừng kinh doanh mềm từ BE.
    await user.click(screen.getByRole('button', { name: 'Xóa Combo Bắp Phô Mai' }));
    const deleteDialog = screen.getByRole('dialog');
    await user.click(within(deleteDialog).getByRole('button', { name: 'Xác nhận xóa' }));
    expect(
      await screen.findByText(
        'Sản phẩm đã có trong lịch sử đơn hàng nên đã được chuyển sang ngừng kinh doanh',
      ),
    ).toBeInTheDocument();
  });
});
