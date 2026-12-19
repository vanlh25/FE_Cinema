import { lazy, Suspense } from 'react';
import { Link, Outlet, Route, Routes } from 'react-router-dom';
import { GuestOnlyRoute, ProtectedRoute } from '../core/auth/RouteGuards';
import { EUserRole } from '../core/types/auth.types';
import { PageLoader } from '../shared/components/PageLoader';
import { AdminLayout } from '../shared/layouts/AdminLayout';
import { PublicLayout } from '../shared/layouts/PublicLayout';
import { StaffLayout } from '../shared/layouts/StaffLayout';
import {
  FeaturePlaceholderPage,
  ForbiddenPage,
  NotFoundPage,
} from './SystemPages';

// Tách bundle Trang chủ để phần điều hướng khởi động nhanh hơn.
const HomePage = lazy(() => import('../features/home/pages/HomePage'));

// Chỉ tải bộ lọc và mã danh sách khi người dùng mở mục Phim chiếu rạp.
const MoviesPage = lazy(() => import('../features/movies/pages/MoviesPage'));
// Tách trang chi tiết và mã trình phát khỏi danh sách.
const MovieDetailPage = lazy(() => import('../features/movies/pages/MovieDetailPage'));
// Tải danh mục rạp và lịch chỉ khi mở màn tra cứu lịch.
const CinemaShowtimesPage = lazy(() => import('../features/showtimes/pages/CinemaShowtimesPage'));
// Cả ba bước dùng chung bộ khung; xác nhận đơn là route chỉ đọc riêng.
const BookingPage = lazy(() => import('../features/booking/pages/BookingPage'));
const BookingConfirmationPage = lazy(() => import('../features/booking/pages/BookingConfirmationPage'));
// Hai trang riêng để callback từ cổng có thể mở trực tiếp trang kết quả.
const PaymentCheckoutPage = lazy(() => import('../features/payment/pages/PaymentCheckoutPage'));
const PaymentResultPage = lazy(() => import('../features/payment/pages/PaymentResultPage'));
const CUSTOMER_ROLES = [EUserRole.CUSTOMER] as const;

// Tách bundle biểu mẫu để trang chủ không phải tải thư viện kiểm tra form ngay.
const LoginPage = lazy(() => import('../features/auth/pages/LoginPage'));
// Chỉ tải trang đăng ký khi người dùng mở đường dẫn tương ứng.
const RegisterPage = lazy(() => import('../features/auth/pages/RegisterPage'));
// Hai thao tác mật khẩu vẫn có URL riêng và có thể tải độc lập.
const ForgotPasswordPage = lazy(() => import('../features/auth/pages/ForgotPasswordPage'));
const ChangePasswordPage = lazy(() => import('../features/auth/pages/ChangePasswordPage'));

/** Giữ khung điều hướng công khai trong lúc tải mã của biểu mẫu tài khoản. */
function AuthRouteOutlet() {
  // Chỉ phần nội dung xác thực dùng fallback này, không ảnh hưởng route ngoài phạm vi.
  return (
    <Suspense fallback={<PageLoader label="Đang tải biểu mẫu…" />}>
      <Outlet />
    </Suspense>
  );
}

/**
 * Hệ thống định tuyến trung tâm của FE_Cinema:
 * - Tách riêng 3 lớp layout Public, Staff và Admin theo Gu A (Light-First đồng nhất)
 * - Áp dụng ProtectedRoute / GuestOnlyRoute theo đúng 3 vai trò CUSTOMER, STAFF, ADMIN
 *
 * @returns Cây định tuyến React Router v7 đầy đủ
 */
