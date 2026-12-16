# Tự lưu trữ Nautilus V4

Một tiến trình Node phục vụ giao diện và API cùng địa chỉ. Mỗi nơi triển khai có tài khoản và sổ riêng. Đổi tên miền hoặc chuyển máy chủ có thể khiến trình duyệt mở một kho cục bộ trống. Hãy tải bản sao mã hóa của sổ trước khi chuyển và giữ riêng cụm mật khẩu mở sổ.

## Chạy trên một máy

Chạy các lệnh từ thư mục gốc với Docker Compose v2. Nếu dùng bản đóng gói có sẵn `dist/` và các tệp triển khai cùng phiên bản, bỏ qua bước dựng giao diện. Với mã nguồn, dùng Node.js 24.12 trở lên.

```sh
node scripts/build.mjs
```

Để đóng gói cả OCR, cài phụ thuộc và dữ liệu tiếng Việt, tiếng Anh theo [README](../README.md), rồi dùng `REQUIRE_OCR=1 pnpm build` thay cho lệnh trên. Ảnh Docker chỉ nhận giao diện đã dựng, mô-đun máy chủ và công cụ sao lưu.

```sh
docker compose config --quiet
docker compose up --build --wait
curl -fsS http://127.0.0.1:4173/healthz
```

Mở [Nautilus trên máy này](http://127.0.0.1:4173). Mặc định đóng đăng ký. Để tạo tài khoản đầu tiên, chạy `ALLOW_SIGNUP=1 docker compose up -d --wait`, đăng ký từ giao diện rồi chạy `ALLOW_SIGNUP=0 docker compose up -d --wait`. Trong thời gian mở đăng ký, mọi người có quyền truy cập đều có thể tạo tài khoản. Giới hạn truy cập ở proxy nếu cần.

Compose chỉ công bố cổng trên máy chủ. Tiến trình trong container chạy với UID/GID 1000, lắng nghe ở `0.0.0.0:4173` và ghi `SYNC_DB=/data/nautilus.sqlite` trên volume `data`. Giữ nguyên tên dự án Compose để dùng lại volume. `docker compose down` giữ dữ liệu. Thêm `-v` sẽ xóa volume.

## Dùng điện thoại hoặc VPS qua HTTPS

1. Trỏ DNS về máy chủ. Chỉ mở cổng web 80 và 443 cho Caddy chạy trên chính máy đó. Không công bố cổng 4173 trên LAN hay Internet.
2. Tạo tệp `.env` ở thư mục gốc, thay tên miền mẫu. `PUBLIC_ORIGIN` phải khớp địa chỉ ngoài, gồm giao thức và cổng nếu khác chuẩn, bỏ đường dẫn và dấu gạch chéo cuối.

   ```dotenv
   PUBLIC_ORIGIN=https://so.example.com
   ALLOW_SIGNUP=0
   MAX_ACCOUNTS=100
   ```

3. Chạy `docker compose up -d --wait`. Đặt `NAUTILUS_HOST=so.example.com` trong môi trường của dịch vụ Caddy, dùng [Caddyfile](Caddyfile) và nạp lại cấu hình. Caddy chuyển cả giao diện lẫn `/api/` về Node. Kiểm tra chứng chỉ, `curl -fsS https://so.example.com/healthz` và đăng nhập trước khi sử dụng.
4. Nếu dùng proxy khác, ép HTTPS, giữ `Host`, `Origin` và cookie, cho phép thân yêu cầu ít nhất 33 MiB. Tắt bộ nhớ đệm cho `/api/`. Không ghi thân yêu cầu, cookie hoặc mật khẩu vào nhật ký. Các máy qua cùng proxy có thể dùng chung hạn mức đăng nhập theo IP.

Muốn chỉ phục vụ sổ cục bộ, dùng [Caddyfile.static](Caddyfile.static) với `dist/` tại `/srv/nautilus/dist`. Bản tĩnh không cung cấp API đồng bộ.

## Kubernetes

Sao chép [kubernetes.yaml](kubernetes.yaml) thành cấu hình riêng cho môi trường. Đẩy cùng ảnh đã thử lên registry của bạn, thay địa chỉ ảnh mẫu bằng phiên bản cố định hoặc digest. Thay tên miền ở ConfigMap và cả hai vị trí trong Ingress. Chuẩn bị Secret TLS `nautilus-tls` trong cùng namespace, chọn lớp Ingress và StorageClass phù hợp nếu cụm không có mặc định. Cấu hình bộ điều khiển Ingress ép HTTPS và đặt giới hạn dung lượng như trên.

Dùng ổ khối bền vững hỗ trợ khóa tệp SQLite, WAL và quyền ghi cho nhóm 1000. Mẫu yêu cầu 10 GiB. Dự trù thêm dung lượng trống bằng ít nhất một bản cơ sở dữ liệu để sao lưu. Chỉ chạy **một Pod** với chiến lược `Recreate`. `ReadWriteOnce` vẫn có thể cho nhiều Pod trên cùng nút ghi chung. Không tăng số bản chạy hoặc bật tự động mở rộng.

```sh
kubectl apply --dry-run=server -f deploy/kubernetes.yaml
kubectl apply -f deploy/kubernetes.yaml
kubectl rollout status deployment/nautilus
kubectl get pvc,pods,ingress
```

Lệnh trên giả định đã thay các giá trị mẫu trong tệp. Khi chỉ đổi ConfigMap, chạy `kubectl rollout restart deployment/nautilus` để nạp lại biến môi trường. Cả hai phép kiểm tra sẵn sàng và sống còn gọi `GET /healthz`.

## Sao lưu và phục hồi thử

Xuất bản sao riêng từ ứng dụng để giữ cả thay đổi chưa đồng bộ. Bản sao máy chủ chỉ chứa dữ liệu đã gửi, cùng tên tài khoản, băm mật khẩu và thông tin phiên. Bảo vệ tệp như dữ liệu riêng tư. Trên máy quản trị dùng shell POSIX, chuyển hướng nhị phân, không cấp TTY. Ví dụ sau dùng API sao lưu trực tuyến của SQLite và kiểm tra cấu trúc trước khi xuất. Không chép riêng tệp SQLite đang chạy vì thay đổi gần nhất có thể còn trong WAL.

```sh
umask 077
snapshot="$HOME/nautilus-$(date -u +%Y%m%dT%H%M%SZ).sqlite"
docker compose exec -T nautilus node deploy/database.mjs backup > "$snapshot.tmp" &&
  mv "$snapshot.tmp" "$snapshot" &&
  sha256sum "$snapshot" > "$snapshot.sha256"
```

Với Kubernetes, thay `docker compose exec -T nautilus` bằng `kubectl exec deployment/nautilus --`. Chỉ giữ bản hoàn tất và kiểm tra mã thoát. Mã hóa tệp và chuyển cùng tổng kiểm tra sang kho sao lưu riêng có kiểm soát truy cập. Lập lịch theo mức mất dữ liệu chấp nhận được và định kỳ thử khôi phục.

Khôi phục trên máy thử cô lập, dùng cùng phiên bản ảnh và một tên dự án Compose mới. Đặt `snapshot` tới bản sao tin cậy đã giải mã. Dùng máy có cổng 4173 trống.

```sh
export COMPOSE_PROJECT_NAME=nautilus-restore
export PUBLIC_ORIGIN=http://127.0.0.1:4173 ALLOW_SIGNUP=0
sha256sum -c "$snapshot.sha256" &&
  docker compose run --rm -T --no-deps nautilus node deploy/database.mjs restore < "$snapshot" &&
  docker compose up -d --wait
```

Công cụ yêu cầu volume chưa có cơ sở dữ liệu, kiểm tra SQLite và xóa mọi phiên đăng nhập trong bản phục hồi. Kiểm tra `/healthz`, đăng nhập lại bằng hồ sơ trình duyệt mới, mở sổ và đối chiếu số dư cùng giao dịch cuối. Đóng môi trường thử bằng `docker compose down` rồi thoát shell thử.

Khi phục hồi thật, tạm ngừng truy cập, sao lưu hiện trạng rồi dừng dịch vụ cũ. Giữ nguyên volume cũ để có thể quay lại. Với Compose, dùng tên dự án mới và địa chỉ HTTPS ban đầu. Ghi tên dự án mới vào `.env` để các lần chạy sau tiếp tục dùng đúng volume.

Với Kubernetes, đưa Deployment về 0 bản chạy và đợi Pod cũ dừng. Tạo PVC mới và gắn riêng vào Pod bảo trì chạy cùng ảnh, cùng biến `SYNC_DB`, cùng quyền và điểm gắn `/data` với lệnh `sleep 3600` thay cho máy chủ. Sau khi kiểm tra tổng, chạy `kubectl exec -i nautilus-restore -- node deploy/database.mjs restore < "$snapshot"` với tên Pod tương ứng. Chỉ sau khi thành công, xóa Pod bảo trì, chuyển `claimName` sang PVC mới và triển khai lại một bản. Đừng xóa PVC cũ.

Sau khi kiểm tra, mở lại truy cập. Người dùng cần đăng nhập lại. Khi có hai bản khác nhau, tải cả hai bản mã hóa trước khi chọn bản cần giữ. Máy chủ không thể cấp lại cụm mật khẩu mở sổ.

## Nâng cấp

Sao lưu và thử phục hồi trước. Giữ ảnh cũ cùng cấu hình để quay lại. Dựng lại `dist/` và ảnh từ cùng phiên bản mới. Với Compose, chạy `docker compose up --build -d --wait` trong cùng dự án. Với Kubernetes, thay digest ảnh, áp dụng manifest và đợi hoàn tất thay Pod. Có gián đoạn ngắn trong lúc thay thế. Kiểm tra sức khỏe, đăng nhập và đồng bộ từ hai thiết bị. Đóng các tab cũ rồi mở lại để cập nhật giao diện ngoại tuyến. Nếu lược đồ dữ liệu đã thay đổi, phục hồi bản tương thích với ảnh cũ vào volume mới trước khi quay lại.
