# Nautilus V6.0 · Cài đặt, gia đình và kết nối

## Chọn nơi chạy

| Chức năng | Web tĩnh | Máy chủ Node với SYNC_DB |
| --- | --- | --- |
| Sổ cá nhân, nhập sao kê, xuất lịch và bảng tính | Có | Có |
| Tài khoản, thay mật khẩu, thu hồi phiên | Không | Có |
| Sổ gia đình và phân quyền | Không | Có |
| Tra cứu đơn hàng, gửi webhook | Không | Cần cấu hình riêng |

**Thử trên Windows.** Giải nén gói V6.0, cài Node.js 24 LTS từ 24.12, đóng máy chủ cũ rồi chạy `Start-Nautilus-Family.cmd`. Mở http://127.0.0.1:4173 trong hai hồ sơ trình duyệt riêng biệt. Trình chạy này bật đăng ký cục bộ trên máy và lưu SQLite ở `%LOCALAPPDATA%\Nautilus\family.sqlite`. Muốn dùng bản chỉ lưu trên trình duyệt, chạy `Start-Nautilus.cmd` mà không đặt SYNC_DB.

**Thử bằng Docker.** Chạy `pnpm install --frozen-lockfile` và `pnpm build` nếu đang dùng mã nguồn. Gói tải từ Actions có sẵn dist. Chạy `ALLOW_SIGNUP=1 docker compose up -d --build` trong Bash. Sau khi tạo đủ tài khoản dùng `ALLOW_SIGNUP=0 docker compose up -d`. Để truy cập khác thiết bị, dùng tên miền riêng, HTTPS và PUBLIC_ORIGIN trùng với địa chỉ bên ngoài. Xem hướng dẫn triển khai trong README. Không mở đăng ký công khai nếu chỉ chia sẻ trong gia đình.

## Thử nhanh với hai tài khoản

1. Trên cả hai trình duyệt, tạo sổ cá nhân rồi chọn **Đồng bộ → Tạo tài khoản Nautilus**. Mỗi người có mật khẩu tài khoản và cụm mở sổ riêng. Liên kết bản mã cá nhân với máy chủ là tùy chọn.
2. Người thứ nhất vào **Cài đặt → Gia đình → Tạo sổ gia đình**. Nhập tên và cụm mở sổ mới. Không dùng lại mật khẩu tài khoản hoặc cụm mở sổ cá nhân. Giữ cụm này tại nơi an toàn.
3. Mở sổ vừa tạo, mở **Thành viên và phân quyền** rồi mời đúng tên đăng nhập. Mặc định người nhận chỉ có quyền xem. Gửi cụm mở sổ qua kênh riêng. Lời mời chỉ hiển thị trong Nautilus.
4. Người thứ hai mở **Gia đình**, chọn **Tham gia** và mở sổ bằng cụm chung. Chủ sổ ghi một khoản chi 90.000 ₫. Người thứ hai bấm **Tải lại** để xem khoản này.
5. Chủ sổ cấp quyền sửa. Người thứ hai tải lại rồi ghi khoản 10.000 ₫. Tổng chênh lệch chung là −100.000 ₫ khi sổ bắt đầu trống. Số dư cá nhân không đổi.
6. Thu hồi quyền. Yêu cầu đọc hoặc sửa tiếp theo sẽ bị từ chối. Người đã xem có thể còn giữ bản cũ. Khi cần, chủ sổ đổi cụm mở sổ và gửi cụm mới cho những người còn lại.

| Quyền | Đọc | Thêm, sửa, xóa mọi khoản chung | Mời, đổi quyền, thu hồi, đổi cụm |
| --- | --- | --- | --- |
| Chủ sổ | Có | Có | Có |
| Được sửa | Có | Có | Không |
| Chỉ xem | Có | Không | Không |
| Đang chờ | Không | Không | Không |

Mỗi chủ sổ tạo tối đa 5 sổ, mỗi sổ tối đa 20 thành viên ngoài chủ sổ và 5.000 khoản. API ghi nhận gói yêu cầu tối đa 4 MiB. Chia sẻ cần kết nối máy chủ. Sổ chung hiển thị theo thời điểm mở hoặc tải lại. Nếu hai người sửa đồng thời, người lưu sau cần tải lại rồi nhập lại thay đổi. Người được sửa có thể thay đổi toàn bộ nội dung chung, hãy cấp quyền này cho người tin cậy. Bản sao cá nhân không chứa sổ gia đình. Sao lưu cơ sở dữ liệu trên máy chủ trước khi nâng cấp.

Máy chủ biết định danh, tài khoản sở hữu, quan hệ thành viên, quyền, trạng thái lời mời, phiên bản, dung lượng và bản mã. Tên gia đình và các khoản chung nằm trong bản mã. Khóa giải mã chỉ ở trong hộp thoại đang mở. Thu hồi quyền không xóa được ảnh chụp hay bản đã đọc. Đổi mật khẩu tài khoản sẽ kết thúc các phiên khác và giữ nguyên các cụm mở sổ.

## Nhập và xuất

