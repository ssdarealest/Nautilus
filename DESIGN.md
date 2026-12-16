---
name: Nautilus
description: Giao diện V4.1 cho sổ thu chi tiếng Việt
colors:
  background: "#F4F6F9"
  surface: "#FFFFFF"
  ink: "#192535"
  muted: "#576778"
  primary: "#174DC1"
  selected: "#E8EFFF"
  on-selected: "#1646AD"
  balance: "#102C5C"
  on-balance-secondary: "#CADAF8"
  income: "#077250"
  expense: "#B23142"
  dark-background: "#0F141D"
  dark-surface: "#161D28"
  dark-ink: "#EAF0FC"
  dark-muted: "#A9B9D1"
  dark-primary: "#A6C1FF"
  dark-on-primary: "#0E1A32"
  dark-selected: "#213966"
  dark-on-selected: "#BDCEFF"
  dark-income: "#64DAB0"
  dark-expense: "#FF99A5"
typography:
  body:
    fontFamily: "Segoe UI, -apple-system, BlinkMacSystemFont, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  balance:
    fontFamily: "Segoe UI, -apple-system, BlinkMacSystemFont, Arial, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.25
  section:
    fontFamily: "Segoe UI, -apple-system, BlinkMacSystemFont, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 650
    lineHeight: 1.4
rounded:
  control: "10px"
  panel: "16px"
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

## Overview

Mục tiêu của V4.1 là đưa số dư, thao tác ghi khoản mới và lịch sử gần nhất vào tầm nhìn đầu tiên. Ở bề rộng 390 px, dùng lề hai bên 16 px. Sau tiêu đề là số dư, thu chi tháng, bốn thao tác và danh sách. Trên máy tính, dùng cột bên cố định và hai cột nội dung. Ưu tiên số dư và các giao dịch ở bên trái. Giữ quyền đổi thứ tự các khối.

## Nhịp bố cục

Khoảng cách giữa các thẻ và lề trong dùng cùng thang 12, 16, 20, 24 px. Hai cột mặc định xếp độc lập từ 780 px. Thanh điều hướng chuyển sang trái từ 1001 px. Khi người dùng sắp xếp lại thẻ, giữ nguyên thứ tự đã chọn theo hàng.

Nút chuyển kỳ luôn nằm ở hai mép của khoảng ngày. Giữ chỗ cho nút kỳ sau kể cả khi đã ở kỳ hiện tại. Hộp thoại nhỏ neo vào đáy màn hình và giữ tiêu đề khi cuộn. Bảng chú giải cơ cấu chi tiêu hiển thị cả giá trị và tỷ lệ cho màn hình cảm ứng.

## Colors

Bảng màu trên là phương án Biển sâu. Màu xanh biển chỉ hành động chính và lựa chọn hiện tại. Dùng nền xanh đậm cho số dư, chữ trắng cho số chính và xanh nhạt cho chú thích. Nền nội dung và hộp thoại đổi theo chế độ hệ thống hoặc lựa chọn riêng của người dùng. Kiểm tra lại tương phản khi dùng màu Rừng xanh và Tím.

Trên nền phẳng, cặp chữ phụ và nền trang sáng đạt 5,36 trên 1 theo độ chói tương đối. Chữ trên mục điều hướng được chọn đạt 7,25 trên 1 ở chế độ sáng và 7,30 trên 1 ở chế độ tối. Đây là phép tính trên mã màu đề xuất. Kiểm tra lại màu hiển thị thực tế khi chạy trình duyệt.

## Typography

Giữ một phông hệ thống có đủ dấu tiếng Việt. Số tiền dùng chữ số có độ rộng đều, căn phải trong danh sách. Đặt dấu âm hoặc dương cạnh số. Chú thích giao dịch từ 13 px. Dành chỗ cho chữ có dấu khi xuống dòng. Nếu số tiền dài hơn cột, đổi hàng hoặc mở rộng vùng số thay vì xén chữ số.

## Elevation

Dùng khoảng trống và đường phân cách mảnh giữa giao dịch. Nền liền màu cho số dư. Hộp thoại là lớp nổi chính. Vùng chọn dùng nền đặc, không kẻ sọc cạnh.

## Components

- **Thanh điều hướng** giữ nguyên năm vị trí. Trên điện thoại dành chỗ cho vùng an toàn dưới đáy. Vùng bấm chính cao ít nhất 48 px. Mục đang mở có trạng thái cho trình đọc màn hình.
- **Giao dịch** hiển thị trọn số tiền, tên và thông tin phụ. Đổi nhóm ngay tại dòng. Nền khi rê chuột thuộc cả hàng. Khi dùng phím Tab, viền tập trung thuộc đúng nút hoặc ô chọn.
- **Đồng bộ** hiển thị trạng thái bằng chữ. Đặt thông tin kỹ thuật và thao tác khôi phục trong Thiết lập. Dành thông báo nổi bật cho xung đột cần người dùng xử lý.
- **Sao kê ví** đặt bộ chọn kỳ và số đầu, cuối kỳ ở trên. Mỗi dòng ghi rõ ngày, nghiệp vụ và dấu biến động. Chuyển nội bộ có tên hai ví.

## Do's and Don'ts

Giữ dấu cộng trừ khi tắt màu, hỗ trợ điều hướng bàn phím, phóng to và giảm chuyển động. Kiểm tra giao diện với tên giao dịch dài, ví trống, số dư âm, trạng thái chờ và mất mạng. Tránh hiệu ứng kính, sóng trang trí và hàng nút tiện ích chen giữa tiêu đề và số dư.
