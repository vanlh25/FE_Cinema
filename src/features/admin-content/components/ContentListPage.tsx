import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PagerBar } from '../../../shared/components/PagerBar';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { fetchAdminPage, patchSearchParams } from '../../../shared/utils/adminPage';
import { parsePublicId } from '../../../shared/utils/publicSchedule';
import { contentKey, type ContentKind } from '../services/adminContentApi';
import { DeleteContentModal } from './DeleteContentModal';

interface ContentListPageProps<T> {
  kind: ContentKind;
  // Đường dẫn danh sách của quản lý.
  path: string;
  title: string;
  addLabel: string;
  unit: string;
  emptyTitle: string;
  emptyDescription: string;
  // Phần thông tin của một dòng, nút Sửa và Xóa do trang chung vẽ.
  renderItem: (item: T) => ReactNode;
  renderForm: (item: T | null, onClose: () => void) => ReactNode;
}

/** Khung danh sách dùng chung cho banner và tin tức: tải, phân trang, thêm, sửa, xóa. */
export function ContentListPage<T extends { id: number; title: string }>({
  kind, path, title, addLabel, unit, emptyTitle, emptyDescription, renderItem, renderForm,
}: ContentListPageProps<T>) {
  const [params, setParams] = useSearchParams();
  const page = parsePublicId(params.get('page')) ?? 1;
  // Đang mở form: 'new' là thêm mới, có mục là sửa.
  const [editing, setEditing] = useState<T | 'new' | null>(null);
  const [deleting, setDeleting] = useState<T | null>(null);
  const list = useQuery({ queryKey: [...contentKey(kind), page], queryFn: ({ signal }) => fetchAdminPage<T>(path, { page, pageSize: 10 }, signal) });
  const addButton = <Button leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />} onClick={() => setEditing('new')}>{addLabel}</Button>;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {addButton}
      </div>
      {list.isPending ? <SkeletonBlock className="h-72 w-full rounded-xl" /> : list.isError ? (
        <ErrorState title="Không tải được danh sách" message={list.error.message} onRetry={() => void list.refetch()} />
      ) : list.data.pagination.totalItems === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-app-border bg-app-surface">
          <ul className="divide-y divide-app-border">
            {list.data.items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0 flex-1 basis-64">{renderItem(item)}</div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" aria-label={'Sửa ' + item.title} onClick={() => setEditing(item)}>Sửa</Button>
                  <Button size="sm" variant="ghost" aria-label={'Xóa ' + item.title} onClick={() => setDeleting(item)}>Xóa</Button>
                </div>
              </li>
            ))}
          </ul>
          <PagerBar pagination={list.data.pagination} unit={unit} onPageChange={(next) => setParams(patchSearchParams(params, { page: String(next) }))} />
        </div>
      )}
      {editing && renderForm(editing === 'new' ? null : editing, () => setEditing(null))}
      {deleting && <DeleteContentModal kind={kind} item={deleting} onClose={() => setDeleting(null)} />}
    </div>
  );
}
