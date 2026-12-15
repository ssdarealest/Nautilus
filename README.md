# Nautilus · MVP v2

[![Kiểm thử](https://github.com/ssdarealest/Nautilus/actions/workflows/check.yml/badge.svg)](https://github.com/ssdarealest/Nautilus/actions/workflows/check.yml)

Sổ thu chi tiếng Việt cho cá nhân và gia đình. Ghi giao dịch bằng đồng Việt Nam, kiểm tra ngân sách, theo dõi mục tiêu và xem biến động dòng tiền. Trợ lý dùng quy tắc chạy trên máy, không kết nối ngân hàng và không tư vấn đầu tư.

## Thay đổi trong V2

- **TC02 · Hạn mức còn thiếu.** Ghi chi cho một nhóm chưa có ngân sách trong tháng hiện tại. Nautilus lưu giao dịch trước và hỏi bạn có muốn đặt hạn mức cho nhóm đó. Chọn **Đặt hạn mức** để nhập trực tiếp hoặc **Để sau** để ẩn gợi ý của nhóm này trên các màn hình chính trong phiên hiện tại. Bạn vẫn có thể mở chuông hoặc mục Ngân sách để đặt sau. Giao dịch chưa phân loại cần chọn nhóm trước.
- **TC03 · Chi phí âm hoặc bằng 0.** Giao dịch bị từ chối với thông báo “Số tiền phải lớn hơn 0.” Ô số tiền được đánh dấu để sửa ngay. Số dư ban đầu và thu nhập dự kiến vẫn cho phép nhập 0.
- **TC05 · Ngưỡng 80%.** Thẻ ngân sách và thông báo dùng cùng cách hiển thị, tối đa ba chữ số thập phân. Với hạn mức 100.000 ₫, chi 80.000 ₫ hiển thị 80%, thêm 1 ₫ hiển thị 80,001%. Chênh lệch nhỏ hơn độ chính xác hiển thị sẽ dùng “trên” hoặc “dưới” ở mốc 80% và 100%. Điều kiện cảnh báo dùng số tiền gốc.

Bản V2 đọc được sổ V1. Hãy sao lưu trước khi nâng cấp, sau đó đóng các tab cũ và mở lại cùng địa chỉ. Bản [V1](https://github.com/ssdarealest/Nautilus/tree/release/mvp-v1) được giữ để đối chiếu.

## Chạy bản thử

1. Cài **Node.js 24 LTS** từ [nodejs.org](https://nodejs.org/).
2. Mở [GitHub Actions](https://github.com/ssdarealest/Nautilus/actions/workflows/check.yml), chọn lần chạy thành công trên `main` rồi tải **Nautilus-MVP-v2** trong phần Artifacts. GitHub yêu cầu đăng nhập để tải. Giải nén toàn bộ thư mục.
3. Trên Windows, mở `Start-Nautilus.cmd`. Trên hệ điều hành khác, chạy `node apps/server/index.mjs` trong thư mục đã giải nén.
4. Truy cập [http://127.0.0.1:4173](http://127.0.0.1:4173) trên cùng thiết bị. Giữ cửa sổ máy chủ mở trong lần tải đầu. Đừng mở trực tiếp file HTML.
5. Bạn đang xem **dữ liệu mẫu**. Chọn **Tạo sổ riêng** để khởi tạo một sổ trống và mật khẩu riêng. Không nhập dữ liệu thật vào bản thử nếu chưa đánh giá mức bảo mật phù hợp.

Bản mã nguồn tải từ nút Code khác với bản đóng gói. Để thử nhanh từ mã nguồn với Node.js từ 24.12, chạy `node scripts/build.mjs` rồi `node apps/server/index.mjs`. Các chức năng cơ bản không cần tải thêm thư viện. OCR cần các phụ thuộc và mô hình ở phần dưới.

## Thử trong 5 phút

| Thao tác | Kết quả cần thấy |
| --- | --- |
| Tạo sổ với số dư 1.000.000 ₫, thu nhập dự kiến 2.000.000 ₫, ăn uống 100.000 ₫ | Số dư 1.000.000 ₫, không cộng lương dự kiến |
| Ghi “Cà phê sáng” 35.000 ₫ | Tự chọn Ăn uống, ngân sách 35%, còn 965.000 ₫ |
| Đổi danh mục thành Giải trí rồi nhập “ca phe sang 02” | Gợi ý Giải trí. Hủy bản nháp để giữ nguyên số dư |
| Thêm khoản 10.000 ₫ có ghi chú trống | Báo Chưa phân loại và cho sửa ngay trên dòng giao dịch |
| Quét hóa đơn hoặc đọc “Cà phê 35 nghìn” | Kiểm tra và sửa trước khi tích xác nhận. Hủy sẽ không ghi sổ |
| Thêm mục tiêu 2.000.000 ₫, dành 100.000 ₫ | Tiến độ 5%, số dư khả dụng giảm 100.000 ₫. Tổng chi không đổi |
| Đặt lịch Internet đến hạn hôm nay rồi chọn Ghi nhận đã trả | Nhắc nhở biến mất sau khi xác nhận khoản chi |
| Chọn Báo cáo → Tuần hoặc Tháng → Kỳ trước | Xem biểu đồ và chênh lệch. Nút In / PDF mở hộp thoại in hệ thống |
| Tải bản sao trong Thiết lập, khóa sổ và mở lại | Dữ liệu vẫn còn. Thử khôi phục trên một hồ sơ trình duyệt trống |

## Quy tắc tính

- Số dư khả dụng bằng số dư ban đầu cộng thu thực nhận, trừ chi thực tế và tiền đang dành cho mục tiêu. Cho phép thiết lập thu nhập hoặc số dư ban đầu bằng 0. Mọi giao dịch và hạn mức phải là số nguyên dương.
- Ngân sách áp dụng theo tháng dương lịch. Cảnh báo sớm khi đã chi **trên 80%** và số thứ tự ngày **nhỏ hơn 2/3** số ngày trong tháng. Mức mỗi ngày tính từ ngày mai, làm tròn xuống và thấp nhất bằng 0.
- Cuối tháng, khi thu thực nhận lớn hơn chi, trợ lý lấy mức thấp nhất giữa chênh lệch thu chi, phần còn của tổng hạn mức và số dư khả dụng. Nếu có mục tiêu chưa đạt, gợi ý không vượt phần còn thiếu của mục tiêu đầu tiên. Việc ghi khoản để dành cần người dùng thực hiện.
- Gợi ý hạn mức dựa trên trung bình của 2–3 tháng đã kết thúc liên tiếp vượt hạn mức hiện tại. MVP chưa lưu lịch sử thay đổi hạn mức.
- Chi bất thường trong 7 ngày gần đây được so với 3 lần trung vị của ít nhất 5 khoản cùng nhóm trong 90 ngày trước giao dịch. Tuần bắt đầu từ thứ Hai. Báo cáo kỳ hiện tại so với toàn bộ kỳ trước.
- Chuông nhắc trong ứng dụng khi sổ đang mở. Hóa đơn xuất hiện trước 3 ngày, mục tiêu chưa xong trước 14 ngày. Ngày 31 được đưa về ngày cuối tháng ngắn hơn. Chưa gửi thông báo nền khi trình duyệt đóng.
- Sửa danh mục giúp ghi nhớ cụm từ theo chiều thu hoặc chi, bỏ dấu và các số đứng riêng. Giọng nói cần trình duyệt có bộ nhận diện `vi-VN` tại máy. Chức năng này sẽ báo không hỗ trợ nếu máy thiếu mô hình. OCR ưu tiên dòng tổng tiền, đôi khi phải nhập tay.

## Bảo vệ dữ liệu

Mỗi origin và hồ sơ trình duyệt có một sổ trong IndexedDB. Sổ được mã hóa AES-GCM 256 bit với IV ngẫu nhiên cho từng lần ghi. Khóa không xuất được, dẫn xuất bằng PBKDF2-SHA256, 600.000 vòng và salt ngẫu nhiên. Khóa sổ sau 10 phút không tương tác. Khi hai tab cùng ghi, tab cũ bị từ chối để tránh ghi đè.

Ứng dụng chỉ gửi yêu cầu GET cho tài nguyên tĩnh cùng nguồn. Không tải giao dịch, ảnh hóa đơn hoặc âm thanh lên máy chủ. Không yêu cầu tài khoản ngân hàng, mật khẩu ngân hàng hay OTP. Dịch vụ ngoại tuyến chỉ lưu tài nguyên ứng dụng. Không có đồng bộ đám mây, chia sẻ giữa thiết bị hoặc dịch vụ khôi phục mật khẩu.

**Sao lưu trước khi xóa dữ liệu trình duyệt, thay tên miền hoặc đổi cổng.** Trong Thiết lập, chọn Tải bản sao mã hóa. Trên trình duyệt trống chọn Tạo sổ riêng → Khôi phục bản sao. Bản in và PDF do người dùng tạo nằm ngoài vùng mã hóa của ứng dụng. Không công khai bản sao hoặc báo cáo.

Máy chủ thử nghiệm chỉ lắng nghe tại `127.0.0.1`. Muốn mở trên điện thoại, phục vụ nội dung `dist/` tại gốc một tên miền riêng qua HTTPS, có đúng MIME cho JS và WASM. Dùng cấu hình mẫu trong `deploy/Caddyfile`. Không dùng HTTP trên LAN. Ứng dụng chưa được kiểm toán an toàn độc lập.

## Phát triển

Yêu cầu Node.js từ 24.12, pnpm 11.25.0. Trên Ubuntu hoặc Debian, cài `tesseract-ocr-eng` và `tesseract-ocr-vie`. Trên hệ điều hành khác đặt `TESSDATA_PREFIX` trỏ tới thư mục chứa `vie.traineddata` và `eng.traineddata`.

```sh
pnpm install
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:browser
pnpm start
```

Đặt `REQUIRE_OCR=1` để bắt buộc có OCR khi build và khi chạy kiểm thử trình duyệt. `pnpm check` chạy các tác vụ qua Turborepo. `pnpm dev` dựng lại bản web và chạy máy chủ. Sau khi thay đổi mã, đóng các tab cũ để service worker mới có thể kích hoạt.

| Thư mục | Trách nhiệm |
| --- | --- |
| `apps/web` | Giao diện, phiên mở khóa, nhập liệu, bộ nhớ đệm ngoại tuyến |
| `apps/server` | Phục vụ tệp tĩnh trên máy cá nhân |
| `packages/shared` và `packages/protocol` | Tiền, ngày, kiểu dữ liệu và kiểm tra đầu vào |
| `packages/finance` | Phân loại, nhận diện số tiền, báo cáo và trợ lý |
| `packages/crypto` và `packages/client-schema` | Mã hóa và ghi nguyên tử vào IndexedDB |
| `tests` | Kiểm thử nghiệp vụ, mã hóa và hành trình trình duyệt |

Cấu trúc kế thừa cách chia ứng dụng và gói nghiệp vụ từ HomeDash. Mỗi thay đổi dùng Conventional Commits với scope của phần chịu trách nhiệm.
