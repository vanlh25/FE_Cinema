import { RotateCcw, Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { EUserRole, EUserStatus } from '../../../core/types/auth.types';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import type { UserFilterPatch, UserListQuery } from '../types/adminUsers.types';

// Props cho thanh bộ lọc người dùng đồng bộ URL.
interface AdminUserFiltersProps {
  query: UserListQuery;
  onFilterChange: (patch: UserFilterPatch) => void;
  onReset: () => void;
}

/** Thanh tìm kiếm từ khóa và lọc theo vai trò / trạng thái tài khoản khớp GetUsersQueryDto. */
export function AdminUserFilters({
  query,
  onFilterChange,
  onReset,
}: AdminUserFiltersProps) {
  const [keywordText, setKeywordText] = useState(query.keyword);

  useEffect(() => {
    setKeywordText(query.keyword);
  }, [query.keyword]);

  const hasActiveFilters = Boolean(query.keyword || query.role || query.status);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onFilterChange({ keyword: keywordText.trim() });
  };

  const selectClassName =
    'h-10 w-full min-w-0 rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

  return (
    <section
      aria-label="Bộ lọc danh sách người dùng"
      className="rounded-xl border border-app-border bg-app-surface p-4"
    >
      <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <Input
            label="Tìm kiếm tài khoản"
            placeholder="Nhập họ tên, email hoặc số điện thoại…"
            value={keywordText}
            onChange={(event) => setKeywordText(event.currentTarget.value)}
          />
        </div>

        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-app-text">
          <span>Vai trò</span>
          <select
            aria-label="Lọc theo vai trò"
            value={query.role}
            onChange={(event) =>
              onFilterChange({ role: event.currentTarget.value as EUserRole | '' })
            }
            className={selectClassName}
          >
            <option value="">Tất cả vai trò</option>
            <option value={EUserRole.ADMIN}>Quản trị viên</option>
            <option value={EUserRole.STAFF}>Nhân viên</option>
            <option value={EUserRole.CUSTOMER}>Khách hàng</option>
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-app-text">
          <span>Trạng thái</span>
          <select
            aria-label="Lọc theo trạng thái tài khoản"
            value={query.status}
            onChange={(event) =>
              onFilterChange({ status: event.currentTarget.value as EUserStatus | '' })
            }
            className={selectClassName}
          >
            <option value="">Tất cả trạng thái</option>
            <option value={EUserStatus.ACTIVE}>Đang hoạt động</option>
            <option value={EUserStatus.BLOCKED}>Đã khóa</option>
          </select>
        </label>

        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-4">
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}
          >
            Tìm kiếm
          </Button>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw className="h-4 w-4" strokeWidth={1.75} />}
              onClick={onReset}
            >
              Xóa bộ lọc
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}
