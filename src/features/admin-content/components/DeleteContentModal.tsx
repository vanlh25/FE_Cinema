import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';
import { contentKey, deleteContent, type ContentKind } from '../services/adminContentApi';

interface DeleteContentModalProps {
  kind: ContentKind;
  item: { id: number; title: string };
  onClose: () => void;
}

/** Hỏi lại trước khi xóa hẳn banner hoặc bài viết. */
export function DeleteContentModal({ kind, item, onClose }: DeleteContentModalProps) {
  const client = useQueryClient();
  const remove = useMutation({
    mutationFn: deleteContent,
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: contentKey(kind) }),
        ...(kind === 'banners' ? [client.invalidateQueries({ queryKey: ['home-banners'] })] : []),
      ]);
      onClose();
    },
  });
  // Đang xóa thì không cho đóng giữa chừng.
  const close = () => { if (!remove.isPending) onClose(); };
  return (
    <Modal isOpen onClose={close} size="sm">
      <Modal.Header title={kind === 'banners' ? 'Xóa banner?' : 'Xóa bài viết?'} />
      <Modal.Body>
        <p className="break-words">“{item.title}” sẽ bị xóa hẳn. Nếu chỉ muốn tạm ngừng hiển thị, hãy sửa và bỏ chọn hiển thị.</p>
        {remove.isError && <p role="alert" className="mt-3 text-surface-danger-text">{remove.error.message}</p>}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline" disabled={remove.isPending} onClick={close}>Giữ lại</Button>
        <Button variant="danger" isLoading={remove.isPending} onClick={() => remove.mutate({ kind, id: item.id })}>Xóa</Button>
      </Modal.Footer>
    </Modal>
  );
}
