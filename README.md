# Website Công ty In Mộc Ấn – inmocan.vn

Web tĩnh chạy trên GitHub Pages (nhánh `main`, thư mục gốc), gắn tên miền `inmocan.vn` qua file `CNAME`.

- `data/noi-dung.json`: toàn bộ nội dung (sản phẩm, danh mục, bài viết, khuyến mãi, video, khách hàng, hỏi đáp, cài đặt)
- `quan-tri/`: trang quản trị, mở tại `/quan-tri/`
- `index.html`: giao diện, đọc nội dung từ `data/noi-dung.json` (trang chủ, giới thiệu, sản phẩm, năng lực xưởng, kiến thức, liên hệ)
- `bo-so-lich.html`: công cụ Bộ số lịch
- `p/`: ảnh sản phẩm (ảnh minh hoạ)
- `v/`: video xưởng và ảnh bìa video

## Trang quản trị

Đăng nhập bằng tên và mã truy cập GitHub (fine-grained token, chỉ kho này, quyền Contents: Read and write). Cách lấy mã có ngay trên trang đăng nhập.
Mỗi lần lưu là một commit trên `main`; GitHub Pages cập nhật sau khoảng 1–2 phút. Không ghi mã truy cập vào kho này vì kho công khai.
Mục đang ẩn không hiện trên web, nhưng vẫn đọc được trong file dữ liệu công khai.
