import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../../../shared/components/Button';
import { ImageFileField } from '../../../shared/components/ImageFileField';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { contentKey, saveContent, type AdminBanner } from '../services/adminContentApi';

// Khớp quy tắc của máy chủ: trang trong web hoặc địa chỉ https.
const SAFE_LINK = /^(\/(?![/\\])|https:\/\/)\S*$/;
const schema = z.object({
  title: z.string().trim().min(1, 'Nhập tiêu đề.').max(150, 'Tiêu đề tối đa 150 ký tự.'),
  linkUrl: z.string().trim().max(500, 'Đường dẫn tối đa 500 ký tự.').refine((value) => !value || SAFE_LINK.test(value), 'Bắt đầu bằng / hoặc https://'),
  sortOrder: z.string().trim().regex(/^\d{1,3}$/, 'Nhập số từ 0 đến 999.'),
  startDate: z.string(),
  endDate: z.string(),
  isActive: z.boolean(),
}).refine((value) => !value.startDate || !value.endDate || value.endDate >= value.startDate, { path: ['endDate'], message: 'Ngày kết thúc không được trước ngày bắt đầu.' });

/** Thêm hoặc sửa một banner trang chủ. */
export function BannerFormModal({ banner, onClose }: { banner: AdminBanner | null; onClose: () => void }) {
  const client = useQueryClient();
  // Ảnh vừa chọn, chỉ tải lên khi bấm lưu.
  const [file, setFile] = useState<File | null>(null);
  const [imageError, setImageError] = useState('');
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      title: banner?.title ?? '',
      linkUrl: banner?.linkUrl ?? '',
      sortOrder: String(banner?.sortOrder ?? 0),
      startDate: banner?.startDate?.slice(0, 10) ?? '',
      endDate: banner?.endDate?.slice(0, 10) ?? '',
      isActive: banner?.isActive ?? true,
    },
  });
  const save = useMutation({
    mutationFn: saveContent,
    onSuccess: async () => {
      // Trang chủ cũng phải lấy lại banner mới.
      await Promise.all([client.invalidateQueries({ queryKey: contentKey('banners') }), client.invalidateQueries({ queryKey: ['home-banners'] })]);
      onClose();
    },
  });
  const close = () => { if (!save.isPending) onClose(); };
  const submit = handleSubmit((values) => {
    // Banner bắt buộc có ảnh, khác với bài viết.
    if (!file && !banner) return setImageError('Chọn ảnh cho banner.');
    save.mutate({
      kind: 'banners',
      id: banner?.id ?? null,
      imageField: 'imageUrl',
      file,
      values: { ...values, sortOrder: Number(values.sortOrder), imageUrl: banner?.imageUrl },
    });
  });
  return (
    <Modal isOpen onClose={close} size="md" shouldCloseOnBackdrop={false}>
      <Modal.Header title={banner ? 'Sửa banner' : 'Thêm banner'} />
      <form noValidate onSubmit={(event) => void submit(event)} className="flex min-h-0 flex-1 flex-col">
        <Modal.Body className="space-y-4">
          <ImageFileField
            label="Ảnh (tỷ lệ 3:1, nên rộng từ 1200 điểm ảnh)"
            file={file}
            onChange={(next) => { setFile(next); setImageError(''); }}
            renderPreview={(url) => (url ?? banner?.imageUrl)
              ? <img src={url ?? banner?.imageUrl} alt="Ảnh banner" className="aspect-[3/1] w-full object-cover" />
              : <div className="flex aspect-[3/1] items-center justify-center bg-app-subtle text-app-muted">Chưa chọn ảnh</div>}
          />
          {imageError && <p role="alert" className="text-xs font-medium text-surface-danger-text">{imageError}</p>}
          <Input label="Tiêu đề" required maxLength={150} disabled={save.isPending} error={errors.title?.message} helperText="Được đọc lên cho người không nhìn thấy ảnh." {...register('title')} />
          <Input label="Đường dẫn khi bấm" placeholder="/promotions" maxLength={500} disabled={save.isPending} error={errors.linkUrl?.message} {...register('linkUrl')} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Từ ngày" type="date" disabled={save.isPending} error={errors.startDate?.message} {...register('startDate')} />
            <Input label="Đến ngày" type="date" disabled={save.isPending} error={errors.endDate?.message} {...register('endDate')} />
            <Input label="Thứ tự" inputMode="numeric" maxLength={3} disabled={save.isPending} error={errors.sortOrder?.message} helperText="Số nhỏ đứng trước" {...register('sortOrder')} />
          </div>
          <label className="flex min-h-11 items-center gap-2 font-medium text-app-text">
            <input type="checkbox" disabled={save.isPending} className="h-4 w-4 accent-brand" {...register('isActive')} /> Hiển thị ở trang chủ
          </label>
          {save.isError && <p role="alert" className="text-surface-danger-text">{save.error.message}</p>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline" disabled={save.isPending} onClick={close}>Hủy</Button>
          <Button type="submit" isLoading={save.isPending}>Lưu</Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
