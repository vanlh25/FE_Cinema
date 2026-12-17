/**
 * Component gốc của ứng dụng Web đặt vé xem phim và soát vé trực tuyến.
 *
 * @returns Giao diện khung khởi tạo ban đầu trước khi tích hợp hệ thống route đầy đủ
 */
export function App() {
  // Trả về khung giao diện tối giản cho màn hình khởi động ứng dụng
  return (
    // Phần tử main chiếm tối thiểu toàn bộ chiều cao màn hình với bố cục căn giữa
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-slate-100">
      {/* Thẻ chứa nội dung chào mừng gọn gàng ở giữa màn hình */}
      <section className="max-w-lg text-center">
        {/* Tiêu đề chính của hệ thống rạp chiếu phim */}
        <h1 className="text-3xl font-semibold tracking-tight text-white">
          Cinema Booking Platform
        </h1>
        {/* Mô tả ngắn gọn về dịch vụ dành cho người dùng cuối */}
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Hệ thống đặt vé xem phim, soát vé trực tuyến và tư vấn phim thông minh.
        </p>
      </section>
    </main>
  );
}
