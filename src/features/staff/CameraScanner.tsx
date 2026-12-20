import { useEffect, useRef, useState } from "react";

// Quét một mã rồi dừng camera; không tự xác nhận soát vé.
export function CameraScanner({
  onScan,
  onClose,
}: {
  onScan: (code: string) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onScanRef = useRef(onScan);
  const [error, setError] = useState("");
  onScanRef.current = onScan;

  useEffect(() => {
    let isClosed = false;
    let stop: (() => void) | undefined;
    let hasScanned = false;
    const start = async () => {
      try {
        const { BrowserQRCodeReader } = await import("@zxing/browser");
        if (isClosed || !videoRef.current) return;
        const reader = new BrowserQRCodeReader();
        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: "environment" } },
          videoRef.current,
          (result) => {
            if (!result || hasScanned || isClosed) return;
            hasScanned = true;
            onScanRef.current(result.getText());
          },
        );
        stop = () => controls.stop();
        if (isClosed) stop();
      } catch {
        if (!isClosed)
          setError(
            "Không mở được camera. Hãy kiểm tra quyền truy cập hoặc nhập mã thủ công.",
          );
      }
    };
    const handleVisibility = () => {
      if (document.hidden) onClose();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    void start();
    return () => {
      isClosed = true;
      stop?.();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [onClose]);

  return (
    <div className="space-y-3">
      <video
        ref={videoRef}
        className="w-full rounded-xl bg-theater-bg"
        muted
        playsInline
      />
      <p role="status">{error || "Đưa mã QR vào khung hình."}</p>
      <button type="button" className="underline" onClick={onClose}>
        Đóng camera
      </button>
    </div>
  );
}
