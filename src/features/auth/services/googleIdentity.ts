// Tập lệnh chính thức của Google để vẽ nút đăng nhập.
const SCRIPT_URL = 'https://accounts.google.com/gsi/client';

// Phần thư viện Google mà trang này dùng tới.
interface GoogleIdentity {
  initialize: (options: { client_id: string; callback: (response: { credential?: string }) => void }) => void;
  renderButton: (parent: HTMLElement, options: { theme: string; size: string; text: string; locale: string; width: number }) => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

// Chỉ tải một lần dù mở trang đăng nhập nhiều lần.
let loading: Promise<GoogleIdentity> | null = null;

/** Tải thư viện Google; lỗi mạng thì lần gọi sau được thử lại. */
export function loadGoogleIdentity(): Promise<GoogleIdentity> {
  loading ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      if (window.google) resolve(window.google.accounts.id);
      else reject(new Error('Google chưa sẵn sàng.'));
    };
    script.onerror = () => reject(new Error('Không tải được Google.'));
    document.head.append(script);
  }).catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}
