import { useEffect, useState } from 'react';

/** Mã hóa đúng chuỗi backend trong trình duyệt, không gọi dịch vụ QR ngoài. */
export function TicketQr({ code, seat }: { code: string; seat: string }) {
  const [image, setImage] = useState<string>();
  const [hasError, setHasError] = useState(false);
  useEffect(() => {
    let isCurrent = true;
    // Chỉ tải bộ mã hóa khi thực sự mở một vé đang dùng được.
    void import('qrcode')
      .then(({ toDataURL }) => toDataURL(code, { width: 256, margin: 4, errorCorrectionLevel: 'M' }))
      .then((url) => { if (isCurrent) setImage(url); })
      .catch(() => { if (isCurrent) setHasError(true); });
    // Không hiển thị mã vé cũ nếu người dùng rời màn hình trong lúc tải.
    return () => { isCurrent = false; };
  }, [code]);
  return (
    <section aria-label="Mã soát vé" className="rounded-xl border border-app-border bg-app-surface p-4 text-center sm:p-6">
      <h2 className="text-lg font-semibold">Quét mã tại cửa soát vé</h2>
      {image ? (
        <img src={image} width={256} height={256} alt={'Mã QR vé ghế ' + seat} className="mx-auto mt-3 aspect-square h-auto w-full max-w-64 rounded-lg bg-white" />
      ) : hasError ? (
        <p role="status" className="mt-4 text-sm text-app-secondary">Không hiển thị được QR. Bạn có thể đọc mã vé bên dưới cho nhân viên.</p>
      ) : (
        <p role="status" className="mt-4 text-sm text-app-secondary">Đang dựng mã QR…</p>
      )}
      {/* Mã nhập tay phải đúng chuỗi BE trả, không cắt hoặc sinh lại. */}
      <p className="mt-4 break-all font-mono text-sm font-semibold">{code}</p>
    </section>
  );
}
