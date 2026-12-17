import {
  CheckCircle2,
  Mail,
  Search,
  Sparkles,
  Star,
  Ticket,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { EmptyState } from '../../shared/components/EmptyState';
import { ErrorState } from '../../shared/components/ErrorState';
import { Input } from '../../shared/components/Input';
import { Modal } from '../../shared/components/Modal';
import {
  PosterCardSkeleton,
  TableRowsSkeleton,
} from '../../shared/components/Skeleton';
import { ColorAndTypeShowcase } from './ColorAndTypeShowcase';

/**
 * Khối 1 của trang /ui-preview: Trình bày toàn bộ bảng màu Design Tokens,
 * Typography tiếng Việt (Be Vietnam Pro + JetBrains Mono) và tương tác thật các UI component dùng chung.
 *
 * @returns Section trình diễn Design System trên nền Cinema Dark Mode
 */
export function TokensShowcaseSection() {
  // Trạng thái giả lập nút loading trong 1,2 giây khi người dùng bấm thử
  const [isSimulatedLoading, setIsSimulatedLoading] = useState<boolean>(false);
  // Trạng thái đóng/mở hộp thoại Modal tương tác thật
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  // Chế độ nền xem thử của Modal (Cinema Dark hoặc Ops Light)
  const [modalSurface, setModalSurface] = useState<'cinema' | 'ops'>('cinema');
  // Giá trị ô nhập email dùng kiểm tra báo lỗi validation ngay bên dưới ô nhập
  const [sampleEmail, setSampleEmail] = useState<string>('khachhang@');
  // Đếm số lần người dùng bấm nút Thử lại ở ErrorState để xác nhận tương tác thật
  const [retryCount, setRetryCount] = useState<number>(0);

  // Kiểm tra định dạng email đơn giản để minh họa thông báo lỗi inline sát field
  const emailError =
    sampleEmail.trim().length === 0
      ? 'Vui lòng nhập địa chỉ email nhận vé điện tử.'
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sampleEmail)
        ? 'Email chưa đúng định dạng (ví dụ: tenban@gmail.com).'
        : undefined;

  // Giả lập gọi API ngắn khi bấm thử nút loading
  const handleSimulateLoading = (): void => {
    setIsSimulatedLoading(true);
    window.setTimeout(() => {
      setIsSimulatedLoading(false);
    }, 1200);
  };

  // Mở Modal theo đúng chế độ nền người dùng chọn
  const handleOpenModal = (surface: 'cinema' | 'ops'): void => {
    setModalSurface(surface);
    setIsModalOpen(true);
  };

  // Render toàn bộ khối bảng màu, kiểu chữ và bộ component dùng chung
  return (
    <section
      id="tokens-section"
      data-surface="cinema"
      className="space-y-8 rounded-2xl border border-cinema-border bg-cinema-bg p-6 sm:p-8"
    >
      {/* Tiêu đề khối giới thiệu bảng Design Tokens */}
      <div className="space-y-1.5 border-b border-cinema-border pb-5">
        <h2 className="text-2xl font-bold tracking-tight text-cinema-text">
          Hệ thống màu sắc, kiểu chữ &amp; Thành phần dùng chung
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-cinema-secondary">
          Đỏ điện ảnh làm điểm nhấn thương hiệu duy nhất, Vàng Amber dành riêng
          cho điểm sao và hạng ghế VIP, tách biệt hoàn toàn Dark Mode rạp phim
          với Light Mode vận hành quầy vé và quản trị.
        </p>
      </div>

      {/* Bảng màu & Typography tiếng Việt tách gọn sang ColorAndTypeShowcase */}
      <ColorAndTypeShowcase />

      {/* Khu vực tương tác thật: Buttons, Badges, Inputs và Modal */}
      <div className="grid gap-6 border-t border-cinema-border pt-6 lg:grid-cols-2">
        <div className="space-y-5 rounded-xl border border-cinema-border bg-cinema-surface p-5">
          <h3 className="text-sm font-semibold text-cinema-text">
            Nút bấm &amp; Nhãn trạng thái (tương tác thật)
          </h3>

          {/* Các biến thể nút bấm */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="primary"
              leftIcon={<Ticket className="h-4 w-4" strokeWidth={1.75} />}
            >
              Đặt vé ngay
            </Button>
            <Button variant="secondary">Xem lịch chiếu</Button>
            <Button variant="outline">Bộ lọc</Button>
            <Button variant="ghost">Bỏ qua</Button>
            <Button variant="danger">Hủy đơn</Button>
            <Button
              variant="primary"
              isLoading={isSimulatedLoading}
              onClick={handleSimulateLoading}
            >
              {isSimulatedLoading ? 'Đang giữ ghế…' : 'Thử Loading'}
            </Button>
            <Button variant="secondary" disabled>
              Hết vé
            </Button>
          </div>

          {/* Nút mở thử hộp thoại Modal ở cả 2 chế độ nền */}
          <div className="flex flex-wrap items-center gap-2.5 border-t border-cinema-border pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenModal('cinema')}
            >
              Mở Modal (Cinema Dark)
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenModal('ops')}
            >
              Mở Modal (Admin Light)
            </Button>
          </div>

          {/* 7 biến thể Badge chuẩn ngữ nghĩa */}
          <div className="flex flex-wrap items-center gap-2 border-t border-cinema-border pt-4">
            <Badge variant="neutral">IMAX 2D</Badge>
            <Badge variant="brand">T16</Badge>
            <Badge
              variant="vip"
              leadingIcon={<Star className="h-3 w-3 fill-current" strokeWidth={1.75} />}
            >
              8.9 · VIP
            </Badge>
            <Badge
              variant="success"
              leadingIcon={<CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />}
            >
              Đã thanh toán
            </Badge>
            <Badge variant="warning">Sắp hết giờ</Badge>
            <Badge variant="danger">Đã hủy</Badge>
            <Badge variant="info">Sắp chiếu</Badge>
          </div>
        </div>

        {/* Ô nhập liệu kiểm tra hiển thị lỗi inline và ô tìm kiếm */}
        <div className="space-y-4 rounded-xl border border-cinema-border bg-cinema-surface p-5">
          <h3 className="text-sm font-semibold text-cinema-text">
            Ô nhập liệu &amp; Kiểm tra lỗi trực tiếp
          </h3>
          <Input
            label="Email nhận vé điện tử"
            type="email"
            required
            spellCheck={false}
            value={sampleEmail}
            onChange={(event) => setSampleEmail(event.target.value)}
            placeholder="vi.du@gmail.com…"
            leadingSlot={<Mail className="h-4 w-4" strokeWidth={1.75} />}
            error={emailError}
            helperText="Nhập đủ định dạng email hợp lệ để thấy lỗi tự ẩn đi."
          />
          <Input
            label="Tìm nhanh phim hoặc rạp"
            type="search"
            placeholder="Nhập tên phim, rạp chiếu…"
            leadingSlot={<Search className="h-4 w-4" strokeWidth={1.75} />}
            helperText="Ví dụ: Đêm Trắng Ở Sài Gòn, IMAX…"
          />
        </div>
      </div>

      {/* Trình diễn 3 trạng thái Loading Skeleton, EmptyState và ErrorState */}
      <div className="grid gap-6 border-t border-cinema-border pt-6 lg:grid-cols-3">
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-cinema-text">
            Skeleton (Đang tải dữ liệu)
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <PosterCardSkeleton />
            <PosterCardSkeleton />
          </div>
          <TableRowsSkeleton rows={2} columns={3} />
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-cinema-text">
            Empty State (Chưa có suất chiếu)
          </h3>
          <EmptyState
            title="Chưa có suất chiếu phù hợp"
            description="Không tìm thấy suất chiếu nào cho bộ lọc hiện tại. Hãy thử chọn ngày khác hoặc xem tất cả rạp."
            icon={<Sparkles className="h-5 w-5" strokeWidth={1.75} />}
            action={
              <Button variant="secondary" size="sm">
                Xem tất cả suất chiếu
              </Button>
            }
          />
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-cinema-text">
            Error State (Có nút thử lại)
          </h3>
          <ErrorState
            title="Mất kết nối tới máy chủ"
            message={
              retryCount > 0
                ? `Đã gửi yêu cầu tải lại lần thứ ${retryCount}. Kiểm tra kết nối mạng và thử lại.`
                : 'Không thể tải danh sách suất chiếu ngay lúc này. Vui lòng thử lại sau ít giây.'
            }
            onRetry={() => setRetryCount((count) => count + 1)}
          />
        </div>
      </div>

      {/* Hộp thoại Modal chạy qua React Portal cho phép thử Escape và đóng nền mờ */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        surface={modalSurface}
        size="sm"
      >
        <Modal.Header
          title={
            modalSurface === 'cinema'
              ? 'Xác nhận giữ ghế tạm thời'
              : 'Xác nhận khóa tài khoản người dùng'
          }
          description="Nhấn phím Escape hoặc bấm ra ngoài nền mờ để kiểm tra accessibility của hộp thoại."
        />
        <Modal.Body>
          <p className="leading-relaxed">
            {modalSurface === 'cinema'
              ? 'Hệ thống sẽ giữ 2 ghế VIP (D5, D6) trong 10 phút để bạn hoàn tất thanh toán qua MoMo, VNPay hoặc PayPal.'
              : 'Tài khoản bị khóa sẽ lập tức bị thu hồi phiên đăng nhập hiện tại trên hệ thống và không thể đặt vé mới.'}
          </p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" onClick={() => setIsModalOpen(false)}>
            Đóng lại
          </Button>
          <Button variant="primary" onClick={() => setIsModalOpen(false)}>
            Xác nhận
          </Button>
        </Modal.Footer>
      </Modal>
    </section>
  );
}
