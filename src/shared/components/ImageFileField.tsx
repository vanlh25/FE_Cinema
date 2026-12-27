import { Upload } from 'lucide-react';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { validateImageFile } from '../utils/imageFile';
import { Button } from './Button';

// Ô chọn ảnh dùng cho biểu mẫu quản trị, nơi gọi quyết định cách hiện ảnh xem trước.
interface ImageFileFieldProps {
  label: string;
  file: File | null;
  onChange: (file: File | null) => void;
  // Nhận địa chỉ tạm của tệp vừa chọn, hoặc null khi chưa chọn.
  renderPreview: (previewUrl: string | null) => ReactNode;
}

/** Chọn một ảnh từ máy, báo lỗi ngay khi sai loại hoặc quá nặng. */
export function ImageFileField({ label, file, onChange, renderPreview }: ImageFileFieldProps) {
  const inputId = useId();
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  useEffect(() => {
    // Địa chỉ tạm phải được trả lại khi đổi tệp hoặc đóng biểu mẫu.
    const url = file ? URL.createObjectURL(file) : null;
    setPreviewUrl(url);
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [file]);
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-app-text">{label}</p>
      <div className="overflow-hidden rounded-lg border border-app-border">{renderPreview(previewUrl)}</div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          aria-label={label}
          className="peer sr-only"
          onChange={({ currentTarget }) => {
            const next = currentTarget.files?.[0] ?? null;
            // Xóa giá trị để chọn lại cùng một tệp vẫn được nhận.
            currentTarget.value = '';
            if (!next) return;
            const problem = validateImageFile(next);
            setError(problem);
            onChange(problem ? null : next);
          }}
        />
        <label htmlFor={inputId} className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-app-border-strong bg-app-surface px-3 text-xs font-medium text-app-text transition-colors duration-150 hover:bg-app-subtle peer-focus-visible:ring-2 peer-focus-visible:ring-brand">
          <Upload className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" /> {file ? 'Đổi ảnh khác' : 'Chọn ảnh'}
        </label>
        {file && <Button variant="ghost" size="sm" onClick={() => onChange(null)}>Bỏ ảnh vừa chọn</Button>}
        <span className="text-xs text-app-muted">JPEG, PNG, WEBP hoặc GIF, tối đa 5 MB</span>
      </div>
      {error && <p role="alert" className="text-xs font-medium text-surface-danger-text">{error}</p>}
    </div>
  );
}
