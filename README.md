# Nautilus · MVP v6.0

[![Kiểm thử](https://github.com/ssdarealest/Nautilus/actions/workflows/check.yml/badge.svg)](https://github.com/ssdarealest/Nautilus/actions/workflows/check.yml)

Sổ thu chi tiếng Việt cho cá nhân và gia đình. Ghi giao dịch bằng đồng Việt Nam, kiểm tra ngân sách, theo dõi mục tiêu và xem biến động dòng tiền. Trợ lý dùng quy tắc chạy trên máy, không kết nối ngân hàng và không tư vấn đầu tư.

## Bắt đầu với V6.0

Mở **Cài đặt** bằng biểu tượng bánh răng. Chọn **Các mục cài đặt** trên điện thoại. Có thể chỉnh ngân sách, quản lý tài khoản, mở sổ gia đình, nhập sao kê ví, xuất lịch và bảng tính, cấu hình thiết bị hoặc kiểm tra bảo mật.

- [Hướng dẫn V6.0, phân quyền, cấu hình dịch vụ và dữ liệu chia sẻ](docs/settings-v6.md)
- Trên Windows, dùng `Start-Nautilus-Family.cmd` để thử hai tài khoản trên cùng máy. Web tĩnh chỉ hỗ trợ tính năng trên thiết bị.
- Lời mời không chia sẻ sổ cá nhân. Webhook gửi tổng thu chi theo tháng sau khi xác nhận. Đối soát đơn hàng chỉ khả dụng khi máy chủ có thông tin đối tác MoMo hoặc ZaloPay.

Số dư khả dụng là thông tin nổi bật nhất trong **Tổng quan**. Nhấn biểu tượng mắt để che số tiền và biểu đồ. Nhấn lại để xem. Chuyển tab bằng thanh điều hướng sẽ giữ bộ lọc đã áp dụng và kỳ báo cáo trong phiên. Để xem toàn bộ giao dịch, chọn **Đặt lại**. Khóa sổ sẽ xóa các điều kiện tìm kiếm của phiên.

- Nhấn **Thu tháng này** hoặc **Chi tháng này** để mở các giao dịch tương ứng. Chọn một dòng danh mục ở **Cơ cấu chi tiêu** để xem các khoản chi trong kỳ đang xem. Thao tác này thay bộ lọc cũ.
- Trên máy tính, nhấn nút cạnh tên trang để thu gọn hoặc mở rộng menu. Nautilus nhớ lựa chọn trên trình duyệt này. **Ghi nhanh** và **Thêm giao dịch** nằm ở đầu trang.
- Trên điện thoại, các thao tác nhanh nằm ngay dưới số dư. Cuộn qua biểu đồ lũy kế để xem giao dịch gần đây.

[Đọc báo cáo giao diện V5.3](docs/ui-audit-v5.3.md) · [Xem quy chuẩn thiết kế](DESIGN.md)

Ở **Tổng quan**, biểu đồ Chi lũy kế theo ngày cho biết bạn đã chi bao nhiêu từ đầu tháng đến từng ngày, bên cạnh cùng ngày của tháng trước. Đường tháng này dừng ở hôm nay. Ô có dấu gạch ngang trong bảng biểu thị ngày chưa tới hoặc không tồn tại. Số 0 có nghĩa là chưa ghi nhận chi tiêu.

- Bấm các biểu tượng trên biểu đồ để chuyển giữa **cột**, **đường** và **vùng**. Dùng phím mũi tên để đổi kiểu khi đang chọn một thẻ. Chuỗi thứ hai có vạch chéo trên biểu đồ cột hoặc nét đứt trên đường và vùng. Mở **Xem bảng số liệu** để đối chiếu số tiền chính xác.
- Tại **Cơ cấu chi tiêu**, đổi từ **tròn** sang **thanh ngang** để so sánh từng nhóm. Mỗi nhóm có số tiền và tỷ lệ trên tổng chi trong kỳ.
- Trong **Báo cáo**, chọn **Tuần** để xem theo ngày hoặc **Tháng** để xem từng nhóm tối đa bảy ngày. Biểu đồ sáu tháng kết thúc tại tháng đang xem.
- Bố cục tùy chỉnh cũ được giữ nguyên. Nếu chưa có thẻ Chi lũy kế, mở **Tùy chỉnh** và bật thẻ này.

### Dùng trên điện thoại

- Mở **Tiện ích** ở góc trên bên trái để tìm công nợ, dịch vụ, trợ lý, cài ứng dụng hoặc tùy chỉnh giao diện.
- Tại **Giao dịch**, nhập ghi chú hoặc thẻ rồi nhấn kính lúp. Nhấn biểu tượng thanh trượt để lọc theo ví, loại, danh mục và ngày. Số bên cạnh biểu tượng cho biết có bao nhiêu điều kiện nâng cao đang áp dụng. Chọn **Đặt lại** để bỏ lọc.
- Chạm tên danh mục ngay dưới số tiền để sửa nhanh. Trong biểu mẫu thêm giao dịch, nút lưu luôn ở cuối màn hình dọc. Khi nhập tệp, kiểm tra tên tệp trước khi chọn **Xem trước**.
- Khi số tiền quá dài, vuốt ngang trong bảng số liệu để đọc đủ các cột.

Tải bản sao mã hóa trước khi nâng cấp từ [V3.5](https://github.com/ssdarealest/Nautilus/tree/release/mvp-v3.5). Đóng các tab cũ rồi mở lại cùng địa chỉ trong cùng hồ sơ trình duyệt. Nautilus giữ định dạng sổ và bố cục đã chọn. Nếu đổi địa chỉ, hãy khôi phục sổ từ tệp hoặc đăng nhập vào đúng máy chủ của bạn.

- **Tổng quan** có bốn thao tác nhanh và giao dịch gần đây. Dùng biểu tượng mắt để che số tiền, chọn Tùy chỉnh để đổi bố cục, màu và giao diện theo hệ thống.
- **Ví của tôi → Sao kê** hiển thị dòng tiền thực từng tháng. Chuyển ví, giải ngân và trả nợ, điều chỉnh số dư và hoàn tiền đều làm thay đổi tiền trong ví. Ví dụ, mua hàng 100.000 ₫ tháng 11 rồi nhận hoàn 30.000 ₫ tháng 12 sẽ hiện hai dòng sao kê ở hai tháng. Báo cáo chi tiêu ghi 70.000 ₫ tại tháng mua.
- **Chỉ trên máy** là chế độ mặc định. Chạy gói tải về theo hướng dẫn bên dưới để dùng thử với sổ mẫu. Tùy chọn tài khoản cần máy chủ bật đồng bộ.

### Dùng một tài khoản trên hai thiết bị

Bản thử nghiệm có thể đặt trên máy chủ của nhà phát hành hoặc tự lưu trữ. Chưa có máy chủ công cộng mặc định. [Hướng dẫn cài đặt và khôi phục](deploy/README.md) bao gồm Docker Compose, HTTPS, Kubernetes và công cụ sao lưu. Với gói đã giải nén, chạy lệnh sau trong thư mục gốc để thử bằng hai hồ sơ trình duyệt riêng trên máy cá nhân.

```sh
docker compose up --build --wait
```

Mở đăng ký tạm thời theo hướng dẫn triển khai. Với PowerShell, đặt `$env:ALLOW_SIGNUP="1"` trước khi chạy lệnh trên, rồi đặt lại thành `"0"` và chạy lại sau khi đăng ký. Dùng [http://127.0.0.1:4173](http://127.0.0.1:4173) cho cả hai hồ sơ. Trên hai thiết bị thật, dùng cùng tên miền HTTPS.

1. Trên máy A, tạo sổ riêng. Vào **Đồng bộ**, tạo tài khoản với mật khẩu riêng khác cụm mở sổ. Chọn **Liên kết và tải bản mã hóa lên**. Chờ **Đã đồng bộ**.
2. Trên máy B chưa có sổ, chọn **Đồng bộ** và đăng nhập cùng tài khoản. Nhập cụm mở sổ tại thiết bị. Thử ghi một khoản rồi kiểm tra trên máy A bằng **Đồng bộ ngay**.
3. Máy lưu thay đổi vào IndexedDB trước, kiểm tra máy chủ khi mở sổ, sau khi ghi, khi có mạng, khi quay lại ứng dụng và định kỳ khi đang dùng. Toàn bộ bản mã được gửi mỗi lần cập nhật. Giới hạn mỗi gói là 32 MiB. Sổ vượt giới hạn vẫn lưu cục bộ nếu trình duyệt còn chỗ.
4. Nếu hai máy cùng sửa khi ngoại tuyến, **Có xung đột** cho phép tải từng bản rồi quyết định dùng bản nào. Không có tự ghép từng khoản. Bản bị thay được giữ tại **Đồng bộ → Bản giữ lại trên thiết bị**. Tải bản cần giữ ra ngoài trước khi xóa dữ liệu trình duyệt.
5. Mỗi tài khoản có một sổ trên từng máy chủ. Đăng xuất khóa sổ trên máy và thu hồi phiên. Ngắt liên kết dừng đồng bộ sổ hiện tại. Muốn đổi người dùng trên máy dùng chung, nên dùng hồ sơ trình duyệt riêng.

## Tính năng từ V3.5

Sao lưu trước khi chuyển từ [V3.1](https://github.com/ssdarealest/Nautilus/tree/release/mvp-v3.1) sang V3.5. Mở cùng địa chỉ trong cùng hồ sơ trình duyệt để đọc lại sổ cũ. Lần đầu cần mạng để tải các tài nguyên, kể cả OCR.

- **Tùy chỉnh** cho phép bật, ẩn và đổi vị trí 10 thẻ tổng quan bằng cách kéo thả hoặc dùng nút lên và xuống. Chọn 3 màu chủ đạo và giao diện sáng, tối hay theo hệ thống. Tùy chọn giao diện chỉ lưu trên trình duyệt này.
- **Mắt** che số tiền dạng đồng và ẩn các biểu đồ tương tác trên các màn hình chính. Hộp thoại xem và chỉnh sửa, tỷ lệ, lịch chi, văn bản người dùng, tệp xuất và bản sao vẫn cần được giữ riêng. Hãy khóa sổ khi rời máy.
- **Ghi nhanh** bằng nút trên trang chính hoặc phím `+`. Nhập “Ăn sáng 25k và xăng 50k”, chọn ví, chỉnh sửa và xác nhận. Trên điện thoại, vuốt giao dịch sang trái để sửa. Nhấn `Ctrl + K` hoặc `Cmd + K` để tìm thao tác.
- **Kế hoạch → Dịch vụ đăng ký** hiển thị tổng dự kiến từ hôm nay đến hết tháng thứ 12, gồm cả tháng hiện tại. Lịch thanh toán tính theo tháng và có thể tạm dừng. Với thời gian dùng thử miễn phí, đặt lần thu đầu tiên vào ngày bắt đầu trả phí. Các gợi ý dựa trên giao dịch cùng tên và ví trong hai tháng liền nhau, ngày chênh lệch tối đa ba. Kiểm tra trước khi bật lịch, tránh tạo trùng với lịch nhắc hóa đơn. Mọi lịch chỉ ghi sổ.
- **Báo cáo → Tháng** có lịch chi tiêu và xu hướng thu chi sáu tháng. Chọn ngày có giao dịch để lọc sổ. Màu đậm chỉ mức chi cao hơn so với các ngày trong tháng. Biểu đồ dùng chi ròng sau hoàn tiền. Báo cáo hiển thị trước tối đa 200 dòng, có thể mở toàn bộ trong sổ.
- **Trợ lý** giữ ngữ cảnh cho câu hỏi tiếp theo trong hộp thoại. Thử “Tháng trước đã chi bao nhiêu?”, “Nhóm nào nhiều nhất?”, “Nếu giảm khoản đó 20%?”. Kết quả chỉ là mô phỏng dựa trên số liệu đã ghi.
- **Cài ứng dụng** trong Cài đặt → Thiết bị có hướng dẫn cài PWA trên thiết bị hỗ trợ. Ứng dụng có lối tắt ghi nhanh, tra giao dịch và xem báo cáo. Chọn kiểm tra cập nhật khi có mạng. Nếu phiên bản cũ vẫn hoạt động, đóng các tab sau khi lưu và mở lại. Lời nhắc hệ thống cần cấp quyền, chỉ gửi khi mở sổ có nhắc nhở và tối đa một lần mỗi ngày trên thiết bị. Không có dịch vụ push nền.

## Thử V3.1

- **Ví của tôi** cho phép sửa ví phụ, kiểm tra số dư và đối soát kèm lý do. Chênh lệch chỉ điều chỉnh tiền trong ví. Chuyển hết số dư và tạm dừng các lịch liên quan trước khi lưu trữ ví. Có thể mở lại ví và xem giao dịch cũ.
- **Công nợ** ghi nhận tiền gốc đã vay hoặc cho vay, ngày hẹn và các lần thanh toán một phần. Khoản gốc thay đổi tiền trong ví, không tính vào thu chi. Tài sản ròng gồm tiền trong các ví, cộng phải thu, trừ phải trả. Tiền dành cho mục tiêu vẫn là tài sản.
- **Thêm giao dịch → Chia theo danh mục** cho phép chia 2 đến 20 nhóm chi. Số tiền các nhóm phải đúng bằng tổng. Mở lại giao dịch để ghi hoàn từng phần vào ví gốc. Báo cáo trừ phần hoàn vào ngày mua. Lịch sử hoàn giữ ngày thực nhận. CSV và Excel xuất phần chi ròng theo nhóm thành các dòng riêng, không thay thế bản sao đầy đủ.
- **Giao dịch** hỗ trợ thẻ, danh mục chi mới, gắn thẻ hoặc xóa hàng loạt trong 100 kết quả lọc mới nhất, đổi nhóm cho khoản chi đơn. Thùng rác giữ các giao dịch đã xóa trong sổ mã hóa.
- **Hoàn tác** quay lại thay đổi gần nhất trong phiên mở sổ. **Thiết lập → Khôi phục bản trước** dùng một bản dự phòng đã mã hóa, luân phiên tại mỗi lần ghi. Nhập đúng mật khẩu của bản đó. Tải bản sao riêng trước khi thay sổ, xóa dữ liệu trình duyệt hoặc nâng cấp. Các tệp nhập cần nhỏ hơn 100 MB đối với bản sao và tối đa 5 MB đối với bảng tính.
- **Kế hoạch** cho phép đặt ngày kết thúc, bao gồm ngày cuối nếu đó là ngày theo lịch.

## Dùng thử V3

Trước khi nâng cấp, tải bản sao mã hóa trong Cài đặt → Thiết bị. Đóng tất cả tab Nautilus rồi mở lại cùng địa chỉ. Nếu vẫn thấy V2, chờ tải xong, đóng và mở lại. Sổ V1 và [V2](https://github.com/ssdarealest/Nautilus/tree/release/mvp-v2) giữ nguyên số dư, giao dịch cũ thuộc ví Tiền mặt. Không dùng phiên bản cũ để ghi tiếp vào sổ đã nâng cấp.

| Nơi mở | Cách thử |
| --- | --- |
| Tổng quan | Xem dự chi, số dư cuối tháng và mức tham khảo mỗi ngày. Mở Cách tính dự báo để xem khoản đã trừ. Chọn Tối để đổi giao diện. |
| Ví của tôi | Thêm ví Ngân hàng với 0 ₫, ghi chuyển 200.000 ₫ từ Tiền mặt. Tổng khả dụng, thu chi và ngân sách giữ nguyên. |
| Kế hoạch | Tạo lịch thu hoặc chi hằng tuần hoặc tháng. Bật lịch bắt đầu hôm nay sẽ ghi ngay một lần. Tạm dừng rồi tiếp tục sẽ bỏ qua kỳ trong lúc dừng. |
| Mục tiêu tiết kiệm | Cập nhật tiền đã dành hoặc thời hạn. Mức cần dành tính lại theo số ngày và số tháng dương lịch còn lại, tính cả hôm nay. |
| Trợ lý | Hỏi “Tháng này chi nhiều nhất vào việc gì?” hoặc “Vì sao tháng này chi nhiều hơn tháng trước?”. Thử “Ăn sáng 25 nghìn, uống cà phê 30 nghìn và đổ xăng 50 nghìn”. Kiểm tra 3 khoản trước khi xác nhận tổng 105.000 ₫. |
| Giao dịch | Lọc theo ghi chú không dấu, ví, loại, danh mục và khoảng ngày. Nhập hoặc xuất CSV, XLSX ngay trên thiết bị. |
| Báo cáo | Chọn Tháng rồi lùi về kỳ trước để xem hạn mức có hiệu lực khi đó. Với các kỳ trước lần sửa đầu tiên trên V3, ứng dụng lấy mức gần nhất có sẵn từ sổ cũ làm mốc. |

### Giới hạn và cách tính

- Dự chi bằng tổng chi đã ghi chia cho số thứ tự ngày hiện tại rồi nhân số ngày trong tháng. Ước tính số dư cuối tháng tính thêm thu theo lịch và trừ phần lớn hơn giữa chi dự kiến còn lại và chi cố định chưa ghi. Mức mỗi ngày không tính trước khoản thu tương lai. Tổng hạn mức bằng tổng các nhóm có đặt ngân sách, kể cả khi bạn chỉ đặt một số nhóm.
- Lịch tự động chỉ chạy khi mở khóa, khi ghi thay đổi hoặc khi sổ đang mở sang ngày mới. Ngày 31 lùi về cuối tháng ngắn rồi trở lại ngày 31 khi có. Đừng tạo đồng thời lịch tự động và nhắc hóa đơn cho cùng một khoản. Các kỳ có cùng ngày, ví, loại, số tiền và ghi chú chuẩn hóa với khoản đã ghi sẽ được bỏ qua.
- Trợ lý dùng quy tắc tiếng Việt và số liệu trong sổ. Câu hỏi ngoài phạm vi có thể không hiểu đúng. Nhập tối đa 20 khoản, phân cách bằng dấu phẩy kèm khoảng trắng hoặc từ “và”. Sửa lại khoản nhận diện sai trước khi lưu. Không có dịch vụ AI bên ngoài.
- Dùng tệp đã xuất làm mẫu nhập. Trang đầu XLSX hoặc CSV UTF-8 có 7 cột theo thứ tự Ngày, Giờ, Loại, Số tiền, Danh mục, Ghi chú, Ví. Giữ ngày `YYYY-MM-DD` và giờ `HH:mm` dạng văn bản, dùng Thu hoặc Chi và tên ví có sẵn. Mỗi lần nhập tối đa 1.000 dòng, tệp 5 MB, chỉ dùng giá trị tĩnh. Dòng nghi trùng được bỏ chọn mặc định. Tệp xuất chỉ gồm các khoản thu chi thỏa bộ lọc, không chứa lịch, chuyển ví và cấu hình sổ.
- Kiểm thử hiệu năng với 100.000 dòng chỉ đo phần tổng hợp và cảnh báo trong bộ nhớ. Chưa xác minh toàn bộ giao diện và sao lưu ở quy mô này.

## Thay đổi trong V2

- **TC02 · Hạn mức còn thiếu.** Ghi chi cho một nhóm chưa có ngân sách trong tháng hiện tại. Nautilus lưu giao dịch trước và hỏi bạn có muốn đặt hạn mức cho nhóm đó. Chọn **Đặt hạn mức** để nhập trực tiếp hoặc **Để sau** để ẩn gợi ý của nhóm này trên các màn hình chính trong phiên hiện tại. Bạn vẫn có thể mở chuông hoặc mục Ngân sách để đặt sau. Giao dịch chưa phân loại cần chọn nhóm trước.
- **TC03 · Chi phí âm hoặc bằng 0.** Giao dịch bị từ chối với thông báo “Số tiền phải lớn hơn 0.” Ô số tiền được đánh dấu để sửa ngay. Số dư ban đầu và thu nhập dự kiến vẫn cho phép nhập 0.
- **TC05 · Ngưỡng 80%.** Thẻ ngân sách và thông báo dùng cùng cách hiển thị, tối đa ba chữ số thập phân. Với hạn mức 100.000 ₫, chi 80.000 ₫ hiển thị 80%, thêm 1 ₫ hiển thị 80,001%. Chênh lệch nhỏ hơn độ chính xác hiển thị sẽ dùng “trên” hoặc “dưới” ở mốc 80% và 100%. Điều kiện cảnh báo dùng số tiền gốc.

Bản V2 đọc được sổ V1. Hãy sao lưu trước khi nâng cấp, sau đó đóng các tab cũ và mở lại cùng địa chỉ. Bản [V1](https://github.com/ssdarealest/Nautilus/tree/release/mvp-v1) được giữ để đối chiếu.

## Chạy bản thử

1. Cài **Node.js 24 LTS** từ [nodejs.org](https://nodejs.org/).
2. Mở [GitHub Actions](https://github.com/ssdarealest/Nautilus/actions/workflows/check.yml), chọn lần chạy thành công trên `main` rồi tải **Nautilus-MVP-v6.0** trong phần Artifacts. GitHub yêu cầu đăng nhập để tải. Giải nén toàn bộ thư mục.
3. Trên Windows, mở `Start-Nautilus.cmd`. Trên hệ điều hành khác, chạy `node apps/server/index.mjs` trong thư mục đã giải nén.
4. Truy cập [http://127.0.0.1:4173](http://127.0.0.1:4173) trên cùng thiết bị. Giữ cửa sổ máy chủ mở trong lần tải đầu. Đừng mở trực tiếp file HTML.
5. Bạn đang xem **dữ liệu mẫu**. Chọn **Tạo sổ riêng** để khởi tạo một sổ trống và mật khẩu riêng. Không nhập dữ liệu thật vào bản thử nếu chưa đánh giá mức bảo mật phù hợp.

Bản mã nguồn tải từ nút Code khác với bản đóng gói. Để thử nhanh từ mã nguồn với Node.js từ 24.12, chạy `pnpm install --frozen-lockfile` rồi `pnpm dev`. Bản dựng đã có sẵn React, các thành phần shadcn/ui, biểu đồ và phông chữ. OCR cần các phụ thuộc và mô hình ở phần dưới.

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
| Tải bản sao trong Cài đặt → Thiết bị, khóa sổ và mở lại | Dữ liệu vẫn còn. Thử khôi phục trên một hồ sơ trình duyệt trống |

## Quy tắc tính

- Số dư khả dụng bằng tổng số dư ban đầu của các ví cộng thu thực nhận, trừ chi thực tế và tiền đang dành cho mục tiêu. Cho phép thiết lập thu nhập hoặc số dư ban đầu bằng 0. Mọi giao dịch và hạn mức phải là số nguyên dương.
- Ngân sách áp dụng theo tháng dương lịch. Cảnh báo sớm khi đã chi **trên 80%** và số thứ tự ngày **nhỏ hơn 2/3** số ngày trong tháng. Mức mỗi ngày tính từ ngày mai, làm tròn xuống và thấp nhất bằng 0.
- Cuối tháng, khi thu thực nhận lớn hơn chi, trợ lý lấy mức thấp nhất giữa chênh lệch thu chi, phần còn của tổng hạn mức và số dư khả dụng. Nếu có mục tiêu chưa đạt, gợi ý không vượt phần còn thiếu của mục tiêu đầu tiên. Việc ghi khoản để dành cần người dùng thực hiện.
- Gợi ý hạn mức dựa trên trung bình của 2–3 tháng đã kết thúc liên tiếp vượt hạn mức của từng tháng.
- Chi bất thường trong 7 ngày gần đây được so với 3 lần trung vị của ít nhất 5 khoản cùng nhóm trong 90 ngày trước giao dịch. Tuần bắt đầu từ thứ Hai. Báo cáo kỳ hiện tại so với toàn bộ kỳ trước.
- Chuông nhắc trong ứng dụng khi sổ đang mở. Hóa đơn xuất hiện trước 3 ngày, mục tiêu chưa xong trước 14 ngày. Ngày 31 được đưa về ngày cuối tháng ngắn hơn. Chưa gửi thông báo nền khi trình duyệt đóng.
- Sửa danh mục giúp ghi nhớ cụm từ theo chiều thu hoặc chi, bỏ dấu và các số đứng riêng. Giọng nói cần trình duyệt có bộ nhận diện `vi-VN` tại máy. Chức năng này sẽ báo không hỗ trợ nếu máy thiếu mô hình. OCR ưu tiên dòng tổng tiền, đôi khi phải nhập tay.

## Bảo vệ dữ liệu

Mỗi origin và hồ sơ trình duyệt có một sổ trong IndexedDB. Sổ được mã hóa AES-GCM 256 bit với IV ngẫu nhiên cho từng lần ghi. Khóa không xuất được, dẫn xuất bằng PBKDF2-SHA256, 600.000 vòng và salt ngẫu nhiên. Mặc định khóa sổ sau 10 phút không tương tác. Có thể đổi trong Cài đặt → Bảo mật. Khi hai tab cùng ghi, tab cũ bị từ chối để tránh ghi đè.

Khi bật đồng bộ, máy chủ cùng nguồn xử lý thông tin đăng nhập và lưu tên tài khoản, mật khẩu đã băm bằng scrypt, dấu băm phiên, phiên bản, thời gian và bản mã của sổ. Cụm mở sổ, ảnh hóa đơn và âm thanh không được gửi qua API. Dùng mật khẩu tài khoản và cụm mở sổ khác nhau. Người vận hành không có quy trình lấy lại cụm mở sổ. Chỉ mở địa chỉ mà bạn tin tưởng vì máy chủ cũng cung cấp mã chạy trong trình duyệt. Không nhập tài khoản ngân hàng, mật khẩu ngân hàng hay OTP. Dịch vụ ngoại tuyến chỉ lưu tài nguyên ứng dụng.

**Sao lưu trước khi xóa dữ liệu trình duyệt, thay tên miền hoặc đổi cổng.** Trong Cài đặt → Bảo mật, chọn Tải bản sao mã hóa. Trên trình duyệt trống chọn Tạo sổ riêng → Khôi phục bản sao. CSV, Excel, bản in và PDF do người dùng tạo nằm ngoài vùng mã hóa của ứng dụng. Không công khai bản sao hoặc báo cáo.

Máy chủ thử nghiệm chỉ lắng nghe tại `127.0.0.1`. Muốn mở trên điện thoại, phục vụ nội dung `dist/` tại gốc một tên miền riêng qua HTTPS, có đúng MIME cho JS và WASM. Dùng `deploy/Caddyfile.static` để chỉ phục vụ web tĩnh hoặc `deploy/Caddyfile` để kết nối máy chủ có đồng bộ. Không dùng HTTP trên LAN. Ứng dụng chưa được kiểm toán an toàn độc lập.

## Phát triển

Yêu cầu Node.js từ 24.12, pnpm 11.25.0. Trên Ubuntu hoặc Debian, cài `tesseract-ocr-eng` và `tesseract-ocr-vie`. Trên hệ điều hành khác đặt `TESSDATA_PREFIX` trỏ tới thư mục chứa `vie.traineddata` và `eng.traineddata`.

```sh
pnpm install
pnpm test
pnpm build
pnpm exec playwright install chromium webkit
pnpm test:browser
pnpm test:mobile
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
