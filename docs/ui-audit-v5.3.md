# Nautilus V5.3 · Kiểm tra khoảng cách giao diện

Đo bằng Chromium ở 1845 × 956 px, nền tối, menu mở, trang Tổng quan với sổ mẫu ngày 18/12/2026, múi giờ Việt Nam. Các vị trí làm tròn đến px. Dữ liệu đo bằng `getBoundingClientRect()` trên cùng kịch bản ở V5.2 và V5.3.

| Vùng kiểm tra | V5.2 | V5.3 |
| --- | ---: | ---: |
| Khoảng hở giữa thanh bên và mép vùng làm việc | 107 px | 0 px |
| Khoảng từ thanh bên đến khối số dư | 155 px | 40 px |
| Khoảng từ khối số dư đến mép phải | 167 px | 40 px |
| Chiều cao khối số dư | 264 px | 146 px |
| Chênh lệch mép dưới hai biểu đồ | 42 px | 0 px |
| Vị trí đầu mục Giao dịch gần đây từ mép trên | 903 px | 674 px |
| Vị trí đầu mục Ngân sách tháng từ mép trên | 945 px | 674 px |

## Những điểm cần giữ khi thay đổi giao diện

- Lề bên trong phụ thuộc chiều rộng cửa sổ. Thanh bên mở và thu gọn phải dùng chung biến độ rộng với vùng làm việc. Ở màn hình rộng, tránh giới hạn chiều rộng cả trang rồi căn giữa riêng phần nội dung.
- Bảng số liệu có thể mở rộng độc lập. Không ép chiều cao cố định cho hàng biểu đồ khi người dùng bật bảng hoặc dùng chữ lớn.
- Trên Tổng quan, đặt chú giải bên cạnh biểu đồ tròn nếu còn đủ chỗ. Trên Báo cáo, đặt bên dưới để cân với bảng thu chi và so sánh theo kỳ. Kiểm tra thêm trường hợp tổng chi dài phải nằm ngoài vòng tròn.
- Trên điện thoại, để cả ô thu và chi nhận chạm. Ở 390 px, biểu đồ lũy kế và nhãn ngày cần đọc được phía trên thanh điều hướng khi vừa mở sổ mẫu.
- Kiểm tra từng luồng bằng `pnpm test:browser` sau khi build. `tests/workspace-browser.mjs` đo mép khối ở 1001, 1024, 1280, 1440, 1845, 1920 và 2560 px, kiểm tra trạng thái menu sau tải lại và bộ lọc khi mở giao dịch từ biểu đồ hoặc số tổng.
- Kiểm tra cảm ứng bằng `pnpm test:mobile`. Ưu tiên kiểm tra tiếp trên máy thật với bàn phím ảo, thu phóng chữ và vùng an toàn trên iOS.

Chỉ dùng dữ liệu mẫu cho ảnh kiểm thử. Không chụp hoặc tải lên sổ cá nhân.
