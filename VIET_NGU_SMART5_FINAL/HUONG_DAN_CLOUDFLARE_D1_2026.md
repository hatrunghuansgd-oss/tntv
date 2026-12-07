# HƯỚNG DẪN TRIỂN KHAI VIỆT NGỮ SMART 5 V4.0 LÊN CLOUDFLARE WORKERS + D1

**Ngày biên soạn:** 19/11/2026  
**Phạm vi:** website luyện Tiếng Việt lớp 5, 1.259 câu hỏi theo 6 kiểu, 30 bài luyện viết, quản lý giáo viên – lớp – học sinh.  
**Cách triển khai:** Cloudflare **Workers + Static Assets + D1** bằng **Wrangler CLI**. Không phải bản chỉ tải HTML lên Pages; website cần máy chủ để đăng nhập, phân quyền và lưu điểm.

> **Lưu ý trước khi bắt đầu:** Tài khoản Cloudflare chưa được kết nối trong phiên làm việc này. Bộ mã đã vượt qua kiểm thử cục bộ bằng SQLite, nhưng việc chạy trên Cloudflare của bạn phải thực hiện theo các bước dưới đây. Toàn bộ 1.259 câu được giữ theo yêu cầu; chưa có biên bản thẩm định sư phạm hoặc xác nhận bản quyền cho từng câu. Cần hoàn tất rà soát quyền sử dụng trước khi mở đại trà.

## A. Phân biệt các tệp trong gói

| Tệp/thư mục | Công dụng |
|---|---|
| `public/` | Giao diện học sinh, giáo viên, quản trị. **Chỉ thư mục này** là static assets công khai. |
| `src/worker.js` | Máy chủ API, mật khẩu, kiểm tra quyền, sinh đề, chấm điểm, thống kê. |
| `migrations/0001_init.sql` | Tạo bảng tài khoản, lớp, học sinh, câu hỏi và lượt luyện. |
| `migrations/0002_writing.sql` | Tạo bảng luyện viết, bài nộp và chấm bài. |
| `seed/01_questions_frozen.sql` | Nhập 1.259 câu hỏi vào D1. |
| `seed/02_writing_frozen.sql` | Nhập 30 đề luyện viết. |
| `data/` | Dữ liệu gốc và báo cáo đóng băng; **không tải lên khu vực public**. |
| `wrangler.jsonc` | Khai báo tên Worker, cấu hình Static Assets và D1 binding `DB`. |
| `.dev.vars.example` | Mẫu biến bí mật phục vụ thử nghiệm trên máy. |
| `tests/` | Kiểm thử chức năng, phân quyền và tính điểm. |

### Yêu cầu chuẩn bị

- Một tài khoản Cloudflare đang sử dụng bình thường, có quyền tạo Workers và D1.
- Máy Windows 10/11, macOS hoặc Linux có **Node.js LTS 22+** và `npm`. Kiểm tra tại PowerShell/Terminal: `node --version`, `npm --version`.
- Giải nén toàn bộ gói ZIP vào một thư mục không có ký tự đặc biệt khó gõ, ví dụ `D:\VIET_NGU_SMART5_FINAL`.
- Cài đặt mạng Internet, trình duyệt Chrome/Edge và terminal PowerShell / Windows Terminal.
- Quyền chỉnh sửa `wrangler.jsonc` (VS Code hoặc Notepad).

## B. Triển khai website thật – từng bước

### Bước 1. Mở terminal tại đúng thư mục

Trên Windows, mở thư mục đã giải nén, nhấn vào thanh địa chỉ Explorer, nhập `powershell` rồi Enter. Xác nhận có các thư mục `public`, `src`, `migrations`, `seed` và `wrangler.jsonc`.

Chạy:

```powershell
node --version
npm --version
npm install
```

Nếu báo không nhận `node` hoặc `npm`, cài Node.js bản LTS từ https://nodejs.org/ rồi mở terminal mới.

### Bước 2. Đăng nhập Cloudflare bằng Wrangler

```powershell
npx wrangler login
npx wrangler whoami
```

