---
name: Nautilus
description: Giao diện V5.1 cho sổ thu chi tiếng Việt
colors:
  background: "#F7F8FA"
  surface: "#FFFFFF"
  ink: "#15181F"
  muted: "#5C6677"
  primary: "#2053D5"
  selected: "#ECF2FF"
  on-selected: "#1949BF"
  income: "#077250"
  expense: "#B23142"
  dark-background: "#0C0D10"
  dark-surface: "#16181D"
  dark-ink: "#F2F3F5"
  dark-muted: "#A4ADBD"
  dark-primary: "#96B7FF"
  dark-on-primary: "#0E1A32"
  dark-selected: "#202E50"
  dark-on-selected: "#BDCEFF"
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
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.25
  section:
    fontFamily: "Inter Variable, Segoe UI, -apple-system, BlinkMacSystemFont, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 650
    lineHeight: 1.4
rounded:
  control: "8px"
  panel: "14px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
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

## Kiến trúc V5.1

Nautilus tích hợp [shadcn/ui theo hướng dẫn thủ công](https://ui.shadcn.com/docs/installation/manual) với Tailwind CSS 4, React 19 và các gói Radix riêng. Các thành phần chuẩn trong `apps/web/components/ui` lấy từ registry New York v4 của shadcn/ui và được lưu cùng giấy phép MIT. Dùng `components.json` và bí danh `@/` khi bổ sung thành phần.

- `design.jsx` chuyển các mẫu giao diện đã thoát ký tự thành thành phần React. Card giữ thẻ `section`, NativeSelect giữ thao tác đổi danh mục tại dòng, Input giữ kiểm tra và FormData của trình duyệt. Hộp thoại dùng phần tử `dialog` để giữ hành vi bàn phím gốc.
- Thông báo và lỗi dùng Alert. `form-controls.tsx` giữ checkbox và bộ chọn tệp gốc bên trong nhãn tùy chỉnh để biểu mẫu vẫn hỗ trợ bàn phím, xác thực và FormData. Bộ chọn tệp dùng kiểu nút phụ của shadcn/ui.
- `theme.css` liên kết màu của Tailwind với lựa chọn nền và màu nhấn. Các tệp CSS trong `src` quy định bố cục riêng cho sổ, biểu mẫu và biểu đồ.
- `build.mjs` trong thư mục web đóng gói JavaScript, CSS và Inter tiếng Việt vào `dist` trước khi tính mã phiên bản ngoại tuyến. Không tải mã hay phông từ CDN khi chạy.

## Bố cục

Trên máy tính, số dư, thu và chi nằm cùng hàng. Từ 780 px, hai cột thẻ mặc định tự co theo nội dung. Thanh điều hướng chuyển sang trái từ 1001 px. Trên điện thoại, ưu tiên số dư, thao tác nhanh và biểu đồ lũy kế. Ở 390 px, lề trang là 16 px. Nhóm ví và danh mục dùng hai cột từ 360 px. Thanh tiêu đề hộp thoại giữ nguyên khi cuộn. Dưới 680 px, chỉ hiện tìm kiếm nhanh và nút mở bộ lọc chi tiết. Menu tiện ích nằm ở đầu trang khi chưa có thanh bên.

Ô nhập và chọn có cỡ chữ ít nhất 16 px. Nút thông thường cao tối thiểu 44 px, nút chuyển biểu đồ và danh mục trong dòng cao tối thiểu 40 px. Với bảng nhiều chữ số, chỉ vùng bảng được cuộn ngang.

## Dữ liệu

[Chart của shadcn/ui](https://ui.shadcn.com/docs/components/radix/chart) dùng Recharts 3. Các biểu đồ nhận dữ liệu trực tiếp từ hàm tính trong sổ. Mẫu HTML chỉ chứa tên biểu đồ. Không đưa dữ liệu sổ vào thuộc tính cấu hình CSS. Khi ẩn số tiền, bỏ cả biểu đồ, bảng và chú thích tương tác khỏi DOM.

Cột so sánh số tiền trong từng kỳ. Đường và vùng cho thấy biến động. Tròn và thanh ngang thể hiện tỷ trọng. Nhãn trục dùng số rút gọn theo tiếng Việt, bảng và chú thích dùng đồng Việt Nam. Ngày chưa tới không được đưa vào số chi tháng này.

Khi thay đổi giao diện, chạy `pnpm test`, `pnpm build`, `pnpm test:browser` và `pnpm test:mobile`. Kiểm tra chín chiều rộng từ 320 đến 1440 px, cả hai chế độ sáng tối, bàn phím, sổ trống, số liệu mẫu, ẩn số tiền, chuyển kỳ, lưu bố cục và mở lại khi ngoại tuyến.
