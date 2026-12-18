# Rà soát giao diện Nautilus V5.2

Đối chiếu với [V5.1](https://github.com/ssdarealest/Nautilus/tree/613e4a7f50ce9af6708ad490eb39eac185396342) bằng sổ mẫu ngày 16/12/2026. Các ảnh kiểm tra chỉ dùng dữ liệu giả. Mở [GitHub Actions](https://github.com/ssdarealest/Nautilus/actions/workflows/check.yml) và chọn gói `nautilus-sample` của lần chạy tương ứng để so sánh.

## Phát hiện và thay đổi

| Khu vực | Bằng chứng và ảnh hưởng ở V5.1 | Phương án đã áp dụng | Cách kiểm tra |
|---|---|---|---|
| Tổng quan | Tại 1440 px, số dư tối đa 35,2 px trong khi tổng thu chi tới 26,4 px. Cả ba cột cạnh tranh với nhau. | Nâng số dư tối đa lên 54 px, giữ tổng thu chi nhỏ hơn. Giữ dấu cộng, trừ và đơn vị ₫. | Đạt với dữ liệu mẫu, số tiền dài và chế độ ẩn. |
| Khung và nhận diện | Mỗi `section` có cả viền, bóng và góc bo. Biểu tượng thương hiệu chỉ hiện ở thanh bên và màn hình khóa. | Gom nội dung trên một nền, dùng khoảng 24–32 px giữa nhóm. Giữ một họa tiết vỏ ốc cạnh số dư và bỏ khi số dài. | Đạt qua đối chiếu ảnh sáng, tối, bố cục máy tính và điện thoại. |
| Giao dịch | Thao tác đổi trang đặt lại `state.search`. Nút lọc đứng trước các trường nâng cao trong thứ tự Tab. Dòng trống thiếu lối thoát ngay tại kết quả. | Giữ điều kiện đã áp dụng khi chuyển tab. Đưa nút lọc xuống sau các trường. Cho phép xóa lọc hoặc thêm giao dịch đầu tiên. | Đạt khi tìm chuỗi không khớp, mở Báo cáo, quay về bằng thanh điều hướng và xóa lọc. |
| Ngân sách và Kế hoạch | Mục tiêu dùng xanh ngọc cố định, cảnh báo vượt mức dùng mã đỏ riêng, nút phụ cùng tông với lựa chọn chính. | Dùng biến theo chủ đề cho mục tiêu, vượt mức và nút phụ. Giữ phần trăm và số tiền đi cùng thanh tiến độ. | Đạt với các ca ngân sách TC01–TC05 và ảnh hai trang. |
| Báo cáo | Các cột chỉ khác màu. Nét đứt chỉ có ở chuỗi tháng trước của biểu đồ lũy kế. | Chuỗi thứ hai có gạch chéo hoặc nét đứt khớp với chú giải. Giữ bảng số liệu, dấu gạch ngang cho ngày chưa tới và nhãn riêng cho từng nhóm chi tiêu. | Đạt khi chuyển cột, đường, vùng, tròn và thanh ngang. Đối chiếu số liệu ở bảng theo tuần và tháng. |
| Nhập liệu, cài đặt và mở sổ | Viền ô nhập có tỷ lệ tương phản thấp. Khi lỗi số tiền, thông báo cuối biểu mẫu nằm xa ô có lỗi. | Tăng tương phản viền. Đặt lỗi cạnh ô số tiền và nối bằng `aria-describedby`. Dữ liệu khác vẫn được giữ. | Đạt khi gửi số âm, sửa lại và kiểm tra ghi chú. Tab, Shift+Tab, Enter và Escape đã thử trên hộp thoại thêm giao dịch. |
| Phím tắt | Trong bản xem trước, Ctrl + = mở Ghi nhanh do trình xử lý phím không kiểm tra phím bổ trợ. | Nhường tổ hợp có Ctrl, Command hoặc Alt cho trình duyệt. Giữ phím = và + để ghi nhanh. | Kiểm tra bốn tổ hợp phím và phím = riêng trong `tests/presentation-browser.mjs`. |
| Chuyển động | Hộp thoại có điều kiện giảm chuyển động nhưng một số chuyển tiếp của thư viện và chú thích biểu đồ có cấu hình riêng. | Tắt chuyển động CSS trong chế độ giảm chuyển động và tắt nội suy chú thích. Giữ tiêu điểm và phản hồi chữ. | Đạt khi kiểm tra hoạt ảnh hộp thoại ở chế độ giảm chuyển động. |

## Kiểm tra có thể lặp lại

- `pnpm test` kiểm tra quy tắc tài chính, lưu trữ và đồng bộ. Chạy `pnpm build` trước các bước trình duyệt.
- `pnpm test:browser` kiểm tra năm trang, thêm giao dịch, thiết lập, ví và tùy chỉnh ở 320, 360, 390, 440, 680, 780, 1001, 1280 và 1440 px. Bài kiểm tra trình bày bổ sung 768 px và khung 720 × 450 tương đương phần bố cục khi phóng 200% từ 1440 × 900.
- `tests/presentation-browser.mjs` đo các mẫu chữ trong điều hướng, số dư, lối tắt, chú giải và biểu mẫu. Với ba màu nhấn và hai nền, mẫu chữ thấp nhất trên Chromium cục bộ là 5,88:1. Viền ô nhập trên nền biểu mẫu tăng từ 1,53:1 lên 3,52:1 ở nền sáng và từ 1,88:1 lên 4,24:1 ở nền tối. Những con số này chỉ áp dụng cho các cặp màu được đo.
- `pnpm test:mobile` chạy mô phỏng cảm ứng Chromium và WebKit trong CI. Gồm bộ lọc, tệp, số tiền dài và xoay ngang. Khi cần ảnh, đặt `SCREENSHOTS=1`.
- Không áp dụng cho vòng lặp đồ họa nền. Họa tiết vỏ ốc là SVG tĩnh. V5.2 dùng lại shadcn/ui và Inter Variable, không bổ sung thư viện giao diện.

## Những bước còn lại theo mức ưu tiên

1. **Cần thử trên thiết bị thật** — mở màn hình nhập giao dịch trên Safari iOS và Chrome Android, bật bàn phím số, thử xoay ngang và cuộn tới nút lưu. Kiểm tra bàn phím có che lỗi hoặc nút lưu không. Nếu có, điều chỉnh vùng cuộn theo chiều cao nhìn thấy khi bàn phím mở.
2. **Cần thử với công nghệ hỗ trợ** — thử VoiceOver và TalkBack trên bộ chọn danh mục, trạng thái ẩn số tiền và bảng số liệu. Xác nhận tên điều khiển chỉ được đọc một lần. Nếu nhãn bị đọc lặp, tách nhãn khỏi nội dung mô tả.
3. **Cần thử zoom trình duyệt và in thật** — kiểm tra zoom 200% qua trình duyệt, cỡ chữ hệ điều hành lớn và bản in đen trắng. Nếu chú giải bị chia trang, giữ chú giải và đồ thị cùng khối khi in.

Các phép đo và mô phỏng trên chưa đủ để chứng nhận tuân thủ toàn bộ WCAG.
