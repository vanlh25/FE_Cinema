import { lazy, Suspense } from 'react';
import { Outlet, Route, Routes } from 'react-router-dom';
import { BuyerRoute, GuestOnlyRoute, ProtectedRoute } from '../core/auth/RouteGuards';
import { EUserRole } from '../core/types/auth.types';
import { PageLoader } from '../shared/components/PageLoader';
import { AdminLayout } from '../shared/layouts/AdminLayout';
import { PublicLayout } from '../shared/layouts/PublicLayout';
import { StaffLayout } from '../shared/layouts/StaffLayout';
import { AccountLayout } from '../features/account/pages/AccountLayout';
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
// Tải tách biệt hai trang công khai Hệ thống rạp và Ưu đãi.
const CinemasPage = lazy(() => import('../features/cinemas/pages/CinemasPage'));
const PromotionsPage = lazy(() => import('../features/promotions/pages/PromotionsPage'));
// Cả ba bước dùng chung bộ khung; xác nhận đơn là route chỉ đọc riêng.
const BookingPage = lazy(() => import('../features/booking/pages/BookingPage'));
const BookingConfirmationPage = lazy(() => import('../features/booking/pages/BookingConfirmationPage'));
// Hai trang riêng để callback từ cổng có thể mở trực tiếp trang kết quả.
const PaymentCheckoutPage = lazy(() => import('../features/payment/pages/PaymentCheckoutPage'));
const PaymentResultPage = lazy(() => import('../features/payment/pages/PaymentResultPage'));
// Không đưa các màn hình riêng tư và thư viện QR vào bundle trang công khai.
const ProfilePage = lazy(() => import('../features/account/pages/ProfilePage'));
const TicketHistoryPage = lazy(() => import('../features/account/pages/TicketHistoryPage'));
const TicketDetailPage = lazy(() => import('../features/account/pages/TicketDetailPage'));
const BookingHistoryDetailPage = lazy(() => import('../features/account/pages/BookingHistoryDetailPage'));
const NotificationsPage = lazy(() => import('../features/notifications/pages/NotificationsPage'));
const AssistantPage = lazy(() => import('../features/ai-advisor/pages/AssistantPage'));
const StaffCheckinPage = lazy(() => import('../features/staff/CheckinPage'));
const StaffCheckinHistoryPage = lazy(() => import('../features/staff/CheckinHistoryPage'));
// Trang ca bán vé dùng chung: nhân viên quản lý ca của mình, quản lý xem mọi ca.
const PointHistoryPage = lazy(() => import('../features/loyalty/pages/PointHistoryPage'));
const FavoritesPage = lazy(() => import('../features/favorites/pages/FavoritesPage'));
// Tin tức công khai, chỉ tải khi mở.
const NewsPage = lazy(() => import('../features/news/pages/NewsPage'));
const NewsPostPage = lazy(() => import('../features/news/pages/NewsPostPage'));
const ShiftsPage = lazy(() => import('../features/shifts/pages/ShiftsPage'));
const StaffPosPage = lazy(() => import('../features/pos/PosPage'));
// Tải tách biệt khu vực quản trị để không làm nặng bundle khách hàng.
const AdminDashboardPage = lazy(() => import('../features/admin-dashboard/pages/AdminDashboardPage'));
const AdminMoviesPage = lazy(() => import('../features/admin-movies/pages/AdminMoviesPage'));
const AdminCinemasPage = lazy(() => import('../features/admin-cinemas/pages/AdminCinemasPage'));
const AdminCinemaRoomsPage = lazy(() => import('../features/admin-cinemas/pages/AdminCinemaRoomsPage'));
const AdminShowtimesPage = lazy(() => import('../features/admin-showtimes/pages/AdminShowtimesPage'));
const AdminTicketPricesPage = lazy(() => import('../features/admin-ticket-prices/pages/AdminTicketPricesPage'));
const AdminConcessionsPage = lazy(() => import('../features/admin-concessions/pages/AdminConcessionsPage'));
const AdminPromotionsPage = lazy(() => import('../features/admin-promotions/pages/AdminPromotionsPage'));
const AdminBookingsPage = lazy(() => import('../features/admin-bookings/pages/AdminBookingsPage'));
const AdminRefundsPage = lazy(() => import('../features/admin-refunds/pages/AdminRefundsPage'));
const AdminReportsPage = lazy(() => import('../features/admin-reports/pages/AdminReportsPage'));
const AdminAuditPage = lazy(() => import('../features/admin-audit/pages/AdminAuditPage'));
const AdminReviewsPage = lazy(() => import('../features/admin-reviews/pages/AdminReviewsPage'));
const AdminBannersPage = lazy(() => import('../features/admin-content/pages/AdminBannersPage'));
const AdminNewsPage = lazy(() => import('../features/admin-content/pages/AdminNewsPage'));
const AdminUsersPage = lazy(() => import('../features/admin-users/pages/AdminUsersPage'));

