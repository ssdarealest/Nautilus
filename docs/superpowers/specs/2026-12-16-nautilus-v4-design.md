# Nautilus V4 · Ghi nhanh và dùng chung sổ trên nhiều thiết bị

Đề xuất ngày 16/12/2026 dựa trên V3.5. Tài liệu phân biệt yêu cầu đã chọn và những quyết định kỹ thuật đề xuất cho bản thử nghiệm.

## Mục đích

Người ghi chép chi tiêu cần mở điện thoại để biết mình còn bao nhiêu, ghi một khoản và xem lại chính sổ đó trên máy tính. Một lần mất mạng hay hai máy cùng sửa không được âm thầm làm mất giao dịch. Sổ cá nhân vẫn dùng được trên một thiết bị mà không cần lập tài khoản.

Chủ dự án muốn giao diện gọn như các ứng dụng tài chính Việt Nam, tham khảo ZaloPay, MoMo và MBBank, giữ Tổng quan, có sáng và tối. Tài khoản chung cho các thiết bị của cùng một người, hỗ trợ dịch vụ do nhà phát hành vận hành và tự lưu trữ bằng container. Ưu tiên bảo mật và tốc độ. Các lựa chọn chi tiết dưới đây do nhóm phát triển đề xuất.

## Trải nghiệm

1. **Tổng quan** đặt số dư khả dụng và nút ẩn tiền ở đầu. Dòng dưới ghi thu, chi trong tháng và tiền đã dành riêng. Bốn thao tác thường dùng là Ghi nhanh, Thêm giao dịch, Ví của tôi và Tìm giao dịch. Giao dịch gần đây đi trước phân tích sâu trên điện thoại. Giữ biểu đồ cơ cấu, tiến độ ngân sách, dự báo, mục tiêu và thiết lập của người đã tùy chỉnh bố cục.
2. **Điều hướng** giữ Tổng quan, Giao dịch, Ngân sách, Kế hoạch và Báo cáo. Thanh dưới điện thoại, cột bên trên máy tính. Giữ lối vào thiết lập, khóa sổ, thông báo và đồng bộ trên cả hai. Đưa chức năng ít dùng vào đúng ngữ cảnh.
3. **Giao dịch** có tên, thời điểm, ví, nhóm sửa trực tiếp và tiền căn phải. Khi trỏ chuột, cả hàng đổi nền nhẹ. Nút tên để trong suốt. Mục đang chọn trong thanh bên có nền và chữ tương phản, bỏ vạch nhấn thừa. Giữ viền khi dùng bàn phím. Tên dài được xuống dòng, ưu tiên đủ dấu và số tiền.
4. **Hình thức** dùng nền phẳng, xanh biển sâu, khoảng cách theo nhịp 8 px, số có độ rộng đều và biểu tượng nét nhất quán. Bỏ sóng trang trí, nền chuyển màu và bóng dày. Sáng, tối, tự đổi theo hệ thống ở cả màn khóa, hộp thoại và trang chính. Giữ các màu tùy chọn. Vùng chạm chính 48 px. Chữ thường có độ tương phản tối thiểu 4,5 trên 1. Thu và chi có dấu cộng trừ.
5. **Sao kê ví** mở từ Ví của tôi. Chọn ví và tháng, xem số đầu kỳ, tiền vào, tiền ra, số cuối kỳ và từng biến động. Tính tiền hoàn vào ngày nhận thực, chuyển ví ở cả hai bên, khoản nợ, trả nợ và điều chỉnh ở đúng ví. Giữ quy tắc báo cáo chi phí hiện tại là trừ hoàn tại ngày mua. Tiền dành cho mục tiêu vẫn nằm trong ví. Số cuối kỳ hiện tại khớp chức năng Đối soát. Giữ xuất giao dịch CSV và XLSX hiện có.
6. **Trạng thái** ghi rõ Chỉ trên máy, Đang đồng bộ, Đã đồng bộ, Chờ kết nối, Cần đăng nhập hoặc Có hai bản khác nhau. Chỉ hiển thị thành công sau phản hồi của máy chủ. Sổ mẫu ở riêng, không được tải lên.

## Kiến trúc và lựa chọn

