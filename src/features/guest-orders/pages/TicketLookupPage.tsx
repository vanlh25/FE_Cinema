import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { ScheduleChoicePanel } from '../../booking/components/ScheduleChoicePanel';
import { GuestOrderView } from '../components/GuestOrderView';
import { chooseGuestSchedule, lookupGuestOrder, resendGuestTickets, type GuestOrderCredentials } from '../services/guestOrdersApi';

// Phải có cả hai thông tin mới gửi yêu cầu.
const lookupSchema = z.object({
  bookingCode: z.string().trim().min(1, 'Vui lòng nhập mã đơn.').max(50, 'Mã đơn không hợp lệ.'),
  contact: z.string().trim().min(1, 'Vui lòng nhập email hoặc số điện thoại.').max(255, 'Thông tin quá dài.'),
});

/** Khách mua vé không đăng nhập mở lại vé bằng mã đơn và thông tin liên hệ. */
export default function TicketLookupPage() {
  // Đường dẫn trong email chỉ mang mã đơn, khách vẫn phải tự nhập email hoặc số điện thoại
  const [params] = useSearchParams();
  // Nhớ thông tin vừa mở được để chọn giữ vé hay hoàn tiền, chỉ trong bộ nhớ của trang
  const [credentials, setCredentials] = useState<GuestOrderCredentials>();
  const { register, handleSubmit, formState: { errors } } = useForm<GuestOrderCredentials>({
    resolver: zodResolver(lookupSchema),
    defaultValues: { bookingCode: params.get('code')?.slice(0, 50) ?? '', contact: '' },
  });
  const lookup = useMutation({
    mutationFn: lookupGuestOrder,
    onSuccess: (_order, values) => setCredentials(values),
  });
  const order = lookup.data;
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 pb-14 pt-8 sm:px-6 sm:pt-12">
      <header>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Tra cứu vé</h1>
        <p className="mt-3 text-app-secondary">
          Dành cho vé mua khi không đăng nhập. Nếu bạn mua bằng tài khoản, hãy xem trong <Link to="/account/tickets" className="font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">Vé của tôi</Link>.
        </p>
      </header>
      <form noValidate onSubmit={handleSubmit((values) => lookup.mutate(values))} className="grid items-start gap-4 rounded-xl border border-app-border bg-app-surface p-5 sm:grid-cols-2">
        <Input label="Mã đơn" autoCapitalize="characters" spellCheck={false} maxLength={50} required placeholder="Ví dụ: BK-…" error={errors.bookingCode?.message} {...register('bookingCode')} />
        <Input label="Email hoặc số điện thoại đã đặt" autoCapitalize="none" maxLength={255} required error={errors.contact?.message} {...register('contact')} />
        <div className="space-y-3 sm:col-span-2">
          {lookup.isError && <p role="alert" className="rounded-lg bg-surface-danger-bg p-3 text-sm text-surface-danger-text">{lookup.error.message}</p>}
          <Button type="submit" isLoading={lookup.isPending}>Xem vé</Button>
        </div>
      </form>
      {order && credentials && !lookup.isError && (
        <GuestOrderView key={order.bookingCode} order={order} onResend={() => resendGuestTickets(credentials)}>
          <ScheduleChoicePanel
            bookingId={order.bookingId}
            change={order.scheduleChange}
            isPaid={order.status === 'PAID'}
            submitChoice={async (action) => {
              await chooseGuestSchedule(credentials, action);
              // Đọc lại đơn để hiện đúng vé và khoản hoàn sau khi chọn
              await lookup.mutateAsync(credentials);
            }}
          />
        </GuestOrderView>
      )}
    </div>
  );
}
