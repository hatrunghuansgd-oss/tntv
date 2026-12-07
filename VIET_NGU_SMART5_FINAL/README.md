# VIỆT NGỮ SMART 5 V4.0 – BẢN CUỐI TRIỂN KHAI CLOUDFLARE D1

Website ôn luyện Tiếng Việt lớp 5 độc lập, dựa vào cách thao tác 6 dạng thi tham chiếu từ Trạng Nguyên Tiếng Việt, kết hợp học kiến thức, thi mô phỏng và theo dõi tiến bộ. Đây không phải website hoặc đề thi chính thức của Ban Tổ chức.

**TRƯỚC KHI TRIỂN KHAI:** Đọc `HUONG_DAN_CLOUDFLARE_D1_2026.md` theo thứ tự từ A đến F.

## Có gì trong gói?

- `public/index.html`, `public/style.css`, `public/app.js`, `public/favicon.svg`: giao diện thân thiện với lớp 5, hỗ trợ điện thoại và máy tính.
- `src/worker.js`: API chạy trên Cloudflare Workers, đăng nhập an toàn, phân quyền ở máy chủ, sinh đề và chấm bài.
- `migrations/`: sơ đồ D1 cho tài khoản, lớp, bài làm, câu hỏi, thống kê, luyện viết.
- `seed/`: 1.259 câu hỏi với 6 kiểu (`467 trắc nghiệm + 431 điền từ + 89 ghép cặp + 82 sắp xếp + 52 phân loại + 138 chọn có sẵn`) và 30 bài tự luận.
- `data/RELEASE_AUDIT.json`: báo cáo số lượng và những điểm cần tiếp tục kiểm duyệt.
- `scripts/build_seed.py`: tái tạo các SQL seed và rà soát kho dữ liệu.
- `tests/integration.test.mjs`: kiểm thử backend phân quyền, đề thi, bài giao và bài viết.
- `wrangler.jsonc`: thay ID cơ sở dữ liệu trước khi triển khai.

## Phân quyền

| Vai trò | Quyền |
|---|---|
| Admin | Xem/sửa/quản lý toàn hệ thống, tài khoản giáo viên, lớp và ngân hàng. |
| Giáo viên | Tạo lớp, tạo học sinh, giao bài, xem đúng/sai 6 dạng, tình hình làm bài, xuất CSV, chấm tự luận, **chỉ lớp thuộc quyền**. |
| Học sinh | Học 15 chuyên đề, luyện 6 dạng, thi 30 câu/30 phút, làm bài giao, luyện lại lỗi sai, luyện viết và xem phản hồi. |

Tài khoản mặc định là `admin` và `giaovien`. Mật khẩu ban đầu do chủ hệ thống chỉ định, được nhập qua Cloudflare Secrets **không cài cứng**. Hai tài khoản buộc đổi mật khẩu ở lần đăng nhập đầu tiên.

## Lệnh kiểm tra cục bộ

```bash
npm install
npm run check
```

## Ghi chú chất lượng học liệu

Số câu 1.259 và 30 đề viết là bản dữ liệu đã chốt theo yêu cầu của chủ hệ thống. Kiểm tra tự động xác nhận duy nhất mã câu, dữ liệu đủ định dạng và seed SQL chạy được trên SQLite. Trong `data/RELEASE_AUDIT.json` có **16 nhóm nghi ngờ trùng câu dẫn** và **464 bản ghi còn thiếu xác minh quyền sử dụng**. Chúng được giữ lại theo yêu cầu chốt toàn bộ, không nên suy diễn đã được kiểm định sư phạm độc lập. Rà soát trước khi mở rộng sử dụng thật.
