import { RotateCcw, Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import type {
  ConcessionFilterPatch,
  ConcessionListQuery,
} from '../types/adminConcessions.types';

// Props cho thanh bộ lọc danh sách bắp nước/combo.
interface AdminConcessionFiltersProps {
  query: ConcessionListQuery;
  onFilterChange: (patch: ConcessionFilterPatch) => void;
  onReset: () => void;
}

/** Thanh tìm kiếm và lọc sản phẩm bắp nước theo tên, tồn kho và trạng thái kinh doanh. */
export function AdminConcessionFilters({
  query,
  onFilterChange,
  onReset,
}: AdminConcessionFiltersProps) {
  const [searchText, setSearchText] = useState(query.search);

  // Đồng bộ ô tìm kiếm khi URL thay đổi (ví dụ bấm Back/Forward hoặc xóa bộ lọc).
  useEffect(() => {
    setSearchText(query.search);
  }, [query.search]);

  const hasActiveFilters = Boolean(
    query.search || query.inStockOnly || !query.includeInactive,
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onFilterChange({ search: searchText.trim() });
  };

  return (
    <section
      aria-label="Bộ lọc sản phẩm bắp nước"
      className="rounded-xl border border-app-border bg-app-surface p-4"
    >
      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
        <div className="min-w-[220px] flex-1">
          <Input
            label="Tìm sản phẩm bắp nước"
            placeholder="Nhập tên bắp, nước hoặc combo…"
            value={searchText}
            onChange={(event) => setSearchText(event.currentTarget.value)}
          />
        </div>

        <Button
          type="submit"
          variant="secondary"
          leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}
        >
          Tìm kiếm
        </Button>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            leftIcon={<RotateCcw className="h-4 w-4" strokeWidth={1.75} />}
            onClick={onReset}
          >
            Đặt lại
          </Button>
        )}
      </form>

      {/* Các công tắc lọc trạng thái tồn kho và kinh doanh */}
      <div className="mt-3 flex flex-wrap items-center gap-5 border-t border-app-border pt-3 text-sm text-app-secondary">
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={query.inStockOnly}
            onChange={(event) =>
              onFilterChange({ inStockOnly: event.currentTarget.checked })
            }
            className="h-4 w-4 rounded border-app-border-strong accent-brand"
          />
          <span>Chỉ hiện món còn tồn kho</span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={query.includeInactive}
            onChange={(event) =>
              onFilterChange({ includeInactive: event.currentTarget.checked })
            }
            className="h-4 w-4 rounded border-app-border-strong accent-brand"
          />
          <span>Hiển thị cả món đã ngừng bán</span>
        </label>
      </div>
    </section>
  );
}
