import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { GuestOnlyRoute, ProtectedRoute } from '../core/auth/RouteGuards';
import { EUserRole } from '../core/types/auth.types';
import { PageLoader } from '../shared/components/PageLoader';
import { AdminLayout } from '../shared/layouts/AdminLayout';
import { PublicLayout } from '../shared/layouts/PublicLayout';
import { StaffLayout } from '../shared/layouts/StaffLayout';
import {
  FeaturePlaceholderPage,
  ForbiddenPage,
  HomePlaceholderPage,
  NotFoundPage,
} from './SystemPages';

// Lazy-load trang xem thử Design System để tách riêng thành chunk độc lập không nặng bundle chính
const LazyUiPreviewPage = lazy(() =>
  import('../features/ui-preview/UiPreviewPage').then((module) => ({
    default: module.UiPreviewPage,
  })),
);

/**
 * Hệ thống định tuyến trung tâm của FE_Cinema:
 * - Tách riêng 3 lớp layout Public (Dark), Staff (Light) và Admin (Light)
 * - Áp dụng ProtectedRoute / GuestOnlyRoute theo đúng 3 vai trò CUSTOMER, STAFF, ADMIN
 * - Áp dụng React.lazy + Suspense cho các trang nặng nhằm tối ưu tốc độ tải ban đầu
 *
 * @returns Cây định tuyến React Router v7 đầy đủ
 */
export function AppRouter() {
  // Khai báo toàn bộ nhánh định tuyến của ứng dụng Web
  return (
    <Routes>
      {/* Tuyến đường xem thử trực quan Design System trên localhost */}
      <Route
        path="/ui-preview"
        element={
          <Suspense fallback={<PageLoader surface="cinema" />}>
            <LazyUiPreviewPage />
          </Suspense>
        }
      />

      {/* Khu vực công khai của Khách hàng sử dụng PublicLayout (Cinema Dark Mode) */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePlaceholderPage />} />
        <Route
          path="/movies"
          element={
            <FeaturePlaceholderPage
              title="Danh sách phim chiếu rạp"
              description="Trang tìm kiếm và lọc phim theo thể loại, trạng thái đang chiếu và sắp chiếu đang được kết nối dữ liệu."
            />
          }
        />
        <Route
          path="/showtimes"
          element={
            <FeaturePlaceholderPage
              title="Lịch chiếu theo rạp"
              description="Trang tra cứu lịch chiếu theo từng rạp và khung giờ trong ngày đang được chuẩn bị."
            />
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

        {/* Tuyến chỉ dành cho khách chưa đăng nhập */}
        <Route element={<GuestOnlyRoute />}>
          <Route
            path="/login"
            element={
              <FeaturePlaceholderPage
                title="Đăng nhập tài khoản"
                description="Biểu mẫu đăng nhập và khôi phục mật khẩu bằng mã OTP sẽ được tích hợp ở bước tiếp theo."
              />
            }
          />
          <Route
            path="/register"
            element={
              <FeaturePlaceholderPage
                title="Đăng ký thành viên"
                description="Biểu mẫu đăng ký tài khoản kèm xác thực OTP email sẽ được tích hợp ở bước tiếp theo."
              />
            }
          />
        </Route>

        {/* Tuyến yêu cầu đã đăng nhập cho tài khoản Khách hàng / Thành viên */}
        <Route element={<ProtectedRoute surface="cinema" />}>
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
            surface="ops"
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
          <ProtectedRoute allowedRoles={[EUserRole.ADMIN]} surface="ops" />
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
