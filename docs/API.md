# API OrderDesk

Base URL khi chạy local: `http://127.0.0.1:3001/api`. Body dùng JSON.

| Method | Endpoint                                               | Chức năng                                           |
| ------ | ------------------------------------------------------ | --------------------------------------------------- |
| GET    | `/health`                                              | Trạng thái kết nối database                         |
| GET    | `/orders?page=1&pageSize=10&status=NEW`                | Danh sách; `status` tùy chọn, `pageSize` tối đa 100 |
| GET    | `/orders/:id`                                          | Chi tiết đơn                                        |
| POST   | `/orders`                                              | Tạo đơn Mới                                         |
| PUT    | `/orders/:id`                                          | Sửa đủ bốn trường nhập của đơn Mới                  |
| PATCH  | `/orders/:id/status`                                   | Giao/hủy đơn Mới                                    |
| GET    | `/reports/daily-revenue?from=2026-12-20&to=2026-12-22` | Báo cáo; hai mốc ngày tùy chọn                      |

## Tạo và sửa đơn

```json
{
  "customerName": "Công ty Minh An",
  "productName": "Giấy in A4",
  "quantity": 3,
  "unitPrice": 85000
}
```

`POST` trả HTTP `201`; `PUT` trả `200`. Response có dạng `{ "data": { ... } }`, gồm `_id`, bốn trường nhập, `totalAmount`, `status`, `createdAt`, `updatedAt`.

Tạo/sửa chỉ nhận bốn trường nêu trên. Trường ngoài danh sách bị từ chối với `400`. `PUT` yêu cầu đủ bốn trường; thành tiền được server tính lại.

## Đổi trạng thái

```json
{ "status": "DELIVERED" }
```

Hoặc `{ "status": "CANCELLED" }`. Chỉ áp dụng khi trạng thái hiện tại là `NEW`. Gửi lại trạng thái của đơn đã kết thúc cũng bị từ chối.

## Danh sách và báo cáo

Danh sách trả `{ "data": [...], "pagination": { "page": 1, "pageSize": 10, "total": 12 } }`, sắp xếp ngày tạo mới nhất trước.

Báo cáo trả:

```json
{
  "data": [{ "date": "2026-12-21", "orderCount": 2, "totalAmount": 350000 }],
  "summary": { "orderCount": 2, "totalAmount": 350000 },
  "timezone": "Asia/Ho_Chi_Minh"
}
```

Chỉ tính đơn đã giao, nhóm theo ngày tạo, ngày mới nhất trước. `from`/`to` có dạng `YYYY-MM-DD` và bao gồm cả hai ngày. Có thể chỉ gửi một mốc. Không có đơn phù hợp thì `data` rỗng và tổng bằng 0.

## Lỗi

```json
{
  "error": {
    "code": "ORDER_LOCKED",
    "message": "Đơn đã giao hoặc đã hủy, không thể thay đổi."
  }
}
```

Lỗi validation có thêm mảng `fields`, mỗi phần tử gồm `field` và `message`.

| HTTP | Ý nghĩa                                      |
| ---- | -------------------------------------------- |
| 400  | Input hoặc ID sai định dạng                  |
| 404  | Không có đơn hoặc endpoint                   |
| 409  | Đơn đã khóa                                  |
| 413  | Body vượt giới hạn 16 KB                     |
| 422  | Tổng báo cáo vượt giới hạn số nguyên an toàn |
| 500  | Lỗi hệ thống ngoài dự kiến                   |
| 503  | Health check không kết nối được database     |
