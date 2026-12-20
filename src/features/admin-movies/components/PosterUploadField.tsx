import { Upload, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { PosterThumbnail } from '../../../shared/components/PosterThumbnail';
import { validatePosterFile } from '../services/adminMoviesService';

// Props quản lý chọn tệp poster, xem trước ảnh và nhập URL dự phòng.
interface PosterUploadFieldProps {
  // Đường dẫn poster hiện tại (khi sửa phim) hoặc URL mới đang nhập.
  posterUrlValue: string;
  // Tên phim dùng cho thuộc tính alt của ảnh xem trước.
  movieTitle: string;
  // Tệp ảnh mới đang chọn trong bộ nhớ (chưa lưu lên server).
  selectedFile: File | null;
  // Hàm cập nhật tệp mới hoặc xóa tệp mới đã chọn.
  onFileChange: (file: File | null) => void;
  // Thông báo lỗi validation cho URL poster nếu có.
  posterUrlError?: string;
  // Kết nối React Hook Form cho ô nhập posterUrl.
  posterUrlRegistration: UseFormRegisterReturn<'posterUrl'>;
}

/**
 * Định dạng dung lượng tệp ảnh sang KB hoặc MB để Admin kiểm tra nhanh trước khi lưu.
 */
function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Khối tải và xem trước poster phim trước khi gửi lên Cloudinary,
 * tự thu hồi Object URL khi đổi tệp hoặc đóng hộp thoại để tránh rò rỉ bộ nhớ.
 */
export function PosterUploadField({
  posterUrlValue,
  movieTitle,
  selectedFile,
  onFileChange,
  posterUrlError,
  posterUrlRegistration,
}: PosterUploadFieldProps) {
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Lưu lỗi MIME hoặc dung lượng vượt 5 MB ngay khi người dùng vừa chọn tệp.
  const [fileError, setFileError] = useState<string | null>(null);
  // Lưu Object URL tạm thời để xem trước ảnh cục bộ trước khi bấm Lưu.
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);

  // Tạo và dọn sạch Object URL mỗi khi tệp được chọn thay đổi.
  useEffect(() => {
    if (!selectedFile) {
      setPreviewObjectUrl(null);
      return;
    }
    const nextUrl = URL.createObjectURL(selectedFile);
    setPreviewObjectUrl(nextUrl);
    return () => {
      URL.revokeObjectURL(nextUrl);
    };
  }, [selectedFile]);

  // Ưu tiên hiển thị ảnh từ tệp vừa chọn, sau đó đến URL hiện có.
  const effectivePreviewSrc = previewObjectUrl ?? (posterUrlValue.trim() || null);

  // Xử lý chọn tệp và đối chiếu MIME + giới hạn 5 MB khớp Multer ở BE.
  const handleSelectFile = (fileList: FileList | null) => {
    const candidate = fileList?.[0] ?? null;
    if (!candidate) return;
    const validationError = validatePosterFile(candidate);
    if (validationError) {
      setFileError(validationError);
      onFileChange(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setFileError(null);
    onFileChange(candidate);
  };

  // Hủy tệp mới chọn để giữ nguyên poster hiện tại (hoặc dùng URL).
  const handleClearFile = () => {
    setFileError(null);
    onFileChange(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="rounded-xl border border-app-border bg-app-bg p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* Khung xem trước tỷ lệ chuẩn 2:3 của poster rạp phim */}
        <PosterThumbnail
          src={effectivePreviewSrc}
          title={`Xem trước poster ${movieTitle || 'phim'}`}
          size="preview"
          emptyLabel="Chưa có ảnh"
        />

        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <p className="text-sm font-medium text-app-text">Poster phim</p>
            <p className="mt-0.5 text-xs text-app-muted">
              Hỗ trợ JPEG, PNG, WEBP, GIF tối đa 5 MB. Khi sửa, hệ thống giữ nguyên poster cũ nếu bạn không chọn tệp hoặc URL mới.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              id={fileInputId}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="peer sr-only"
              onChange={(event) => handleSelectFile(event.currentTarget.files)}
            />
            <label
              htmlFor={fileInputId}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-app-border-strong bg-app-surface px-3 text-xs font-medium text-app-text transition-colors duration-150 hover:bg-app-subtle peer-focus-visible:ring-2 peer-focus-visible:ring-brand"
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>{selectedFile ? 'Đổi tệp khác' : 'Chọn ảnh tải lên'}</span>
            </label>

            {selectedFile && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearFile}
                leftIcon={<X className="h-3.5 w-3.5" strokeWidth={1.75} />}
              >
                Bỏ tệp mới
              </Button>
            )}
          </div>

          {selectedFile && (
            <p className="truncate font-mono text-xs text-surface-success-text">
              Đã chọn: {selectedFile.name} ({formatFileSize(selectedFile.size)})
            </p>
          )}

          {fileError && (
            <p role="alert" className="text-xs font-medium text-surface-danger-text">
              {fileError}
            </p>
          )}

          <Input
            label="Hoặc nhập đường dẫn ảnh (tùy chọn)"
            type="url"
            spellCheck={false}
            placeholder="https://…"
            disabled={Boolean(selectedFile)}
            helperText={
              selectedFile
                ? 'Đang ưu tiên tệp ảnh bạn vừa chọn để tải lên Cloudinary.'
                : undefined
            }
            error={posterUrlError}
            {...posterUrlRegistration}
          />
        </div>
      </div>
    </div>
  );
}
