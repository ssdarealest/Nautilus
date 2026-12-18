---
name: Nautilus
description: Giao diện V5.2 cho sổ thu chi tiếng Việt
colors:
  background: "#F2F3F5"
  surface: "#FFFFFF"
  ink: "#131619"
  muted: "#555E69"
  primary: "#174DC1"
  selected: "#E7EFFF"
  on-selected: "#1241AA"
  income: "#077250"
  expense: "#B23142"
  dark-background: "#090A0C"
  dark-surface: "#121315"
  dark-ink: "#F6F7F9"
  dark-muted: "#ACB2BC"
  dark-primary: "#9BBBFF"
  dark-on-primary: "#0E1A32"
  dark-selected: "#1C2A46"
  dark-on-selected: "#BFD4FF"
  dark-income: "#64DAB0"
  dark-expense: "#FF99A5"
typography:
  body:
    fontFamily: "Inter Variable, Segoe UI, -apple-system, BlinkMacSystemFont, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  balance:
    fontFamily: "Inter Variable, Segoe UI, -apple-system, BlinkMacSystemFont, Arial, sans-serif"
    fontSize: "clamp(2rem, 4.25cqw, 3.375rem)"
    fontWeight: 660
    lineHeight: 1.28
  section:
    fontFamily: "Inter Variable, Segoe UI, -apple-system, BlinkMacSystemFont, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 630
    lineHeight: 1.25
rounded:
  control: "8px"
  panel: "20px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
  nav-selected:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.on-selected}"
    rounded: "{rounded.control}"
---

## Kiến trúc V5.2

Nautilus tích hợp [shadcn/ui theo hướng dẫn thủ công](https://ui.shadcn.com/docs/installation/manual) với Tailwind CSS 4, React 19 và các gói Radix riêng. Các thành phần chuẩn trong `apps/web/components/ui` lấy từ registry New York v4 của shadcn/ui và được lưu cùng giấy phép MIT. Dùng `components.json` và bí danh `@/` khi bổ sung thành phần.

- `design.jsx` chuyển các mẫu giao diện đã thoát ký tự thành thành phần React. Card giữ thẻ `section`, NativeSelect giữ thao tác đổi danh mục tại dòng, Input giữ kiểm tra và FormData của trình duyệt. Hộp thoại dùng phần tử `dialog` để giữ hành vi bàn phím gốc.
- Thông báo và lỗi dùng Alert. `form-controls.tsx` giữ checkbox và bộ chọn tệp gốc bên trong nhãn tùy chỉnh để biểu mẫu vẫn hỗ trợ bàn phím, xác thực và FormData. Bộ chọn tệp dùng kiểu nút phụ của shadcn/ui.
- `theme.css` liên kết màu của Tailwind với lựa chọn nền và màu nhấn. Các tệp CSS trong `src` quy định bố cục riêng cho sổ, biểu mẫu và biểu đồ.
- `build.mjs` trong thư mục web đóng gói JavaScript, CSS và Inter tiếng Việt vào `dist` trước khi tính mã phiên bản ngoại tuyến. Không tải mã hay phông từ CDN khi chạy.

## Nhận diện

Liner UI gợi ý giữ nội dung ở trung tâm, giảm khung lồng nhau và dùng một màu nhấn. Nautilus dùng Inter Variable có dấu tiếng Việt, biểu tượng vỏ ốc hiện có và xanh biển `#174DC1`. Người dùng vẫn có thể chọn màu rừng xanh hoặc tím. Họa tiết `tide.svg` do dự án dựng bằng các đường cong lặp xoắn, chỉ xuất hiện cạnh số dư và tự ẩn khi số dài. Hạn chế màu riêng cho nút phụ. Màu thu, chi và biểu đồ có ý nghĩa dữ liệu riêng.

Mỗi trang có một mặt nền chính. Tách các phần bằng khoảng cách 24–32 px và đường phân cách. Dùng khoảng 8–16 px trong nhóm. Giữ riêng nền tóm tắt, hộp thoại và cảnh báo. Phản hồi nút kéo dài 150 ms, mở hộp thoại 200 ms. Khi người dùng chọn giảm chuyển động, tắt hiệu ứng chuyển động và vẫn hiển thị phản hồi văn bản.

## Bố cục

Trên máy tính, số dư, thu và chi nằm cùng hàng. Từ 780 px, hai cột thẻ mặc định tự co theo nội dung. Thanh điều hướng chuyển sang trái từ 1001 px. Trên điện thoại, ưu tiên số dư, thao tác nhanh và biểu đồ lũy kế. Ở 390 px, lề trang là 16 px. Nhóm ví và danh mục dùng hai cột từ 360 px. Thanh tiêu đề hộp thoại giữ nguyên khi cuộn. Dưới 680 px, chỉ hiện tìm kiếm nhanh và nút mở bộ lọc chi tiết. Menu tiện ích nằm ở đầu trang khi chưa có thanh bên.

Ô nhập và chọn có cỡ chữ ít nhất 16 px. Nút thông thường cao tối thiểu 44 px, nút chuyển biểu đồ và danh mục trong dòng cao tối thiểu 44 px. Với bảng nhiều chữ số, chỉ vùng bảng được cuộn ngang.

## Dữ liệu

[Chart của shadcn/ui](https://ui.shadcn.com/docs/components/radix/chart) dùng Recharts 3. Các biểu đồ nhận dữ liệu trực tiếp từ hàm tính trong sổ. Mẫu HTML chỉ chứa tên biểu đồ. Không đưa dữ liệu sổ vào thuộc tính cấu hình CSS. Khi ẩn số tiền, bỏ cả biểu đồ, bảng và chú thích tương tác khỏi DOM.

Cột so sánh số tiền trong từng kỳ. Cột thứ hai có vạch chéo. Đường và vùng cho thấy biến động, với nét đứt cho chuỗi thứ hai. Tròn và thanh ngang thể hiện tỷ trọng. Nhãn trục dùng số rút gọn theo tiếng Việt, bảng và chú thích dùng đồng Việt Nam. Ngày chưa tới không được đưa vào số chi tháng này.

Xem [kết quả rà soát V5.2](docs/ui-audit-v5.2.md). Khi thay đổi giao diện, chạy `pnpm test`, `pnpm build`, `pnpm test:browser` và `pnpm test:mobile`. Kiểm tra chín chiều rộng từ 320 đến 1440 px, cả hai chế độ sáng tối, bàn phím, sổ trống, số liệu mẫu, ẩn số tiền, chuyển kỳ, lưu bố cục và mở lại khi ngoại tuyến.
