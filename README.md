# OrderDesk — Bài test ERP/CRM

Ứng dụng quản lý đơn hàng bằng **Express, TypeScript, MongoDB/Mongoose**, giao diện **React, Vite, Ant Design**. Có tạo/sửa đơn, giao/hủy đơn, khóa đơn đã kết thúc và báo cáo doanh thu theo ngày.

## Cài đặt và chạy

Yêu cầu **Node.js 22.12+**, npm và Docker đang chạy (đã kiểm tra với Node 24). Chạy trong PowerShell hoặc terminal macOS/Linux:

```sh
git clone https://github.com/neegandary/Test-ERP-CRM-NguyenVanMinhNhat.git
cd Test-ERP-CRM-NguyenVanMinhNhat
npm ci
cp .env.example .env
npm run db:up
npm run seed
npm run dev
```

Mở **http://127.0.0.1:5174**. API: http://127.0.0.1:3001/api/health.

- `seed` là tùy chọn: thêm 12 đơn mẫu khi database trống; không xóa dữ liệu đã có.
- MongoDB chạy tại `127.0.0.1:27018`, lưu dữ liệu trong Docker volume. Dừng database: `npm run db:stop`.
- Nếu dùng MongoDB có sẵn/Atlas, đổi `MONGODB_URI` trong `.env` và bỏ qua `db:up`.
- Nếu đổi `PORT` của API, sửa cả proxy trong `client/vite.config.ts`.

Chạy bản build (dừng tiến trình `npm run dev` trước để giải phóng cổng):

```sh
npm run build
npm start
```

Mở **http://127.0.0.1:3001**; Express phục vụ cả API và giao diện đã build.

## Quy tắc nghiệp vụ và giả định

- Mỗi đơn có tên khách hàng và một mặt hàng. Số lượng là **số nguyên dương**; đơn giá là **VND nguyên dương**. Giá trị và tích phải trong giới hạn số nguyên an toàn của JavaScript.
- Server tự tính thành tiền và đặt trạng thái `NEW`; từ chối client chèn thành tiền, trạng thái hoặc timestamp vào request tạo/sửa.
- Chỉ sửa đơn `NEW`. Chỉ chuyển `NEW → DELIVERED` hoặc `NEW → CANCELLED`. Đơn đã giao/hủy khóa cả thông tin lẫn trạng thái; gọi API trực tiếp cũng bị chặn.
- Điều kiện trạng thái nằm trong thao tác cập nhật nguyên tử. Hai request giao/hủy đồng thời chỉ có một request thành công.
- Báo cáo chỉ tính đơn `DELIVERED`, nhóm theo **ngày tạo đơn**, múi giờ **Asia/Ho_Chi_Minh (UTC+7)**. Đơn tạo hôm qua, giao hôm nay được tính vào hôm qua.
- Bộ lọc ngày bao gồm cả hai đầu; không chọn ngày nghĩa là toàn bộ thời gian. Chỉ hiển thị ngày có đơn đã giao.

## Kiểm thử

Cần MongoDB đang chạy:

```sh
npm run typecheck
npm test
npm run build
npm run format:check
```

**48 test API** dùng Vitest + Supertest và MongoDB thật: validation, tính tiền, khóa đơn, request đồng thời, phân trang/lọc và báo cáo tại ranh giới nửa đêm UTC+7.

Test dùng `MONGODB_TEST_URI`, mặc định `mongodb://127.0.0.1:27018/orderdesk_test`. Tên database bắt buộc kết thúc bằng `_test`. **Test xóa dữ liệu đơn hàng trong database test**; cần dùng database riêng, không chứa dữ liệu muốn giữ.

## Phạm vi và giới hạn

Các chức năng chính của đề đã hoàn thành. Chưa triển khai hosting; bản nộp chạy local. Chưa có đăng nhập, phân quyền, xóa đơn hoặc nhiều mặt hàng trong một đơn vì ngoài phạm vi đề.

Hai người cùng sửa nội dung một đơn còn `NEW`: lần ghi sau có hiệu lực; chưa có version để báo xung đột chỉnh sửa. Tổng báo cáo vượt giới hạn số nguyên an toàn sẽ trả lỗi yêu cầu thu hẹp khoảng ngày.

## Ảnh minh chứng và mã nguồn

| Luồng          | Ảnh                                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| Tạo đơn        | [Form tạo](docs/screenshots/02-create-order.png) · [Đơn mới tạo](docs/screenshots/03-created-order.png)  |
| Đổi trạng thái | [Đơn đã giao và khóa](docs/screenshots/04-delivered-order.png)                                           |
| Báo cáo        | [Doanh thu theo ngày](docs/screenshots/05-revenue.png)                                                   |
| Tổng quan      | [Danh sách đơn](docs/screenshots/01-orders.png) · [Giao diện điện thoại](docs/screenshots/06-mobile.png) |

Backend: `server/src/orders/` gồm route, controller, validation, service và model. Frontend: `client/src/pages/`, form tại `client/src/components/`. Test: `server/tests/orders.test.ts`.

[Chi tiết API](docs/API.md)
