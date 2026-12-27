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
import { httpClient } from '../../../core/api/httpClient';
import type { AdminUserRecord } from '../types/adminUsers.types';
import * as usersService from '../services/adminUsersService';

vi.mock('../services/adminUsersService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/adminUsersService')>();
  return {
    ...actual,
    fetchAdminUsers: vi.fn(),
    updateAdminUserStatus: vi.fn(),
    updateAdminUserRole: vi.fn(),
    createStaff: vi.fn(),
  };
});

const fetchUsersMock = vi.mocked(usersService.fetchAdminUsers);
const updateStatusMock = vi.mocked(usersService.updateAdminUserStatus);
const updateRoleMock = vi.mocked(usersService.updateAdminUserRole);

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
  const { pathname, search } = useLocation();
  return <output aria-label="URL hiện tại">{pathname + search}</output>;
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
        <MemoryRouter initialEntries={['/admin/users']}>
          <AppRouter />
          <UrlProbe />
        </MemoryRouter>
      </AuthContext>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup() };
}

describe('AdminUsersPage (P6.11)', () => {
  beforeEach(() => {
    fetchUsersMock.mockReset();
    updateStatusMock.mockReset();
    updateRoleMock.mockReset();

    fetchUsersMock.mockResolvedValue({
      users: [
        {
          id: 1,
          fullName: 'Quản Trị Viên',
          email: 'admin@cinepulse.test',
          phone: '0901234567',
          gender: null,
          dateOfBirth: null,
          role: EUserRole.ADMIN,
          status: EUserStatus.ACTIVE,
          loyaltyPoints: 0,
          createdAt: '2026-01-01T08:00:00+07:00',
        },
        {
          id: 9,
          fullName: 'Trần Minh Nhân Viên',
          email: 'staff9@cinepulse.test',
          phone: '0988777666',
          gender: null,
          dateOfBirth: null,
          role: EUserRole.STAFF,
          status: EUserStatus.ACTIVE,
          loyaltyPoints: 2500,
          createdAt: '2026-02-01T08:00:00+07:00',
        },
      ],
      pagination: { page: 1, pageSize: 10, totalItems: 2, totalPages: 1 },
    });
  });

  it('chặn nhân viên không phải ADMIN truy cập /admin/users', async () => {
    renderPage(STAFF_USER);
    await waitFor(() => {
      expect(screen.getByLabelText('URL hiện tại')).toHaveTextContent('/403');
    });
  });

  it('lọc đồng bộ URL, chặn tự khóa tài khoản đang đăng nhập và khóa tài khoản khác có xác nhận', async () => {
    updateStatusMock.mockResolvedValueOnce({
      id: 9,
      fullName: 'Trần Minh Nhân Viên',
      email: 'staff9@cinepulse.test',
      phone: '0988777666',
      gender: null,
      dateOfBirth: null,
      role: EUserRole.STAFF,
      status: EUserStatus.BLOCKED,
      loyaltyPoints: 2500,
      createdAt: '2026-02-01T08:00:00+07:00',
    });

    const { user } = renderPage();
    expect(await screen.findByText('Trần Minh Nhân Viên')).toBeInTheDocument();

    // Tài khoản chính mình hiển thị "Không thể tự khóa" và chỉ có 1 nút Khóa cho user #9.
    expect(screen.getByText('Không thể tự khóa')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Khóa tài khoản' })).toHaveLength(1);

    // Lọc vai trò STAFF đồng bộ lên URL.
    await user.selectOptions(screen.getByLabelText('Lọc theo vai trò'), EUserRole.STAFF);
    await waitFor(() => {
      expect(screen.getByLabelText('URL hiện tại')).toHaveTextContent('role=STAFF');
    });

    // Khóa tài khoản user #9 qua modal xác nhận.
    await user.click(screen.getByRole('button', { name: 'Khóa tài khoản' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Khóa tài khoản' }));

    await waitFor(() => {
      expect(updateStatusMock).toHaveBeenCalledWith(9, EUserStatus.BLOCKED);
    });
    expect(
      await screen.findByText(/Đã khóa tài khoản "Trần Minh Nhân Viên"/),
    ).toBeInTheDocument();
  });

  it('thêm nhân viên phải chọn rạp và báo rõ khi email mời chưa gửi được', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue({ data: { success: true, data: [{ id: 4, name: 'Rạp A', status: 'ACTIVE' }] } });
    vi.mocked(usersService.createStaff).mockResolvedValue({
      user: { id: 9, fullName: 'Nhân Viên Mới' } as AdminUserRecord,
      isInviteSent: false,
    });
    const { user } = renderPage();
    await user.click(await screen.findByRole('button', { name: 'Thêm nhân viên' }));
    await user.type(screen.getByLabelText('Họ và tên'), 'Nhân Viên Mới');
    await user.type(screen.getByLabelText('Email'), 'nv@example.test');
    await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
    expect(await screen.findByText('Chọn rạp phụ trách.')).toBeInTheDocument();
    expect(usersService.createStaff).not.toHaveBeenCalled();
    // Bảng phía sau cũng có ô chọn rạp nên chỉ tìm trong hộp thoại.
    await within(screen.getByRole('dialog')).findByRole('option', { name: 'Rạp A' });
    await user.selectOptions(screen.getByLabelText('Rạp phụ trách'), '4');
    await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
    expect(await screen.findByText(/chưa gửi được email/)).toBeInTheDocument();
    expect(vi.mocked(usersService.createStaff).mock.calls[0]?.[0]).toMatchObject({ email: 'nv@example.test', cinemaId: '4' });
  });

  it('cho phép ADMIN chuyển vai trò STAFF về CUSTOMER qua modal xác nhận và không hiện nút đổi vai trò cho ADMIN', async () => {
    updateRoleMock.mockResolvedValueOnce({
      id: 9,
      fullName: 'Trần Minh Nhân Viên',
      email: 'staff9@cinepulse.test',
      phone: '0988777666',
      gender: null,
      dateOfBirth: null,
      role: EUserRole.CUSTOMER,
      status: EUserStatus.ACTIVE,
      loyaltyPoints: 2500,
      createdAt: '2026-02-01T08:00:00+07:00',
    });

    const { user } = renderPage();
    expect(await screen.findByText('Trần Minh Nhân Viên')).toBeInTheDocument();

    // Chỉ tài khoản không phải ADMIN (#9) mới có nút đổi vai trò.
    const roleButtons = screen.getAllByRole('button', { name: 'Về khách hàng' });
    expect(roleButtons).toHaveLength(1);

    await user.click(roleButtons[0]!);
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận đổi vai trò' }));

    await waitFor(() => {
      expect(updateRoleMock).toHaveBeenCalledWith(9, EUserRole.CUSTOMER);
    });
    expect(
      await screen.findByText(/Đã chuyển "Trần Minh Nhân Viên" về vai trò Khách hàng/),
    ).toBeInTheDocument();
  });
});