- **Chọn lưu trên máy trước và đồng bộ bản mã hóa theo phiên bản.** V3.5 đã có gói AES-GCM, khóa cục bộ, IndexedDB và bản trước. Lưu vào máy trước để giao diện phản hồi ngay. Truyền cả gói dễ kiểm tra tính toàn vẹn nhưng tốn băng thông khi sổ lớn. Gom nhiều lần ghi gần nhau, dùng mã phiên bản để tránh tải lại bản không đổi.
- **Phương án lưu giao dịch trực tiếp tại API** thuận tiện cho báo cáo máy chủ nhưng cần thay đổi cơ chế ngoại tuyến và phạm vi máy chủ được đọc dữ liệu.
- **Phương án hợp nhất tự động từng dòng** giảm dung lượng truyền. Xóa, hoàn tiền, chuyển ví và ghi định kỳ cần quy tắc xử lý đồng thời riêng. V4 giữ cả hai bản khi có tranh chấp để người dùng quyết định.

Giữ cấu trúc monorepo. Nghiệp vụ sao kê nằm trong packages/finance. Trình duyệt chịu trách nhiệm mã hóa, kiểm tra sổ và điều phối đồng bộ. Máy chủ Node phục vụ giao diện và API cùng nguồn, dùng SQLite trên ổ bền vững cho bản thử nghiệm một tiến trình. Giữ nguyên định dạng sổ cũ.

## Tài khoản và bảo vệ dữ liệu

- Mỗi tài khoản có một sổ. Đăng ký tự nguyện bằng tên và mật khẩu Nautilus riêng. Máy chủ lưu hàm băm mật khẩu có muối riêng với scrypt, giới hạn yêu cầu đăng nhập, dung lượng và số đăng ký. Cho phép quản trị viên đóng đăng ký. Phiên ngẫu nhiên có thời hạn, chỉ lưu băm tại máy chủ, dùng cookie HttpOnly, SameSite và Secure trên HTTPS. Kiểm tra nguồn yêu cầu ghi. Đăng xuất thu hồi phiên hiện tại. Cho phép thu hồi tất cả phiên.
- Cụm mật khẩu mở sổ là bí mật thứ hai, dùng tại trình duyệt. Giải thích rõ khi đăng ký và yêu cầu khác mật khẩu tài khoản. Thiết bị mới đăng nhập, tải bản mã, nhập cụm mở sổ, giải mã và kiểm tra dữ liệu trước khi lưu. Người vận hành không thể cấp lại cụm mở sổ từ bản mã. Cần giữ bản sao riêng và cụm mở sổ.
- Dữ liệu tài chính duy nhất trong API lưu sổ là gói v, seed, iv, data. Máy chủ chỉ nhận đúng định dạng và giới hạn kích thước. Tách truy cập theo tài khoản từ phiên. Không ghi nhật ký thân yêu cầu, mật khẩu, cookie, hình ảnh hoặc tiếng nói. Máy chủ biết tên đăng nhập, thời điểm, kích thước, phiên bản bản mã. Cần tin cậy mã ứng dụng được phân phối cho trình duyệt.
- Chỉ dùng HTTPS ngoài máy phát triển. Không lưu phản hồi API vào bộ nhớ đệm PWA. Bản tĩnh hoặc máy chủ tắt đồng bộ vẫn hoạt động cục bộ. Không yêu cầu thông tin ngân hàng, thực hiện thanh toán hay tư vấn đầu tư. Tiếp tục yêu cầu xác nhận giao dịch nhận diện từ ảnh hoặc giọng nói.

## Đồng bộ và khôi phục

1. Người có sổ cũ mở khóa và chủ động liên kết. Xác nhận tải bản đầu lên tài khoản trống. Máy chưa có sổ chọn đăng nhập từ màn hình khởi đầu. Nếu đã có hai sổ, yêu cầu chọn rõ ràng. Ngăn gửi sổ cũ khi đổi tài khoản trên cùng trình duyệt.
2. Lưu mã tài khoản, phiên bản chung và định danh gói đã đồng bộ cùng trạng thái liên kết trên máy. Khi mở khóa, lưu, có mạng trở lại hoặc người dùng chọn Đồng bộ ngay, so sánh bản chung, máy và máy chủ. Xếp tuần tự yêu cầu. Bỏ kết quả muộn sau khóa sổ, đăng xuất hay đổi sổ. Không làm mất biểu mẫu đang nhập.
3. Nếu chỉ máy thay đổi, ghi có điều kiện theo phiên bản chung. Nếu chỉ máy chủ thay đổi, kiểm tra, giải mã và cập nhật máy trong giao dịch có kiểm tra bản trước. Máy chủ từ chối phiên bản cũ bằng HTTP 409. Nếu hai nơi thay đổi, dừng và cho tải bản sao mã hóa của mỗi bên. Chọn giữ máy hoặc nhận bản máy chủ phải được xác nhận, dự phòng bản bị thay trước khi thay. Cho phép hoãn.
4. Mất mạng, hết phiên, sai mật khẩu, lỗi ổ đĩa, dữ liệu hỏng hoặc vượt giới hạn không làm mất bản trên thiết bị. Đổi mật khẩu sổ hoặc khôi phục từ tệp cần xác nhận liên kết lại. Khóa sau thời gian chờ như V3.5. Đăng xuất dừng đồng bộ, giữ sổ cục bộ ở dạng khóa. Không tự khôi phục từ xa khi người dùng xóa dữ liệu cục bộ.