export function AppRouter() {
  // Khai báo toàn bộ nhánh định tuyến của ứng dụng Web
  return (
    <Routes>
      {/* Khu vực công khai của Khách hàng sử dụng PublicLayout (Light-First) */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/movies"
          element={
            // Giữ header và footer công khai trong lúc tải mã của trang phim.
            <Suspense fallback={<PageLoader label="Đang mở danh sách phim…" />}>
              <MoviesPage />
            </Suspense>
          }
        />
        <Route
          path="/movies/:movieId"
          element={
            <Suspense fallback={<PageLoader label="Đang mở chi tiết phim…" />}>
              <MovieDetailPage />
            </Suspense>
          }
        />
        <Route
          path="/showtimes"
          element={
            <Suspense fallback={<PageLoader label="Đang mở lịch chiếu…" />}>
              <CinemaShowtimesPage />
            </Suspense>
          }
        />
        <Route
          path="/cinemas"
          element={
            <FeaturePlaceholderPage
              title="Hệ thống cụm rạp"
              description="Thông tin địa chỉ, định dạng phòng chiếu IMAX, VIP và ghế đôi sẽ hiển thị tại đây."
            />
          }
        />
        <Route
          path="/promotions"
          element={
            <FeaturePlaceholderPage
              title="Ưu đãi & Khuyến mãi"
              description="Danh sách mã giảm giá và chương trình ưu đãi thành viên sẽ hiển thị tại đây."
            />
          }
        />

        {/* Chỉ các trang xác thực mới vào ranh giới tải riêng. */}
        <Route element={<AuthRouteOutlet />}>
          {/* Các trang này chỉ dành cho khách chưa có phiên hợp lệ. */}
          <Route element={<GuestOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>
          {/* Có phiên rồi mới được truy cập thao tác đổi mật khẩu. */}
          <Route element={<ProtectedRoute />}>
            <Route path="/account/change-password" element={<ChangePasswordPage />} />
          </Route>
        </Route>

        {/* Giữ query showtimeId qua đăng nhập và không đi vào luồng POS. */}
        <Route element={<ProtectedRoute allowedRoles={CUSTOMER_ROLES} />}>
          <Route path="/booking/seats" element={<Suspense fallback={<PageLoader />}><BookingPage step="seats" /></Suspense>} />
          <Route path="/booking/concessions" element={<Suspense fallback={<PageLoader />}><BookingPage step="concessions" /></Suspense>} />
          <Route path="/booking/review" element={<Suspense fallback={<PageLoader />}><BookingPage step="review" /></Suspense>} />
          <Route path="/booking/confirmation" element={<Suspense fallback={<PageLoader />}><BookingConfirmationPage /></Suspense>} />
          <Route path="/booking/payment" element={<Suspense fallback={<PageLoader />}><PaymentCheckoutPage /></Suspense>} />
          <Route path="/booking/payment-result" element={<Suspense fallback={<PageLoader />}><PaymentResultPage /></Suspense>} />
        </Route>

        {/* Tuyến yêu cầu đã đăng nhập cho tài khoản Khách hàng / Thành viên */}
        <Route element={<ProtectedRoute surface="light" />}>
          <Route
            path="/account/tickets"
            element={
              <FeaturePlaceholderPage
                title="Vé điện tử của tôi"
                description="Danh sách vé đã mua kèm mã QR soát vé tại cổng sẽ hiển thị tại đây."
              />
            }
          />
          <Route
            path="/account/profile"
            element={
              <FeaturePlaceholderPage
                title="Hồ sơ cá nhân"
                description="Thông tin cá nhân, điểm tích lũy và lịch sử thông báo sẽ hiển thị tại đây."
                action={
                  // Tính năng bảo mật đã dùng được dù phần hồ sơ đầy đủ chưa triển khai.
                  <Link
                    to="/account/change-password"
                    className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                  >
                    Đổi mật khẩu
                  </Link>
                }
              />
            }
          />
        </Route>
      </Route>

      {/* Khu vực Nhân viên quầy vé (STAFF hoặc ADMIN) dùng StaffLayout (Clean Light Mode) */}
      <Route
        element={
          <ProtectedRoute
            allowedRoles={[EUserRole.STAFF, EUserRole.ADMIN]}
            surface="light"
          />
        }
      >
        <Route path="/staff" element={<StaffLayout />}>
          <Route
            path="checkin"
            element={
              <FeaturePlaceholderPage
                title="Soát vé trực tuyến bằng mã QR"
                description="Màn hình quét QR bằng camera hoặc nhập mã vé kiểm tra hợp lệ sẽ hiển thị tại đây."
              />
            }
          />
          <Route
            path="pos"
            element={
              <FeaturePlaceholderPage
                title="Bán vé trực tiếp tại quầy"
                description="Màn hình chọn suất chiếu, sơ đồ ghế và xuất vé tại quầy sẽ hiển thị tại đây."
              />
            }
          />
          <Route
            path="history"
            element={
              <FeaturePlaceholderPage
                title="Lịch sử soát vé"
                description="Bảng tra cứu lịch sử check-in theo suất chiếu và nhân viên sẽ hiển thị tại đây."
              />
            }
          />
        </Route>
      </Route>

      {/* Khu vực Quản trị viên (chỉ ADMIN) dùng AdminLayout (Clean Light Mode) */}
      <Route
        element={
          <ProtectedRoute allowedRoles={[EUserRole.ADMIN]} surface="light" />
        }
      >
        <Route path="/admin" element={<AdminLayout />}>
          <Route
            index
            element={
              <FeaturePlaceholderPage
                title="Tổng quan thống kê doanh thu"
                description="Biểu đồ doanh thu, tỷ lệ lấp đầy và hiệu suất phim sẽ hiển thị tại đây."
              />
            }
          />
          <Route
            path="*"
            element={
              <FeaturePlaceholderPage
                title="Quản lý danh mục & vận hành"
                description="Màn hình quản trị danh mục tương ứng sẽ được hoàn thiện ở giai đoạn Admin Dashboard."
              />
            }
          />
        </Route>
      </Route>

      {/* Trang thông báo lỗi phân quyền 403 và không tìm thấy 404 */}
      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
