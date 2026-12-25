import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '../../shared/components/Button';
import { Input } from '../../shared/components/Input';
import { searchCustomers, type PosCustomer } from './posApi';

interface PosCustomerPickerProps {
  customer: PosCustomer | null;
  isDisabled: boolean;
  onChange: (customer: PosCustomer | null) => void;
}

/** Tìm tài khoản khách theo email hoặc số điện thoại; để trống là khách vãng lai. */
export function PosCustomerPicker({ customer, isDisabled, onChange }: PosCustomerPickerProps) {
  const [keyword, setKeyword] = useState('');
  const search = useMutation({ mutationFn: searchCustomers });

  // Đã chọn khách thì chỉ còn thông tin và nút bỏ chọn.
  if (customer) {
    return (
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-app-border bg-app-surface p-5">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Khách hàng</h2>
          <p className="mt-1 break-words text-sm">{customer.fullName} · {customer.loyaltyPoints.toLocaleString('vi-VN')} điểm</p>
        </div>
        <Button variant="outline" size="sm" disabled={isDisabled} onClick={() => onChange(null)}>Bỏ chọn</Button>
      </section>
    );
  }
  return (
    <section className="space-y-3 rounded-xl border border-app-border bg-app-surface p-5">
      <h2 className="text-lg font-semibold">Khách hàng</h2>
      <p className="text-sm text-app-secondary">Bỏ qua nếu khách không có tài khoản.</p>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (keyword.trim() && !search.isPending) search.mutate(keyword.trim());
        }}
      >
        <Input label="Email hoặc số điện thoại" containerClassName="min-w-0 flex-1" value={keyword} disabled={isDisabled} onChange={(event) => setKeyword(event.target.value)} />
        <Button type="submit" variant="outline" disabled={isDisabled || !keyword.trim()} isLoading={search.isPending}>Tìm khách</Button>
      </form>
      {search.isError && <p role="alert" className="text-sm text-surface-danger-text">{search.error.message}</p>}
      {search.data?.length === 0 && <p role="status" className="text-sm">Không tìm thấy khách hàng.</p>}
      {/* Nhiều khách có thể khớp một phần số điện thoại nên phải bấm chọn đúng người. */}
      {search.data?.map((item) => (
        <button
          key={item.id}
          type="button"
          disabled={isDisabled}
          onClick={() => onChange(item)}
          className="block w-full rounded-lg border border-app-border p-3 text-left text-sm hover:bg-app-subtle focus-visible:outline-brand"
        >
          {item.fullName} · {item.email}
        </button>
      ))}
    </section>
  );
}
