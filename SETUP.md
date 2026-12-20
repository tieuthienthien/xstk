# Bật bảng xếp hạng cho bản GitHub (khoảng 10 phút)

Bảng xếp hạng lưu dữ liệu trong một Google Sheet của bạn, thông qua một đoạn Google Apps Script. Bạn chỉ làm một lần.

## Phần 1. Tạo Sheet và dán script

1. Vào https://sheets.new để tạo một Google Sheet mới, đặt tên tùy ý, ví dụ "XSTK xếp hạng".
2. Trong Sheet, bấm menu **Tiện ích mở rộng** (Extensions), chọn **Apps Script**.
3. Xóa hết code mẫu trong ô soạn thảo, mở file `apps-script/Code.gs` trong gói này, sao chép toàn bộ nội dung và dán vào.
4. Ở dòng đầu, đổi `DOI-MA-NAY-TRUOC-KHI-DEPLOY` thành một mã bí mật của riêng bạn (ví dụ `tmt-quan-tri-2026`). Đây là mã để bạn vào chế độ Quản trị trên web. Không đưa mã này cho ai.
5. Bấm biểu tượng đĩa mềm để lưu.

## Phần 2. Cấp quyền

1. Ở thanh trên, chọn hàm **authorize** trong ô chọn hàm, bấm **Chạy** (Run).
2. Google hỏi quyền: bấm **Xem lại quyền**, chọn tài khoản của bạn. Nếu hiện cảnh báo "Google chưa xác minh ứng dụng này", bấm **Nâng cao**, rồi **Đi tới ... (không an toàn)**, rồi **Cho phép**. Đây là script của chính bạn nên an toàn.

## Phần 3. Triển khai thành web app

1. Bấm **Triển khai** (Deploy), chọn **Tùy chọn triển khai mới** (New deployment).
2. Bấm biểu tượng bánh răng cạnh "Chọn loại", chọn **Ứng dụng web**.
3. **Thực thi với tư cách**: chọn **Tôi** (Me). **Ai có quyền truy cập**: chọn **Bất kỳ ai** (Anyone).
4. Bấm **Triển khai**, rồi **sao chép URL ứng dụng web** (kết thúc bằng `/exec`).

## Phần 4. Dán link vào web

1. Trên GitHub, mở repo, bấm file `config.js`, bấm biểu tượng cây bút để sửa.
2. Sửa thành: `window.XSTK_API = 'dán-URL-vừa-sao-chép-vào-đây';`
3. Bấm **Commit changes**. Sau khoảng một phút, tải lại trang web, tab **Xếp hạng** sẽ hiện.

## Dùng thử

- Đăng ký bằng họ tên, lớp, khóa, email `@st.ueh.edu.vn`, tên tài khoản và mật khẩu. Mã 6 số được gửi về email để xác nhận (thư có thể nằm trong mục Spam). Mỗi email chỉ có một tài khoản.
- Lần sau, hoặc trên máy khác, bạn đăng nhập bằng tên tài khoản và mật khẩu. Quên mật khẩu thì bấm **Quên mật khẩu** rồi nhập mã gửi về email.
- Mật khẩu được băm có muối trong Sheet, không ai đọc lại được mật khẩu gốc, kể cả bạn.
- Muốn quản trị: vào tab Xếp hạng, kéo xuống bấm **Quản trị viên**, nhập mã bí mật ở Phần 1. Bạn sẽ thấy email từng người, cờ nghi vấn gian lận và nút **Xóa tài khoản**.
- Dữ liệu nằm trong trang tính `users` của Sheet, bạn xem được trực tiếp.

## Lưu ý

- Mỗi lần sửa code Apps Script, phải chọn **Triển khai > Quản lý các lần triển khai > sửa > Phiên bản mới** thì mới có hiệu lực. URL giữ nguyên.
- Gmail thường gửi được khoảng 100 thư mỗi ngày. Nếu cả lớp đăng ký cùng một ngày mà hết lượt, web báo "hết lượt gửi mã". Khi đó bạn có thể đổi `VERIFY_EMAIL` thành `false` trong Code.gs để bỏ bước gửi mã (lúc này email không còn được xác minh, bạn tự xóa tài khoản giả trong chế độ Quản trị).
- Mã quản trị chỉ lưu trong script của bạn. Quên thì sửa lại trong Code.gs rồi triển khai phiên bản mới.


## Nếu bạn đã triển khai bản cũ

1. Mở Apps Script, dán đè toàn bộ `Code.gs` mới, nhớ đặt lại mã quản trị ở dòng đầu.
2. Bấm **Triển khai > Quản lý bản triển khai > biểu tượng bút > Phiên bản mới > Triển khai**. Link giữ nguyên.
3. Tài khoản tạo từ bản cũ chưa có mật khẩu, nên những người đó cần xóa và đăng ký lại.

## Cập nhật khi có bản mới của Code.gs

Nếu bản mới có sửa `apps-script/Code.gs` (ví dụ thêm đồng bộ tiến độ giữa các thiết bị):

1. Mở Apps Script của Sheet, xóa hết mã cũ trong `Mã.gs`, dán toàn bộ nội dung `Code.gs` mới, giữ nguyên dòng `ADMIN_KEY` của bạn rồi lưu.
2. Bấm **Triển khai → Quản lý các tùy chọn triển khai → biểu tượng cây bút → Phiên bản: Phiên bản mới → Triển khai**. Link `/exec` không đổi.
3. Khi upload web lên GitHub, **đừng upload đè `config.js`** nếu bạn đã dán link vào đó.