Trình duyệt bật trang Cloudflare để xác nhận quyền. Sau khi hoàn thành, `whoami` phải hiện tài khoản Cloudflare đang đăng nhập. Nếu tài khoản thuộc nhiều tổ chức, kiểm tra đúng account trước khi tạo D1.

### Bước 3. Tạo cơ sở dữ liệu Cloudflare D1 mới

```powershell
npx wrangler d1 create viet_ngu_smart5_db --location apac
```

Cloudflare trả kết quả có `database_name` và một UUID ở trường `database_id` (ví dụ minh họa: `12345678-1234-1234-1234-123456789abc` — không dùng UUID mẫu này). **Sao chép UUID thực tế.** Chỉ tạo một lần. Nếu tên database đã tồn tại, kiểm tra danh sách bằng `npx wrangler d1 list` rồi lấy đúng ID.

### Bước 4. Gắn D1 vào Worker

Mở tệp `wrangler.jsonc` bằng VS Code. Tìm phần:

```json
"d1_databases": [
  {
    "binding": "DB",
    "database_name": "viet_ngu_smart5_db",
    "database_id": "REPLACE_WITH_YOUR_D1_DATABASE_ID",
    "migrations_dir": "migrations"
  }
]
```

**Chỉ** thay `REPLACE_WITH_YOUR_D1_DATABASE_ID` bằng UUID thật nhận ở Bước 3. Giữ nguyên tên binding `DB` vì mã máy chủ đang gọi `env.DB`. Kiểm tra trường `assets.directory` là `./public` và `run_worker_first` có `/api/*`.

### Bước 5. Tạo các bảng dữ liệu D1 trên Cloudflare

Chạy:

```powershell
npx wrangler d1 migrations apply DB --remote
```

Wrangler hiển thị danh sách migration và có thể yêu cầu xác nhận; trả lời `Y` khi đúng cơ sở dữ liệu. Kết quả phải áp dụng cả `0001_init.sql` và `0002_writing.sql`.

Kiểm tra:

```powershell
npx wrangler d1 execute DB --remote --command "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;"
```

Phải có các bảng như `users`, `classrooms`, `question_bank`, `practice_sessions`, `practice_answers`, `writing_prompts`, `writing_submissions`.

### Bước 6. Nhập trọn ngân hàng 1.259 câu đã chốt

```powershell
npx wrangler d1 execute DB --remote --file ./seed/01_questions_frozen.sql
```

Tệp này chứa dữ liệu mẫu riêng cho ứng dụng, không có mật khẩu. **Không chạy lặp lại bừa bãi** trên database đã có dữ liệu, vì có thể báo trùng khóa; việc bổ sung câu sau này thực hiện trong mục Quản trị Ngân hàng câu hỏi.

Kiểm tra số câu:

```powershell
npx wrangler d1 execute DB --remote --command "SELECT COUNT(*) AS so_cau FROM question_bank;"
```

Kết quả mong đợi: `1259`.

### Bước 7. Nhập 30 đề luyện viết

```powershell
npx wrangler d1 execute DB --remote --file ./seed/02_writing_frozen.sql
npx wrangler d1 execute DB --remote --command "SELECT COUNT(*) AS de_viet FROM writing_prompts;"
```

Kết quả mong đợi: `30`.

### Bước 8. Đưa mã nguồn và giao diện lên Workers

```powershell
npx wrangler deploy
```

Wrangler sẽ xuất địa chỉ kiểu `https://viet-ngu-smart5.<ten-subdomain>.workers.dev`. Ghi lại đường dẫn này. Khi truy cập lần đầu, trang có thể báo chưa được cấu hình bí mật, vì Bước 9–10 chưa hoàn tất; điều này bình thường.

Nếu Wrangler báo Worker trùng tên, vào Cloudflare Dashboard > **Compute (Workers) > Workers & Pages** xem danh sách ứng dụng hoặc đổi `name` trong `wrangler.jsonc` trước khi deploy, đồng thời bảo đảm không sửa URL tùy tiện khi đã có học sinh dùng.

### Bước 9. Lưu mã thiết lập lần đầu một cách an toàn

Tạo một mã thiết lập riêng khó đoán gồm ít nhất 32 ký tự (ví dụ PowerShell: `-join ((48..57)+(65..90)+(97..122) | Get-Random -Count 40 | ForEach-Object {[char]$_})`). Không dùng chuỗi ví dụ trong hướng dẫn.

