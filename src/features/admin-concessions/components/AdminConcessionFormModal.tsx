import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import {
  concessionFormSchema,
  type AdminConcessionProduct,
  type ConcessionFormValues,
} from '../types/adminConcessions.types';

// Props cho hộp thoại thêm/sửa sản phẩm bắp nước & tồn kho.
interface AdminConcessionFormModalProps {
  isOpen: boolean;
  editingProduct: AdminConcessionProduct | null;
  isSubmitting: boolean;
  submitErrorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: ConcessionFormValues) => void;
}

/** Chuyển sản phẩm hiện tại thành giá trị mặc định cho biểu mẫu. */
function toConcessionFormValues(product?: AdminConcessionProduct | null): ConcessionFormValues {
  if (!product) {
    return {
      name: '',
      description: '',
      imageUrl: '',
      price: '55000',
      stockQuantity: '50',
      isActive: true,
    };
  }
  return {
    name: product.name,
    description: product.description ?? '',
    imageUrl: product.imageUrl ?? '',
    price: String(product.price),
    stockQuantity: String(product.stockQuantity),
    isActive: product.isActive,
  };
}

/** Hộp thoại thêm mới hoặc chỉnh sửa bắp nước, combo. */
export function AdminConcessionFormModal({
  isOpen,
  editingProduct,
  isSubmitting,
  submitErrorMessage,
  onClose,
  onSubmit,
}: AdminConcessionFormModalProps) {
  const isEditMode = editingProduct !== null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ConcessionFormValues>({
    resolver: zodResolver(concessionFormSchema),
    defaultValues: toConcessionFormValues(editingProduct),
  });

  useEffect(() => {
    if (!isOpen) return;
    reset(toConcessionFormValues(editingProduct));
  }, [isOpen, editingProduct, reset]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <Modal.Header
        title={isEditMode ? `Chỉnh sửa "${editingProduct.name}"` : 'Thêm sản phẩm bắp nước'}
        description="Đặt giá bán và trạng thái mở bán. Số lượng từng rạp sửa ở nút Nhập kho."
      />

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Modal.Body className="space-y-4">
          {submitErrorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-surface-danger-text/20 bg-surface-danger-bg px-3 py-2.5 text-sm text-surface-danger-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{submitErrorMessage}</span>
            </div>
          )}

          <Input
            label="Tên sản phẩm / Combo"
            placeholder="Ví dụ: Combo Bắp Phô Mai + 2 Nước Lớn"
            error={errors.name?.message}
            {...register('name')}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              type="number"
              min={0}
              step={1000}
              label="Giá bán (VND)"
              error={errors.price?.message}
              {...register('price')}
            />
            {/* Sau khi tạo, mỗi rạp có số riêng nên không sửa chung ở đây nữa. */}
            {!isEditMode && (
              <Input
                type="number"
                min={0}
                step={1}
                label="Số lượng ban đầu mỗi rạp"
                error={errors.stockQuantity?.message}
                {...register('stockQuantity')}
              />
            )}
          </div>

          <Input
            label="Đường dẫn ảnh (tùy chọn)"
            placeholder="https://..."
            error={errors.imageUrl?.message}
            {...register('imageUrl')}
          />

          <div>
            <label
              htmlFor="concession-description"
              className="mb-1.5 block text-sm font-medium text-app-text"
            >
              Mô tả ngắn (tùy chọn)
            </label>
            <textarea
              id="concession-description"
              rows={3}
              placeholder="Ghi chú khẩu phần, vị bắp hoặc loại nước đi kèm…"
              {...register('description')}
              className="w-full rounded-lg border border-app-border-strong bg-app-surface px-3 py-2 text-sm text-app-text placeholder:text-app-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            />
            {errors.description && (
              <p role="alert" className="mt-1 text-xs font-medium text-surface-danger-text">
                {errors.description.message}
              </p>
            )}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-app-text">
            <input
              type="checkbox"
              {...register('isActive')}
              className="h-4 w-4 rounded border-app-border-strong accent-brand"
            />
            <span>Đang mở bán (hiển thị cho khách hàng và quầy POS)</span>
          </label>
        </Modal.Body>

        <Modal.Footer>
          <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditMode ? 'Lưu thay đổi' : 'Thêm sản phẩm'}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
