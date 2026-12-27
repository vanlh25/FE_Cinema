import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../../core/auth/useAuth';
import { appEnv } from '../../../core/config/env';
import { authService } from '../services/authService';
import { loadGoogleIdentity } from '../services/googleIdentity';
import { AuthFeedback } from './AuthFeedback';

// Bề rộng nút Google cho phép, tính bằng điểm ảnh.
const MIN_BUTTON_WIDTH = 200;
const MAX_BUTTON_WIDTH = 400;

/** Nút Google do chính Google vẽ; lần đầu đăng nhập sẽ tạo tài khoản. */
function GoogleButton({ clientId }: { clientId: string }) {
  const { setSession } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasLoadError, setHasLoadError] = useState(false);
  // Máy chủ kiểm chữ ký rồi mới cấp phiên như đăng nhập thường.
  const { mutate, error, isPending } = useMutation({ mutationFn: authService.loginWithGoogle, onSuccess: setSession });

  useEffect(() => {
    // Rời trang trước khi tải xong thì không vẽ nút nữa.
    let isActive = true;
    loadGoogleIdentity()
      .then((google) => {
        const container = containerRef.current;
        if (!isActive || !container) return;
        google.initialize({
          client_id: clientId,
          callback: ({ credential }) => { if (credential) mutate({ credential }); },
        });
        google.renderButton(container, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          locale: 'vi',
          width: Math.min(MAX_BUTTON_WIDTH, Math.max(MIN_BUTTON_WIDTH, container.clientWidth)),
        });
      })
      .catch(() => { if (isActive) setHasLoadError(true); });
    return () => { isActive = false; };
  }, [clientId, mutate]);

  return (
    <div className="space-y-4 pt-1">
      {/* Ngăn cách với đăng nhập bằng mật khẩu ở trên. */}
      <div className="flex items-center gap-3 text-xs text-app-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-app-border" />hoặc<span className="h-px flex-1 bg-app-border" />
      </div>
      <div ref={containerRef} className="flex min-h-10 justify-center" />
      {isPending && <p role="status" className="text-center text-sm text-app-secondary">Đang đăng nhập…</p>}
      {hasLoadError && <AuthFeedback message="Chưa mở được đăng nhập Google. Bạn vẫn đăng nhập được bằng email." />}
      {error && <AuthFeedback message={error.message} />}
    </div>
  );
}

/** Chưa cấu hình khóa Google thì không hiện gì. */
export function GoogleSignIn() {
  return appEnv.googleClientId ? <GoogleButton clientId={appEnv.googleClientId} /> : null;
}