```powershell
npx wrangler secret put SETUP_TOKEN
```

Lệnh sẽ yêu cầu nhập nội dung vào terminal. **Dán mã bí mật do bạn vừa tạo, Enter.** Không cần thêm dấu nháy. Lưu mã này ở nơi an toàn để nhập vào màn hình *Kích hoạt lớp học* sau Bước 11; không gửi mã cho học sinh hoặc giáo viên.

### Bước 10. Đưa mật khẩu tài khoản mặc định vào Cloudflare Secrets

Chạy từng lệnh:

```powershell
npx wrangler secret put INITIAL_ADMIN_PASSWORD
npx wrangler secret put INITIAL_TEACHER_PASSWORD
```

Khi terminal chờ nhập, với **cả hai biến**, nhập **chính xác mật khẩu ban đầu mà bạn đã chỉ định trong yêu cầu xây dựng hệ thống**. Hai tài khoản mặc định lần lượt là **`admin`** và **`giaovien`**. Chú ý dấu `@`, `!` và chữ hoa/thường.

**Không** đưa mật khẩu vào `public/app.js`, `wrangler.jsonc`, tệp `.env` đem chia sẻ, Git hoặc bất kỳ HTML công khai nào. Worker chỉ lưu bản băm PBKDF2-SHA256 của mật khẩu vào D1 và bắt buộc đổi mật khẩu trong lần đăng nhập đầu tiên.

### Bước 11. Khởi tạo hai tài khoản

Mở địa chỉ `*.workers.dev` ở Bước 8. Giao diện sẽ hiện **Kích hoạt lớp học**. Nhập đúng mã `SETUP_TOKEN` ở Bước 9, chọn **Khởi tạo hệ thống**.

Hệ thống tạo một lần duy nhất hai tài khoản:

| Vai trò | Tên đăng nhập | Mật khẩu ban đầu |
|---|---|---|
| Quản trị toàn quyền | `admin` | Mật khẩu bạn đặt ở Bước 10 |
| Giáo viên mặc định | `giaovien` | Mật khẩu bạn đặt ở Bước 10 |

Nếu hệ thống báo đã khởi tạo, không cần và không thể khởi tạo lại bằng mã thiết lập. Nếu báo không đúng mã, kiểm tra Secret tên `SETUP_TOKEN`, không kiểm tra bằng cách in mã ra website.

### Bước 12. Thử đăng nhập và đổi mật khẩu ngay

Vào website, đăng nhập `admin`, nhập mật khẩu ban đầu. Trang yêu cầu **đổi mật khẩu**: nhập mật khẩu cũ và một mật khẩu mới riêng dài tối thiểu 12 ký tự. Thực hiện tương tự với `giaovien`. **Không giữ chung mật khẩu admin và giáo viên** sau khi kích hoạt.

Admin có quyền quản lý mọi lớp, mọi giáo viên, mọi học sinh và toàn bộ câu hỏi. Giáo viên chỉ được xem, tạo/sửa lớp thuộc quyền của họ và xem học sinh trong các lớp ấy. Học sinh chỉ xem bài và kết quả tài khoản của mình.

### Bước 13. Giáo viên tạo lớp và tài khoản học sinh

Đăng nhập bằng `giaovien` > mở **Lớp của tôi** > **Tạo lớp** > nhập tên như `5A - Năm học 2026–2027`. Mở lớp > **Thêm học sinh** > nhập tên học sinh.

Hệ thống tạo tài khoản/mật khẩu ban đầu cho học sinh và hiển thị để giáo viên bàn giao riêng cho từng em. Không công khai toàn bộ danh sách mật khẩu lên bảng lớp hoặc nhóm chat. Có nút đặt lại mật khẩu trong trường hợp học sinh quên.

### Bước 14. Giao bài, luyện và theo dõi tiến độ

Giáo viên vào lớp > **Giao bài**: chọn dạng câu, chủ đề, cấp vòng, số lượng phù hợp. Học sinh đăng nhập sẽ thấy danh sách bài được giao và có thể tự ôn thêm hoặc thi thử.