- **Ví điện tử → Sao kê** nhận CSV UTF-8 phân cách bằng dấu phẩy hoặc chấm phẩy và XLSX chỉ chứa giá trị tại trang đầu. Tệp tối đa 5 MB, 60 cột và 1.000 giao dịch. Bỏ dòng tổng và giao dịch chưa hoàn tất trước khi nhập. Chuyển ô ngày dạng số Excel sang văn bản dd/mm/yyyy hoặc yyyy-mm-dd. Ghi giờ ở dạng HH:mm. Không có giờ sẽ dùng 00:00.
- Chọn ví nhận. Ghép cột ngày, số tiền, nội dung, loại và giờ. Có thể dùng riêng hai cột ghi nợ, ghi có với một giá trị dương mỗi dòng. Với số tiền có dấu, âm là chi và dương là thu. Đối chiếu từng khoản trước khi xác nhận. Khoản nghi trùng được bỏ chọn theo ngày, số tiền, ví, loại và ghi chú. Việc chọn nguồn không đăng nhập vào ví.
- **Ứng dụng → Lịch** xuất ICS một lần, gồm các kỳ hóa đơn còn lại trong 12 tháng tính từ tháng hiện tại và mục tiêu tương lai chưa xong. Mặc định ẩn tên và không xuất số tiền. Mở tệp trong Apple Calendar, hoặc chọn Nhập trong Google Calendar trên máy tính. Nhập lại có thể tạo bản trùng.
- **Ứng dụng → Excel và Google Sheets** xuất theo ngày. CSV và XLSX có dữ liệu rõ. Người dùng chọn nơi giữ và tự nhập tệp. Hãy kiểm tra quyền chia sẻ trước khi đưa lên đám mây.

## Cấu hình các dịch vụ tùy chọn

Chỉ quản trị viên máy chủ đặt biến môi trường. Không đưa khóa vào mã nguồn, tệp phát hành, địa chỉ trình duyệt hoặc ghi nhật ký. Ưu tiên kho bí mật của hệ thống triển khai. Dùng **Tài khoản → Mã tài khoản để cấu hình kết nối** để lấy ID chính xác. Cấu hình hiện tại hỗ trợ một tài khoản được chỉ định trên mỗi máy chủ. Khởi động lại máy chủ sau khi thay đổi.

| Biến | Công dụng |
| --- | --- |
| `CONNECTOR_ACCOUNT_ID` | ID tài khoản được phép dùng những kết nối của máy chủ. Bỏ trống sẽ tắt quyền. |
| `WALLET_MODE` | Mặc định sandbox. Chỉ đặt `production` khi được đối tác cấp quyền tương ứng. |
| `MOMO_PARTNER_CODE`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY` | Ký yêu cầu tra cứu MoMo theo orderId. |
| `ZALOPAY_APP_ID`, `ZALOPAY_KEY1` | Tra cứu ZaloPay theo app_trans_id với HMAC-SHA256. |
| `WEBHOOK_URL`, `WEBHOOK_TOKEN` | URL HTTPS do quản trị viên kiểm soát và bí mật dài ít nhất 16 ký tự. Đặt cả hai hoặc để trống cả hai. |

**Ví đối tác.** Người dùng xác nhận gửi một mã đơn hàng đến dịch vụ được chọn. Máy chủ xử lý mã và kết quả truy vấn ở dạng rõ trong bộ nhớ. Kết quả sandbox chỉ để kiểm tra. Với kết quả chính thức thành công, nhập thời điểm nhận tiền, kiểm tra bản nháp và xác nhận trước khi lưu. Không có chức năng đọc tự động lịch sử ví cá nhân, thanh toán hay chuyển tiền. Đối chiếu thời gian, phí và thực nhận với đối tác. Các bài kiểm thử dùng phản hồi giả lập.

**Webhook.** Dùng node Webhook của n8n với POST và Header Auth, đặt tên `X-Nautilus-Token` khớp WEBHOOK_TOKEN. Với Make hoặc hệ thống khác, kiểm tra cùng header trước khi xử lý. Dùng URL production của luồng đã bật khi triển khai thật. Chỉ đặt URL đích tin cậy, không dùng URL chuyển hướng. Chọn **Gửi thử** để kiểm tra với sự kiện `nautilus.test`. Sau đó chọn tháng, kiểm tra số liệu và tên miền đích, xác nhận gửi. Không có tác vụ chạy nền. Máy chủ và nơi nhận sẽ thấy số tổng của tháng. Kiểm soát quyền truy cập, thời gian giữ log và xử lý sự kiện trùng ở bên nhận. Ví dụ nội dung POST với dữ liệu giả lập

```json
{"event":"nautilus.monthly","version":1,"currency":"VND","month":"2026-12","income":100000,"expense":50000}
```

## Tài liệu đối chiếu

- [MoMo · Kiểm tra trạng thái](https://developers.momo.vn/v3/docs/payment/api/payment-api/query/)
- [ZaloPay · Truy vấn đơn hàng](https://docs.zalopay.vn/vi/docs/specs/order-query/) và [địa chỉ dịch vụ](https://developers.zalopay.vn/v2/general/overview.html)
- [n8n · Webhook](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/)
- [Google Calendar · Nhập tệp](https://support.google.com/calendar/answer/37118) và [Apple Calendar · Nhập lịch](https://support.apple.com/guide/calendar/icl1023/mac)
- [OWASP · Phân quyền](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
