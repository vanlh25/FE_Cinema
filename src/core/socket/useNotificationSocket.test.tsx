import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { AuthContext } from '../auth/authContextInstance';
import { EUserRole, EUserStatus } from '../types/auth.types';
import { useNotificationSocket } from './useNotificationSocket';

// Kiểm soát sự kiện ở biên socket, không giả lập logic hook.
const fixture = vi.hoisted(() => {
  const listeners = new Map<string, (payload: unknown) => void>();
  const socket = {
    connected: true,
    on: vi.fn((event: string, listener: (payload: unknown) => void) => listeners.set(event, listener)),
    off: vi.fn((event: string) => listeners.delete(event)),
    emit: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
  };
  return { listeners, socket };
});
vi.mock('./socketClient', () => ({ createNotificationSocket: () => fixture.socket }));

/** Cấp phiên độc lập cho ca kiểm tra cửa sổ reconnect và cleanup. */
function SignedIn({ children }: { children: ReactNode }) {
  return (
    <AuthContext.Provider value={{
      user: { id: 9, fullName: 'QA', email: 'realtime@example.test', phone: null, loyaltyPoints: 0, role: EUserRole.CUSTOMER, status: EUserStatus.ACTIVE },
      isAuthenticated: true, isInitializing: false, setSession: vi.fn(), updateProfileIdentity: vi.fn(),
      clearSession: vi.fn(), logout: vi.fn(), refreshSession: vi.fn(),
    }}>
      {children}
    </AuthContext.Provider>
  );
}

it('chỉ đồng bộ sau ACK đúng tài khoản, rồi rời room và dọn listener khi unmount', async () => {
  const onJoined = vi.fn();
  const onNotification = vi.fn();
  const hook = renderHook(() => useNotificationSocket({ onJoined, onNotification }), { wrapper: SignedIn });
  await waitFor(() => expect(fixture.socket.connect).toHaveBeenCalledTimes(1));
  expect(hook.result.current.isConnected).toBe(false);
  expect(fixture.socket.emit).not.toHaveBeenCalled();
  act(() => {
    fixture.listeners.get('joined')?.({ userId: 10 });
    fixture.listeners.get('new-notification')?.({ id: 1, userId: 10 });
  });
  expect(onJoined).not.toHaveBeenCalled();
  expect(onNotification).not.toHaveBeenCalled();
  act(() => {
    fixture.listeners.get('joined')?.({ userId: 9 });
    fixture.listeners.get('new-notification')?.({ id: 2, userId: 9 });
    fixture.listeners.get('disconnect')?.('transport close');
    fixture.listeners.get('joined')?.({ userId: 9 });
  });
  expect(onNotification).toHaveBeenCalledTimes(1);
  expect(onJoined).toHaveBeenCalledTimes(2);
  hook.unmount();
  expect(fixture.socket.emit).toHaveBeenCalledWith('leave-notification');
  expect(fixture.socket.disconnect).toHaveBeenCalledTimes(1);
  expect(fixture.listeners.size).toBe(0);
});
