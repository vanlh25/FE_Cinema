import { RotateCcw, Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import type { CinemaFilterPatch, CinemaListQuery } from '../types/adminCinemas.types';

// Props cho thanh lọc danh sách rạp chiếu theo các trường BE hỗ trợ.
interface AdminCinemaFiltersProps {
  query: CinemaListQuery;
  onChange: (patch: CinemaFilterPatch) => void;
  onClear: () => void;
}

/**
 * Thanh tìm kiếm rạp theo đúng 4 tham số lọc mà GetCinemasQueryDto hỗ trợ
 * (tên rạp, địa chỉ, số điện thoại, email).
 */
export function AdminCinemaFilters({
  query,
  onChange,
  onClear,
}: AdminCinemaFiltersProps) {
  const [nameDraft, setNameDraft] = useState(query.name);
  const [addressDraft, setAddressDraft] = useState(query.address);
  const [phoneDraft, setPhoneDraft] = useState(query.phone);
  const [emailDraft, setEmailDraft] = useState(query.email);

  // Đồng bộ lại các ô nhập khi URL thay đổi (Back/Forward hoặc Xóa lọc).
  useEffect(() => {
    setNameDraft(query.name);
    setAddressDraft(query.address);
    setPhoneDraft(query.phone);
    setEmailDraft(query.email);
  }, [query.name, query.address, query.phone, query.email]);

  const hasFilters = Boolean(query.name || query.address || query.phone || query.email);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onChange({
      name: nameDraft.trim(),
      address: addressDraft.trim(),
      phone: phoneDraft.trim(),
      email: emailDraft.trim(),
    });
  };

  return (
    <form
      aria-label="Lọc danh sách rạp chiếu"
      onSubmit={handleSubmit}
      className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4 shadow-app-card"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          type="search"
          label="Tên rạp"
          placeholder="Ví dụ: CinePulse Quận 1…"
          maxLength={120}
          className="h-10"
          leadingSlot={<Search className="h-4 w-4" strokeWidth={1.75} />}
          value={nameDraft}
          onChange={(event) => setNameDraft(event.currentTarget.value)}
        />
        <Input
          type="search"
          label="Địa chỉ"
          placeholder="Đường, quận, thành phố…"
          maxLength={255}
          className="h-10"
          value={addressDraft}
          onChange={(event) => setAddressDraft(event.currentTarget.value)}
        />
        <Input
          type="search"
          label="Số điện thoại"
          placeholder="Ví dụ: 090…"
          maxLength={20}
          className="h-10"
          value={phoneDraft}
          onChange={(event) => setPhoneDraft(event.currentTarget.value)}
        />
        <Input
          type="search"
          label="Email"
          placeholder="cinema@…"
          maxLength={120}
          spellCheck={false}
          className="h-10"
          value={emailDraft}
          onChange={(event) => setEmailDraft(event.currentTarget.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-app-border pt-3">
        <Button type="submit" size="sm">
          Tìm rạp
        </Button>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setNameDraft('');
              setAddressDraft('');
              setPhoneDraft('');
              setEmailDraft('');
              onClear();
            }}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />}
          >
            Xóa bộ lọc
          </Button>
        )}
      </div>
    </form>
  );
}