## Khi hai bản không khớp

- Mốc đồng bộ gồm phiên bản và SHA-256 của gói theo thứ tự trường cố định. Nếu máy chủ lùi phiên bản, mất bản đã liên kết hoặc cùng phiên bản nhưng khác dấu vân tay, dừng cả hai chiều. Thông báo khả năng máy chủ vừa khôi phục dữ liệu. Yêu cầu xác nhận như khi xung đột. Ghi có điều kiện phải kiểm tra cả phiên bản và dấu vân tay. Nếu lần ghi trước thành công nhưng mất phản hồi, hai gói giống nhau cho phép cập nhật mốc mà không ghi lặp.
- Bản bị thay được lưu riêng ở IndexedDB trước khi ghi đè, kèm thời gian và nguồn. Giữ cho tới khi người dùng tự xóa hoặc trình duyệt xóa dữ liệu. Nút tải lại bản mã hóa đặt trong Thiết lập. Không dùng chung ô sao lưu luân phiên của V3.5. Nếu không đủ chỗ thì dừng. Khuyến khích tải bản sao ra khỏi thiết bị.
- V4 duy trì một sổ hoạt động trên mỗi hồ sơ trình duyệt tại một địa chỉ. Người đang mở sổ A phải mở khóa và ngắt liên kết A trước khi dùng B. Nếu còn thay đổi chưa gửi, cảnh báo và lưu bản dự phòng riêng. Khi nhận B phải xác nhận thay sổ và lưu lại A. Không tự tải dữ liệu A lên tài khoản B trống. Dùng hồ sơ trình duyệt khác để giữ hai sổ cùng hoạt động.

## Vận hành và nghiệm thu

Cùng một ảnh Docker cho bản do nhà phát hành quản lý và tự lưu trữ. Người dùng chọn nơi lưu bằng cách mở địa chỉ của máy chủ đó. Hai nơi có tài khoản độc lập. Chuyển nơi lưu bằng bản sao mã hóa. Docker Compose phục vụ máy cá nhân hoặc VPS. Kubernetes dùng một bản chạy, cập nhật theo kiểu thay thế, ổ lưu bền vững, cấu hình riêng và kiểm tra sức khỏe. HTTPS kết thúc tại proxy hoặc ingress. Có hướng dẫn sao lưu, phục hồi thử và nâng cấp. Chưa mở dịch vụ công cộng, chưa mua tên miền hay thuê hạ tầng. Muốn chạy nhiều bản song song cần thay tầng dữ liệu.

- Chạy hồi quy TC01–05, sổ V3.5, chế độ mẫu, ngoại tuyến, xuất nhập, giao dịch định kỳ. Kiểm tra ảnh hai chế độ, 320–1440 px, bàn phím và cảm ứng.
- Thử sao kê tháng qua ranh giới tháng, hoàn từng phần, chuyển ví và công nợ. So khớp tổng với số dư từng ví.
- Thử hai trình duyệt cùng tài khoản, hai tài khoản độc lập, mất kết nối và nối lại, ghi đồng thời, phiên bị thu hồi, dữ liệu hỏng, khởi động lại máy chủ và phục hồi từ sao lưu. Kiểm tra gói lưu trữ và nội dung API với dữ liệu giả.
- Tách commit theo phạm vi và kiểm tra trên nhánh V4 trước khi cập nhật main. Ghi rõ môi trường đã chạy, phần chỉ kiểm tra cấu hình và hạ tầng chưa triển khai.