// Tách bundle biểu mẫu để trang chủ không phải tải thư viện kiểm tra form ngay.
const LoginPage = lazy(() => import('../features/auth/pages/LoginPage'));
// Các trang thông tin chỉ tải khi khách mở.
const InfoPage = lazy(() => import('../features/info/pages/InfoPage'));
const FaqPage = lazy(() => import('../features/info/pages/FaqPage'));
const ContactPage = lazy(() => import('../features/info/pages/ContactPage'));
const TicketLookupPage = lazy(() => import('../features/guest-orders/pages/TicketLookupPage'));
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
        {/* Quy định, chính sách và hỗ trợ khách hàng. */}
        <Route element={<Suspense fallback={<PageLoader label="Đang mở trang…" />}><Outlet /></Suspense>}>
          <Route path="/terms" element={<InfoPage page="terms" />} />
          <Route path="/ticket-policy" element={<InfoPage page="ticketPolicy" />} />
          <Route path="/privacy" element={<InfoPage page="privacy" />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/news/:slug" element={<NewsPostPage />} />
          <Route path="/ticket-lookup" element={<TicketLookupPage />} />
        </Route>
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
            <Suspense fallback={<PageLoader label="Đang tải hệ thống cụm rạp…" />}>
              <CinemasPage />
            </Suspense>
          }
        />
        <Route
          path="/promotions"
          element={
            <Suspense fallback={<PageLoader label="Đang tải chương trình ưu đãi…" />}>
              <PromotionsPage />
            </Suspense>
          }
        />

        <Route
          path="/assistant"
          element={
            <Suspense fallback={<PageLoader label="Đang mở trợ lý phim…" />}>
              <AssistantPage />
            </Suspense>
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

        {/* Khách không cần đăng nhập vẫn đặt được vé; nhân viên không đi vào luồng này. */}
        <Route element={<BuyerRoute />}>
          <Route path="/booking/seats" element={<Suspense fallback={<PageLoader />}><BookingPage step="seats" /></Suspense>} />
          <Route path="/booking/concessions" element={<Suspense fallback={<PageLoader />}><BookingPage step="concessions" /></Suspense>} />
          <Route path="/booking/review" element={<Suspense fallback={<PageLoader />}><BookingPage step="review" /></Suspense>} />
          <Route path="/booking/confirmation" element={<Suspense fallback={<PageLoader />}><BookingConfirmationPage /></Suspense>} />
          <Route path="/booking/payment" element={<Suspense fallback={<PageLoader />}><PaymentCheckoutPage /></Suspense>} />
          <Route path="/booking/payment-result" element={<Suspense fallback={<PageLoader />}><PaymentResultPage /></Suspense>} />
        </Route>

        {/* Chỉ tài khoản đăng nhập được tải các màn dùng dữ liệu riêng tư. */}
        <Route element={<ProtectedRoute surface="light" />}>
          <Route element={<Suspense fallback={<PageLoader label="Đang mở tài khoản…" />}><AccountLayout /></Suspense>}>
            <Route path="/account/profile" element={<ProfilePage />} />
            <Route path="/account/tickets" element={<TicketHistoryPage kind="tickets" />} />
            <Route path="/account/tickets/:ticketId" element={<TicketDetailPage />} />
            <Route path="/account/bookings" element={<TicketHistoryPage kind="bookings" />} />
            <Route path="/account/bookings/:bookingId" element={<BookingHistoryDetailPage />} />
            <Route path="/account/points" element={<PointHistoryPage />} />
            <Route path="/account/favorites" element={<FavoritesPage />} />
            <Route path="/account/notifications" element={<NotificationsPage />} />
          </Route>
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
              <Suspense fallback={<PageLoader />}><StaffCheckinPage /></Suspense>
            }
          />
          <Route
            path="pos"
            element={
              <Suspense fallback={<PageLoader />}><StaffPosPage /></Suspense>
            }
          />
          <Route
            path="shifts"
            element={
              <Suspense fallback={<PageLoader />}><ShiftsPage /></Suspense>
            }
          />
          <Route
            path="history"
            element={
              <Suspense fallback={<PageLoader />}><StaffCheckinHistoryPage /></Suspense>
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
              <Suspense fallback={<PageLoader label="Đang tải thống kê…" />}>
                <AdminDashboardPage />
              </Suspense>
            }
          />
          <Route
            path="shifts"
            element={
              <Suspense fallback={<PageLoader label="Đang tải ca bán vé…" />}>
                <ShiftsPage isOverview />
              </Suspense>
            }
          />
          {/* Báo cáo, nhật ký và nội dung trang chủ. */}
          <Route element={<Suspense fallback={<PageLoader label="Đang mở trang…" />}><Outlet /></Suspense>}>
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="audit-logs" element={<AdminAuditPage />} />
            <Route path="reviews" element={<AdminReviewsPage />} />
            <Route path="banners" element={<AdminBannersPage />} />
            <Route path="news" element={<AdminNewsPage />} />
          </Route>
          <Route
            path="refunds"
            element={
              <Suspense fallback={<PageLoader label="Đang tải hoàn tiền…" />}>
                <AdminRefundsPage />
              </Suspense>
            }
          />
          <Route
            path="movies"
            element={
              <Suspense fallback={<PageLoader label="Đang tải quản lý phim…" />}>
                <AdminMoviesPage />
              </Suspense>
            }
          />
          <Route
            path="cinemas"
            element={
              <Suspense fallback={<PageLoader label="Đang tải quản lý rạp…" />}>
                <AdminCinemasPage />
              </Suspense>
            }
          />
          <Route
            path="cinemas/:cinemaId/rooms"
            element={
              <Suspense fallback={<PageLoader label="Đang tải phòng chiếu…" />}>
                <AdminCinemaRoomsPage />
              </Suspense>
            }
          />
          <Route
            path="showtimes"
            element={
              <Suspense fallback={<PageLoader label="Đang tải quản lý suất chiếu…" />}>
                <AdminShowtimesPage />
              </Suspense>
            }
          />
          <Route
            path="ticket-prices"
            element={
              <Suspense fallback={<PageLoader label="Đang tải bảng giá vé…" />}>
                <AdminTicketPricesPage />
              </Suspense>
            }
          />
          <Route
            path="concessions"
            element={
              <Suspense fallback={<PageLoader label="Đang tải bắp nước & combo…" />}>
                <AdminConcessionsPage />
              </Suspense>
            }
          />
          <Route
            path="promotions"
            element={
              <Suspense fallback={<PageLoader label="Đang tải khuyến mãi…" />}>
                <AdminPromotionsPage />
              </Suspense>
            }
          />
          <Route
            path="bookings"
            element={
              <Suspense fallback={<PageLoader label="Đang tải quản lý đơn đặt vé…" />}>
                <AdminBookingsPage />
              </Suspense>
            }
          />
          <Route
            path="users"
            element={
              <Suspense fallback={<PageLoader label="Đang tải quản lý người dùng…" />}>
                <AdminUsersPage />
              </Suspense>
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
