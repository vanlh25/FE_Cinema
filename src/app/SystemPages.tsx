import { ArrowLeft, Clapperboard, Lock, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../shared/components/Button';
import { EmptyState } from '../shared/components/EmptyState';

/**
 * Trang khởi đầu công khai tạm thời trên route '/' trước khi tích hợp dữ liệu phim trực tiếp.
 * Đưa người dùng tới thẳng trang xem thử Design System hoặc màn hình đăng nhập.
 *
 * @returns Màn hình chào đón gọn gàng trên nền Cinema Dark Mode
 */
export function HomePlaceholderPage() {
  // Render phần thân giới thiệu gọn gàng bên trong PublicLayout
  return (
    <section className="mx-auto flex max-w-4xl flex-col items-start gap-6 px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-white">
        <Clapperboard className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
      </div>

      <div className="space-y-3">
        <h1 className="text-4xl font-bold tracking-tight text-cinema-text text-balance sm:text-5xl">
          Đặt vé xem phim và soát vé trực tuyến
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-cinema-secondary">
          Trải nghiệm chọn ghế theo thời gian thực, thanh toán linh hoạt và nhận
          vé QR tức thì trên nền tảng CinePulse.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link to="/ui-preview">
          <Button
            variant="primary"
            size="lg"
            leftIcon={<Ticket className="h-4 w-4" strokeWidth={1.75} />}
          >
            Xem giao diện hệ thống
          </Button>
        </Link>
        <Link to="/login">
          <Button variant="outline" size="lg">
            Đăng nhập tài khoản
          </Button>
        </Link>
      </div>
    </section>
  );
}

// Props cho trang giữ chỗ gọn gàng của các phân hệ sắp kết nối dữ liệu
interface IFeaturePlaceholderPageProps {
  // Tiêu đề màn hình hiển thị cho người dùng
  title: string;
  // Mô tả ngắn gọn chức năng của màn hình
  description: string;
}

/**
 * Trang giữ chỗ chuẩn hóa dùng cho các phân hệ định tuyến sẵn trong Router.
 *
 * @param props Tiêu đề và mô tả ngắn của màn hình
 * @returns Khung EmptyState sạch sẽ thích nghi với cả Dark và Light layout
 */
export function FeaturePlaceholderPage({
  title,
  description,
}: IFeaturePlaceholderPageProps) {
  // Render khung trạng thái chờ hoàn thiện dữ liệu kèm nút quay về trang chủ
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <EmptyState
        title={title}
        description={description}
        action={
          <Link to="/">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" strokeWidth={1.75} />}
            >
              Quay về trang chủ
            </Button>
          </Link>
        }
      />
    </div>
  );
}

/**
 * Trang thông báo lỗi 403 khi người dùng truy cập khu vực không thuộc vai trò được cấp phép.
 *
 * @returns Màn hình 403 rõ ràng kèm nút quay về trang chủ
 */
export function ForbiddenPage() {
  // Render thông báo không đủ quyền truy cập trên nền Cinema Dark Mode
  return (
    <main
      data-surface="cinema"
      className="flex min-h-[100dvh] items-center justify-center bg-cinema-bg px-4 text-cinema-text"
    >
      <div className="w-full max-w-md rounded-2xl border border-cinema-border bg-cinema-surface p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-surface-danger-bg text-surface-danger-text">
          <Lock className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <p className="font-mono text-xs font-semibold text-brand-text-dark">
          403
        </p>
        <h1 className="mt-1 text-xl font-bold text-cinema-text">
          Bạn không có quyền truy cập trang này
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-cinema-secondary">
          Tài khoản hiện tại không thuộc nhóm quyền phù hợp để mở khu vực này.
          Vui lòng quay về trang chủ hoặc đăng nhập bằng tài khoản khác.
        </p>
        <div className="mt-6 flex justify-center gap-2.5">
          <Link to="/">
            <Button variant="primary">Về trang chủ</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}

/**
 * Trang thông báo lỗi 404 khi đường dẫn không tồn tại.
 *
 * @returns Màn hình 404 thân thiện có nút quay về trang chủ
 */
export function NotFoundPage() {
  // Render thông báo không tìm thấy trang
  return (
    <main
      data-surface="cinema"
      className="flex min-h-[100dvh] items-center justify-center bg-cinema-bg px-4 text-cinema-text"
    >
      <div className="w-full max-w-md rounded-2xl border border-cinema-border bg-cinema-surface p-8 text-center">
        <p className="font-mono text-sm font-semibold text-brand-text-dark">
          404
        </p>
        <h1 className="mt-1 text-xl font-bold text-cinema-text">
          Không tìm thấy trang bạn yêu cầu
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-cinema-secondary">
          Liên kết có thể đã thay đổi hoặc không còn tồn tại trên hệ thống.
        </p>
        <div className="mt-6 flex justify-center">
          <Link to="/">
            <Button variant="primary">Quay về trang chủ</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