Từ bảng lớp, bấm vào tên học sinh để xem: tổng lượt luyện, lượt đang làm, số câu đúng–sai theo 6 dạng, tỉ lệ đúng theo chuyên đề, đề đã nộp và phần luyện viết. Xuất CSV để tổng hợp, đối chiếu và lập kế hoạch bồi dưỡng.

**Lưu ý:** Khi xem kết quả thi, học sinh chỉ thấy lời giải sau khi nộp; giáo viên có dữ liệu chi tiết từng câu để hỗ trợ ôn tập.

### Bước 15. Thử nghiệm phân quyền bắt buộc trước khi phát cho học sinh

1. Đăng nhập `giaovien` tạo lớp `5A`, thêm một học sinh. Thực hiện bài 5 câu; kiểm tra số câu đúng sai ở bảng báo cáo.
2. Từ `admin`, tạo thêm một giáo viên khác, đăng nhập giáo viên ấy và tạo lớp `5B`.
3. Xác nhận giáo viên 5B **không thể xem** lớp 5A hoặc báo cáo của học sinh 5A bằng thao tác trên giao diện *và* truy cập API (máy chủ phải trả về `403`).
4. Đăng nhập học sinh, kiểm tra đã làm bài, câu bị sai, bài được giao và bài tự luận.
5. Chấm một bài viết bằng giáo viên cùng lớp; học sinh nhìn thấy phản hồi sau khi giáo viên lưu.
6. Dùng điện thoại và máy tính kiểm tra bảng câu hỏi; kéo thả/ghép cặp phải hoạt động tốt.
7. Kiểm tra câu hỏi/đáp án trước khi dùng diện rộng, nhất là các câu nguồn PDF chưa có xác nhận quyền sử dụng.

### Bước 16. Sao lưu dữ liệu và bảo trì

Sao lưu D1 theo lịch riêng, đặc biệt trước khi đổi mã hoặc nhập thêm học liệu:

```powershell
npx wrangler d1 export DB --remote --output ./sao_luu_viet_ngu_smart5.sql
```

File sao lưu chứa thông tin học sinh và lịch sử học, phải lưu riêng tư, không phát trong ZIP công khai. Không ghi đè database chính bằng tệp xuất mà chưa thử trên môi trường kiểm thử. Cloudflare cũng có tính năng Time Travel, tùy hạn mức theo gói.

Để cập nhật website khi không thay đổi cơ sở dữ liệu, chạy `npx wrangler deploy` lần nữa từ thư mục mã nguồn. Cập nhật câu hỏi qua mục quản trị sau khi đã thẩm định, tránh chạy lại toàn bộ seed.

## C. Thử nghiệm trên máy trước khi triển khai thật (tùy chọn)

Bản dành cho giáo viên/kỹ thuật viên có thể chạy tại localhost:

```powershell
# Trước tiên đã cấu hình database_id ở Bước 4
npx wrangler d1 migrations apply DB --local
npx wrangler d1 execute DB --local --file ./seed/01_questions_frozen.sql
npx wrangler d1 execute DB --local --file ./seed/02_writing_frozen.sql
```

Sao chép `.dev.vars.example` thành `.dev.vars`, điền **SETUP_TOKEN** tự chọn và hai mật khẩu ban đầu vào máy cá nhân. Tệp `.dev.vars` chỉ phục vụ máy local, được `.gitignore` loại khỏi kho mã nguồn. Sau đó:

```powershell
npm run dev
```

Mở địa chỉ local được Wrangler in ra (thường là `http://localhost:8787`), rồi kích hoạt và đăng nhập theo Bước 11–14. Để kiểm tra tự động Node.js: `npm run check`. **Lưu ý**: dữ liệu `--local` và `--remote` là hai cơ sở dữ liệu khác nhau.

