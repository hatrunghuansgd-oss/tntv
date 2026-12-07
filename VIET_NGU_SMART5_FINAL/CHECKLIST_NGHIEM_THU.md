# CHECKLIST NGHIỆM THU VIỆT NGỮ SMART 5 – V4.0

**A. Đóng băng và dữ liệu**

- [ ] D1 có đúng 1.259 câu: 467 MCQ, 431 fill, 89 match, 82 order, 52 classify, 138 choose.
- [ ] Có 30 đề luyện viết.
- [ ] Từng câu được kiểm tra nội dung, đáp án, lời giải và quyền sử dụng; riêng 16 nhóm câu dẫn trùng cần kiểm tra có đúng là những tình huống cố ý khác nhau.
- [ ] Website tạo đề mới có đủ sáu dạng, không rò đáp án trước nộp bài.

**B. Học sinh**

- [ ] Học sinh đăng nhập và buộc đổi mật khẩu lần đầu; không xem thông tin của học sinh khác.
- [ ] Học chuyên đề, mở và hoàn thành từng dạng, lời giải hiển thị đúng chế độ.
- [ ] Thi thử 30 câu, 30 phút, điểm tối đa 300; thoát và vào lại không làm sai dữ liệu.
- [ ] Sổ lỗi sai, tiến độ, bài giáo viên giao và bài tự luận sử dụng bình thường.
- [ ] Nhập tiếng Việt Telex, dấu thanh, ghép nối, kéo thả hoạt động trên máy tính và điện thoại.

**C. Giáo viên**

- [ ] Tạo lớp, thêm học sinh, tạo tài khoản ban đầu, đặt lại mật khẩu và đổi trạng thái học sinh.
- [ ] Chỉ đọc/sửa lớp do mình phụ trách; truy cập API lớp khác bị từ chối.
- [ ] Giao bài, xem lượt luyện đang làm/chưa hoàn tất/đã xong; xem từng dạng đúng/sai, từng chuyên đề, xuất CSV.
- [ ] Xem bài tự luận của học sinh đúng lớp và gửi nhận xét/điểm.

**D. Quản trị**

- [ ] Admin xem toàn bộ lớp, giáo viên, học sinh, ngân hàng, báo cáo.
- [ ] Thêm, khóa, đặt lại mật khẩu tài khoản giáo viên.
- [ ] Sửa/ẩn câu, nhập câu mới qua quản trị sau kiểm duyệt.

**E. Kỹ thuật, an ninh và vận hành**

- [ ] Hai mật khẩu mặc định chỉ nhập Cloudflare Secrets; đổi ngay sau lần đăng nhập đầu.
- [ ] Trong DevTools Network không xuất hiện đáp án chuẩn trước khi nộp bài thi.
- [ ] Kết quả học sinh không truy cập được bằng tài khoản khác lớp.
- [ ] Sao lưu D1, kiểm tra khôi phục trên database thử nghiệm.
- [ ] Test trên desktop, Android và iOS; thử mạng yếu và tải lại giữa bài.
- [ ] Kiểm tra hạn mức Cloudflare và hiệu năng khi nhiều học sinh làm đồng thời.
- [ ] Có kế hoạch bảo vệ dữ liệu trẻ em và yêu cầu cấp quyền phù hợp.

**Trạng thái lúc bàn giao:** pass kiểm thử tự động cục bộ; chưa có xác nhận chạy thật trên Cloudflare, kiểm toán bảo mật độc lập, kiểm duyệt 1.259 nội dung bởi giáo viên hoặc kiểm thử tải lớn.
