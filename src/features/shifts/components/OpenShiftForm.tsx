import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../../../core/auth/useAuth';
import { EUserRole } from '../../../core/types/auth.types';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { formatMoneyInput, parseMoneyInput } from '../../../shared/utils/moneyInput';
import { fetchScheduleCinemas } from '../../showtimes/services/showtimesService';
import { SHIFTS_QUERY_KEY } from '../hooks/useCurrentShift';
import { openShift } from '../services/shiftsApi';

/** Mở ca: đếm tiền lẻ trong ngăn kéo trước khi bán vé đầu tiên. */
export function OpenShiftForm() {
  const { user } = useAuth();
  const client = useQueryClient();
  // Nhân viên luôn mở ca ở rạp mình, chỉ quản lý phải chọn rạp.
  const isAdmin = user?.role === EUserRole.ADMIN;
  // Giữ chuỗi đang gõ để ô nhập trống được.
  const [cash, setCash] = useState('');
  const [cinemaId, setCinemaId] = useState('');
  // Lỗi kiểm tra tại chỗ, lỗi máy chủ nằm ở mutation.
  const [error, setError] = useState('');
  const cinemas = useQuery({ queryKey: ['schedule-cinemas'], queryFn: ({ signal }) => fetchScheduleCinemas(signal), enabled: isAdmin });
  const open = useMutation({
    mutationFn: openShift,
    // Tải lại cả khi lỗi, vì ca có thể đã được mở ở máy khác.
    onSettled: () => client.invalidateQueries({ queryKey: SHIFTS_QUERY_KEY }),
  });

  function submit(event: FormEvent) {
    // Không để trình duyệt tải lại trang.
    event.preventDefault();
    const openingCash = parseMoneyInput(cash);
    if (openingCash === null) {
      setError('Nhập số tiền trong ngăn kéo, không có thì nhập 0.');
      return;
    }
    if (isAdmin && !cinemaId) {
      setError('Vui lòng chọn rạp.');
      return;
    }
    setError('');
    open.mutate({ openingCash, ...(isAdmin && { cinemaId: Number(cinemaId) }) });
  }

  // Tài khoản chưa có rạp thì máy chủ cũng từ chối, báo trước cho rõ.
  if (!isAdmin && !user?.cinemaId) return <p role="alert">Bạn chưa được phân công rạp, vui lòng liên hệ quản lý.</p>;
  return (
    <form noValidate onSubmit={submit} className="max-w-md space-y-4 rounded-xl border border-app-border bg-app-surface p-5">
      <div>
        <h2 className="text-lg font-semibold">Mở ca bán vé</h2>
        <p className="mt-1 text-sm text-app-secondary">Đếm tiền lẻ trong ngăn kéo trước khi bán vé đầu tiên.</p>
      </div>
      {isAdmin && (
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Rạp
          <select value={cinemaId} onChange={(event) => setCinemaId(event.target.value)} className="min-h-11 w-full rounded-lg border border-app-border-strong bg-app-surface px-3 focus-visible:outline-brand">
            <option value="">{cinemas.isError ? 'Không tải được danh sách rạp' : 'Chọn rạp'}</option>
            {cinemas.data?.map((cinema) => <option key={cinema.id} value={cinema.id}>{cinema.name}</option>)}
          </select>
        </label>
      )}
      <Input label="Tiền đầu ca (đ)" inputMode="numeric" value={cash} onChange={(event) => setCash(formatMoneyInput(event.target.value))} />
      {(error || open.isError) && <p role="alert" className="text-sm text-surface-danger-text">{error || open.error?.message}</p>}
      <Button type="submit" isLoading={open.isPending}>Mở ca</Button>
    </form>
  );
}
