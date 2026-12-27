# FE_Cinema

Trang web đặt vé xem phim và soát vé CinePulse: React 19, TypeScript, Vite, Tailwind CSS.

## Chạy khi phát triển

Cần Node.js 24 và API `BE_Cinema` đang chạy.

```bash
npm install
cp .env.example .env
npm run dev
```

Mở http://localhost:5173.

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `npm test` | Chạy test |
| `npm run lint` | Kiểm tra quy tắc code |
| `npm run build` | Build bản chính thức vào `dist` |

Chạy cả hệ thống bằng Docker: xem README của `BE_Cinema`.

## Triển khai AWS EC2 & CI/CD 4 bước

- Đã cấu hình sẵn `Dockerfile`, `nginx.conf` và workflow CI/CD 4 bước `.github/workflows/deploy-fe.yml`.
- Xem hướng dẫn triển khai thủ công từng bước tại [DEPLOY_AWS_EC2_README.md](../DEPLOY_AWS_EC2_README.md).
