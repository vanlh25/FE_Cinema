import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../../../shared/components/Button';
import { ImageFileField } from '../../../shared/components/ImageFileField';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { contentKey, saveContent, type AdminNewsPost } from '../services/adminContentApi';

// Giới hạn khớp SaveNewsDto của máy chủ.
const schema = z.object({
  title: z.string().trim().min(1, 'Nhập tiêu đề.').max(200, 'Tiêu đề tối đa 200 ký tự.'),
  summary: z.string().trim().min(1, 'Nhập tóm tắt.').max(400, 'Tóm tắt tối đa 400 ký tự.'),
  content: z.string().trim().min(1, 'Nhập nội dung.').max(20_000, 'Nội dung tối đa 20.000 ký tự.'),
  isPublished: z.boolean(),
});
const areaClass = 'w-full rounded-lg border border-app-border-strong bg-app-surface p-3 text-sm font-normal text-app-text focus-visible:outline-brand';

/** Thêm hoặc sửa một bài tin; chưa chọn đăng thì là bản nháp. */
export function NewsFormModal({ post, onClose }: { post: AdminNewsPost | null; onClose: () => void }) {
  const client = useQueryClient();
  // Ảnh bìa vừa chọn, chỉ tải lên khi bấm lưu.
  const [file, setFile] = useState<File | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { title: post?.title ?? '', summary: post?.summary ?? '', content: post?.content ?? '', isPublished: post?.isPublished ?? false },
  });
  const save = useMutation({
    mutationFn: saveContent,
    onSuccess: async () => {
      // Danh sách tin của khách cũng phải lấy lại.
      await Promise.all([client.invalidateQueries({ queryKey: contentKey('news') }), client.invalidateQueries({ queryKey: ['news'] })]);
      onClose();
    },
  });
  const close = () => { if (!save.isPending) onClose(); };
  const submit = handleSubmit((values) => save.mutate({
    kind: 'news', id: post?.id ?? null, imageField: 'coverUrl', file, values: { ...values, coverUrl: post?.coverUrl ?? null },
  }));
  return (
    <Modal isOpen onClose={close} size="lg" shouldCloseOnBackdrop={false}>
      <Modal.Header title={post ? 'Sửa bài viết' : 'Viết bài mới'} />
      <form noValidate onSubmit={(event) => void submit(event)} className="flex min-h-0 flex-1 flex-col">
        <Modal.Body className="space-y-4">
          <Input label="Tiêu đề" required maxLength={200} disabled={save.isPending} error={errors.title?.message} {...register('title')} />
          <label className="flex flex-col gap-1.5 font-medium text-app-text">
            Tóm tắt
            <textarea rows={2} maxLength={400} disabled={save.isPending} aria-invalid={Boolean(errors.summary)} className={areaClass} {...register('summary')} />
            {errors.summary && <span role="alert" className="text-xs text-surface-danger-text">{errors.summary.message}</span>}
          </label>
          <label className="flex flex-col gap-1.5 font-medium text-app-text">
            Nội dung
            <textarea rows={10} maxLength={20_000} disabled={save.isPending} aria-invalid={Boolean(errors.content)} className={areaClass} {...register('content')} />
            <span className="text-xs font-normal text-app-muted">Để một dòng trống giữa hai đoạn.</span>
            {errors.content && <span role="alert" className="text-xs text-surface-danger-text">{errors.content.message}</span>}
          </label>
          <ImageFileField
            label="Ảnh bìa (không bắt buộc, tỷ lệ 16:9)"
            file={file}
            onChange={setFile}
            renderPreview={(url) => (url ?? post?.coverUrl)
              ? <img src={url ?? post?.coverUrl ?? ''} alt="Ảnh bìa" className="mx-auto aspect-video max-h-56 object-cover" />
              : <div className="flex h-28 items-center justify-center bg-app-subtle text-app-muted">Chưa chọn ảnh</div>}
          />
          <label className="flex min-h-11 items-center gap-2 font-medium text-app-text">
            <input type="checkbox" disabled={save.isPending} className="h-4 w-4 accent-brand" {...register('isPublished')} /> Đăng cho khách xem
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
