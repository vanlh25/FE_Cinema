/// <reference types="vite/client" />

// Khai báo kiểu tường minh cho các biến môi trường Vite để tránh lỗi gõ sai tên biến
interface ImportMetaEnv {
  // Đường dẫn gốc của Backend REST API (ví dụ: http://localhost:3000/)
  readonly VITE_API_URL: string;
  // Đường dẫn kết nối Socket.IO cho namespace chọn ghế realtime (/seat)
  readonly VITE_SOCKET_URL: string;
  // Mã ứng dụng Google, không bắt buộc
  readonly VITE_GOOGLE_CLIENT_ID?: string;
}

// Mở rộng kiểu ImportMeta mặc định để TypeScript nhận diện được import.meta.env
interface ImportMeta {
  // Gắn interface ImportMetaEnv vào thuộc tính env của import.meta
  readonly env: ImportMetaEnv;
}
