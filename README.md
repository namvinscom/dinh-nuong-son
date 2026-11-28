# Đỉnh Nương Sơn

Website React/Vite và trang quản trị dùng cơ sở dữ liệu SQLite trên máy đang chạy dự án. Dùng Node.js 22.13 trở lên với hỗ trợ SQLite tích hợp.

## Chạy trên máy

```sh
npm install
npm run dev -- --host 127.0.0.1 --port 4173
```

- Cửa hàng tại [127.0.0.1:4173](http://127.0.0.1:4173/).
- Trang quản trị tại [127.0.0.1:4173/admin](http://127.0.0.1:4173/admin). Lần đầu, mở tệp `.local-store/setup-code.txt` trong thư mục dự án, nhập mã và đặt mật khẩu từ 12 ký tự. Mã chỉ dùng được một lần.
- Sửa sản phẩm, lưu nháp, xem trước và đăng. Ảnh đầu tiên là ảnh đại diện.
- Vào mục **Đơn hàng** để xem người nhận, quy cách và tổng tiền. Cập nhật trạng thái giao hàng và đánh dấu đã nhận thanh toán sau khi đối soát thủ công.

Chạy `npm run build` rồi `npm run preview` để kiểm tra bản đã build với cùng hệ thống lưu trữ. Thư mục `.local-store` chứa dữ liệu đơn hàng, ảnh và thông tin đăng nhập. Dừng máy chủ trước khi sao lưu cả thư mục này và giữ bản sao riêng tư.

Trang tĩnh chỉ hiển thị danh mục mặc định. Để dùng quản trị và nhận đơn trên mạng cần lưu trữ chạy Node.js, HTTPS và nơi lưu SQLite lâu dài.

## Bản khách hàng trên GitHub Pages

Chạy `npm run build:pages` và đưa nội dung `dist-pages` cùng tệp trống `.nojekyll` lên nhánh `gh-pages`. Bản này cho khách xem sản phẩm, chọn trà trong giỏ và đặt qua Zalo hoặc hotline.

## Chạy bản chính thức trên Render

Kiểm tra bản chính thức trên máy bằng `npm run build` rồi `npm start`. Cửa hàng và `/admin` dùng chung địa chỉ `http://127.0.0.1:8080`.

Trên Render, tạo **Blueprint** từ nhánh GitHub chứa `render.yaml`. Cấu hình dùng một Web Service Node.js tại Singapore, ổ đĩa 1 GB gắn tại `/var/data` và địa chỉ HTTPS do Render cấp. Mục kiểm tra dịch vụ dùng `/healthz`. Để dùng tên miền riêng, thêm tên miền trên Render rồi đặt `DNS_PUBLIC_ORIGIN` bằng địa chỉ HTTPS của tên miền.

Nếu bắt đầu với dữ liệu mới, mở `/admin` trên địa chỉ Render và lấy mã thiết lập từ `/var/data/setup-code.txt` qua Render Shell. Nếu chuyển dữ liệu đang dùng, tạo bản sao nhất quán của `shop.sqlite` và chuyển riêng qua kết nối có xác thực. Dừng ứng dụng đích trước khi khôi phục vào `/var/data`, sau đó đăng nhập bằng mật khẩu quản trị hiện tại. Giữ các bản sao ngoài Git và thử khôi phục trước khi mở bán.
