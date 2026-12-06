# Nhận đơn vào Google Sheets

1. Trong bảng tính đã gửi, chọn Tiện ích mở rộng → Apps Script. Thêm nội dung của google-orders.gs vào dự án và lưu. Script tạo trang “Đơn hàng” khi nhận đơn đầu tiên. Nếu đã có trang cùng tên với cột khác, hãy đổi tên trang cũ trước để giữ dữ liệu.
2. Trong phần Cài đặt dự án → Thuộc tính tập lệnh, thêm GOOGLE_ORDERS_SECRET với một chuỗi ngẫu nhiên dài do bạn giữ riêng.
3. Chọn Triển khai → Bản triển khai mới → Ứng dụng web. Chạy với tư cách chủ sở hữu, cho phép bất kỳ ai truy cập, cấp quyền ghi bảng tính và sao chép URL kết thúc bằng /exec. Khóa ở bước 2 dùng để xác thực website.
4. Đặt GOOGLE_ORDERS_WEBHOOK bằng URL /exec và GOOGLE_ORDERS_SECRET bằng cùng khóa ở môi trường máy chủ, hoặc trong tệp .env.local ở thư mục dự án (mỗi dòng dạng TEN=gia_tri). Khởi động lại website. Thanh toán cần máy chủ Node, dùng npm run dev khi xem thử hoặc npm run build rồi npm start khi triển khai.
5. Gửi một đơn thử và kiểm tra mã đơn, số điện thoại và tổng tiền ở trang Đơn hàng.