## D. Sự cố thường gặp và cách xử lý

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| `database_id` không hợp lệ | Chưa thay placeholder | Dán UUID được trả về sau lệnh `d1 create`. |
| `no such table: users` | Chưa chạy migrations hoặc dùng sai D1 | `npx wrangler d1 migrations apply DB --remote`. |
| Ngân hàng hiện `0 câu` | Chưa seed hoặc seed vào local thay remote | `d1 execute DB --remote --command "SELECT COUNT(*) FROM question_bank;"`, sau đó chạy seed ở Bước 6 nếu chưa có. |
| Không thấy màn hình kích hoạt hoặc báo đã thiết lập | Database đã có tài khoản | Đăng nhập admin; không khởi tạo lần hai. |
| `Mã thiết lập không hợp lệ` | Nhập sai SETUP_TOKEN | Kiểm tra Secret trên Worker; không in mã ra HTML. |
| Đăng nhập lỗi | Mật khẩu sai, hoặc tài khoản bị khóa tạm | Nhập đúng chữ hoa/thường; đợi 15 phút sau nhiều lượt sai liên tiếp. |
| Giáo viên không thấy lớp khác | Phân quyền chính xác | Đây là hành vi có chủ đích. Admin xem toàn bộ lớp. |
| Câu hỏi mới chưa vào đề | Chưa xuất bản, chưa đủ lọc hoặc học sinh đang làm đề cũ | Kiểm tra trạng thái, dạng, chuyên đề; tạo một đề mới. |
| `Too many requests`/SQL limit | Vượt quota gói Free | Xem dashboard D1, Workers Analytics; tối ưu hoặc nâng gói phù hợp. |
| `workers.dev` chưa vào được | Đang deploy, không bật workers.dev hoặc nhầm tài khoản | Kiểm tra Cloudflare Dashboard và log `npx wrangler deploy`. |
| Lỗi JavaScript trên điện thoại | Trình duyệt cũ / bộ gõ | Thử Chrome/Edge/Safari bản mới, ghi mã câu và thiết bị khi báo lỗi. |

## E. Bảo mật, quyền và phạm vi cam kết

- **Quản trị** toàn quyền nhưng nên hạn chế số tài khoản admin và đổi mật khẩu ngay. Mật khẩu ban đầu chỉ tồn tại trong Cloudflare Secret và bản băm phía D1, không truyền cho học sinh.
- **Giáo viên** có quyền với chính lớp mình; mọi truy cập API đến lớp khác đều kiểm tra sở hữu tại máy chủ, không chỉ ẩn nút trên giao diện.
- **Học sinh** dùng tài khoản riêng; dữ liệu học tập, điểm số không công khai. Khi tạo học sinh, không nên thu thập ngày sinh, địa chỉ hoặc số điện thoại nếu không cần thiết.
- **Ngân hàng** được đóng băng đủ 1.259 câu theo yêu cầu; đóng băng dữ liệu **không đồng nghĩa** các câu đã được thẩm định sư phạm và quyền sử dụng. Cần rà soát trước khi phục vụ công khai.
- **Phần ôn luyện tương đương** cách thao tác thi đã công khai; website **không phải** website Trạng Nguyên chính thức và không dùng logo, mã thi, tài liệu bảo mật của đơn vị tổ chức.
- Tại thời điểm bàn giao, chưa có hoạt động triển khai trên Cloudflare của người dùng, chưa thử nghiệm tải đồng thời với hàng trăm học sinh và chưa thực hiện kiểm thử an ninh độc lập cho vận hành đại trà.

## F. Nguồn tài liệu Cloudflare chính thức được đối chiếu

1. Static Assets cho Workers: https://developers.cloudflare.com/workers/static-assets/
2. Cấu hình binding / Wrangler: https://developers.cloudflare.com/workers/wrangler/configuration/
3. D1 Wrangler CLI: https://developers.cloudflare.com/d1/wrangler-commands/
4. D1 migrations: https://developers.cloudflare.com/d1/reference/migrations/
5. Workers Secrets: https://developers.cloudflare.com/workers/configuration/secrets/
6. D1 limits: https://developers.cloudflare.com/d1/platform/limits/
7. D1 backup/Time Travel: https://developers.cloudflare.com/d1/reference/time-travel/
8. Worker Web Crypto: https://developers.cloudflare.com/workers/runtime-apis/web-crypto/

Các đường dẫn UI trên Cloudflare có thể được đổi tên theo từng phiên bản giao diện; các lệnh Wrangler ở trên là lộ trình chuẩn nhất để tái lập triển khai.
