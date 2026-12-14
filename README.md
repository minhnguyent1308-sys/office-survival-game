# Sống sót nơi công sở

**Chơi:** https://song-sot-noi-cong-so.minhnguyen-t-1308.workers.dev · **Số liệu người chơi:** https://song-sot-noi-cong-so.minhnguyen-t-1308.workers.dev/so-lieu (cần khóa `KHOA_DASHBOARD`)

Game nhập vai 3D trên trình duyệt: bạn là intern, có 40 ngày để sống sót và thăng tiến ở công ty. Ban ngày ở tầng Intern, buổi tối về phòng trọ, thỉnh thoảng ghé quán trà sữa.

## Cách mở game

Game đọc file JSON nên cần mở qua một web server tĩnh (mở thẳng file `.html` bằng double-click sẽ không chạy).

```sh
./build.sh                      # gom file cần chơi vào dist/
cd dist && python3 -m http.server 8000
```

Rồi mở http://localhost:8000. Không cần cài gì thêm: thư viện 3D (three.js) và font tải từ CDN, nên máy cần có mạng.

Trên Windows không có `sh`: chép thủ công các file liệt kê trong `build.sh` vào một thư mục, đổi `tang-intern.html` thành `index.html`.

## Đưa game lên mạng (Cloudflare)

Game là file tĩnh nên chạy trên Cloudflare Workers gói miễn phí (tải file tĩnh không giới hạn lượt). `wrangler.jsonc` đã cấu hình sẵn: `npx wrangler deploy` tự chạy `build.sh` để tạo `dist/`, rồi đưa `dist/` lên mạng. Mỗi lần merge vào `main`, Cloudflare tự build và deploy lại.

Thiết lập một lần (làm trên trang Cloudflare, không cần token hay mật khẩu nào trong repo):

1. Tạo tài khoản miễn phí ở https://dash.cloudflare.com/sign-up và xác nhận email.
2. Vào **Workers & Pages** → **Create application** → **Import a repository** (hoặc **Connect to Git**), chọn **GitHub**, cho phép Cloudflare đọc repo `office-survival-game` (chọn "Only select repositories" cho gọn).
3. Điền:
   - **Project name**: `song-sot-noi-cong-so` (phải trùng `name` trong `wrangler.jsonc`)
   - **Production branch**: `main`
   - **Build command**: để trống (wrangler tự chạy `build.sh`)
   - **Deploy command**: `npx wrangler deploy` (mặc định)
   - Để trống Root directory, không cần biến môi trường.
4. Bấm **Deploy**. Khoảng 1 đến 2 phút sau, game có ở `https://song-sot-noi-cong-so.<tên-miền-con>.workers.dev`.

Muốn thử trên máy đúng như trên Cloudflare: `npx wrangler dev` rồi mở http://localhost:8787.

Lưu ý: địa chỉ `phong-tro.html` sẽ hiện thành `/phong-tro` (Cloudflare tự bỏ đuôi `.html`); game vẫn chạy bình thường. Save nằm trong trình duyệt của người chơi, nên đổi tên miền sau này thì save cũ không theo sang.

## Môi trường test (chơi thử trước khi merge)

Mỗi nhánh khác `main` đẩy lên GitHub đều được Cloudflare build thành một **bản test riêng** (Cloudflare gọi là Worker Preview), có link riêng, không đụng bản người chơi thật. Chỉ merge vào `main` mới cập nhật bản thật.

- **Link test:** `https://<tên-nhánh>-song-sot-noi-cong-so.minhnguyen-t-1308.workers.dev`. Ví dụ nhánh `test` → https://test-song-sot-noi-cong-so.minhnguyen-t-1308.workers.dev. Trong PR, mục Checks "Workers Builds" cũng dẫn tới link này. Đẩy thêm commit vào nhánh thì link tự cập nhật sau 1 đến 2 phút.
- **Muốn thử nhiều thay đổi cùng lúc:** gộp các nhánh đó vào nhánh `test` (`git checkout test && git merge nhanh-a nhanh-b && git push`), rồi chơi ở link của nhánh `test`.
- **Save tách riêng:** save nằm trong trình duyệt theo từng địa chỉ, nên save ở link test không lẫn với save ở bản thật.
- **Số liệu không lẫn:** bản test đọc cấu hình trong khối `previews` của `wrangler.jsonc`, không dùng chung database `so-lieu`. Hiện khối này để trống nên bản test không ghi số liệu nào (hộp góp ý trên bản test báo "chưa gửi được", đó là đúng).
- **Link theo tên nhánh** chỉ bật sau lần merge vào `main` đầu tiên có dòng `"preview_urls": true` trong `wrangler.jsonc`. Trước đó, dùng link "Preview" mà bot Cloudflare ghi trong PR (dạng `https://<mã>-song-sot-noi-cong-so.minhnguyen-t-1308.workers.dev`).
- **Nhánh cũ** (tạo trước khi có khối `previews`) build test sẽ báo lỗi trên Cloudflare; không sao, bản thật không bị ảnh hưởng. Nhánh mới tách từ `main` thì chạy bình thường.

Tùy chọn, nếu muốn thử cả bộ đếm, hộp góp ý và trang `/so-lieu` trên bản test:

1. **Storage & Databases** → **D1 SQL database** → **Create**, đặt tên `so-lieu-test` (database riêng, khác `so-lieu`). Chép **Database ID** của nó.
2. Sửa khối `previews` trong `wrangler.jsonc` thành `"previews": {"d1_databases": [{"binding": "DB", "database_name": "so-lieu-test", "database_id": "<ID vừa chép>"}]}`.
3. Khóa dashboard cho bản test: **Workers & Pages** → `song-sot-noi-cong-so` → **Settings** → **Variables and Secrets**, chuyển sang **Previews Base** (không phải Production), thêm Secret `KHOA_DASHBOARD`. Khóa này chỉ áp cho bản test tạo sau đó.

## Số liệu người chơi và góp ý

Game đếm lượt chơi ẩn danh (không tên, không IP, không cookie) và có hộp góp ý. Máy nhận là `worker/index.js`, dữ liệu nằm trong database D1 `so-lieu` của tài khoản Cloudflare. Xem số liệu ở trang `/so-lieu` (cần khóa).

- Game gửi gì: xem chú thích đầu `visual-design/ho-so.js`. Địa chỉ nhận đặt trong `kich-ban/do-luong.json` (để trống = không gửi gì, không hiện hộp góp ý).
- Người chơi tắt đếm được trong Bộ sưu tập. Màn chào có một dòng báo.
- Bảng D1 tự tạo ở lần gọi đầu, không cần chạy migration.
- Mỗi sự kiện của một ván mang tầng của ván (cột `tang`: `intern` | `junior`), dashboard có nút chuyển **Tầng 1 · Intern / Tầng 2 · Junior** (chuyển tầng không đọc thêm D1). Cột này được tự thêm vào bảng cũ ở lần gọi đầu; dòng gửi trước đó để trống và được tính là tầng Intern.
- Kiểm tra máy nhận trên máy, không cần Cloudflare: `node worker/kiem-tra-so-lieu.mjs`.

Thiết lập một lần (làm trên trang Cloudflare, không đưa mật khẩu vào repo):

1. **Tạo database:** **Storage & Databases** → **D1 SQL database** → **Create**, đặt tên `so-lieu`. Chép **Database ID** vào `database_id` trong `wrangler.jsonc` (ID không phải mật khẩu, để trong repo được). Đã làm.
2. **Đặt khóa dashboard:** **Workers & Pages** → `song-sot-noi-cong-so` → **Settings** → **Variables and Secrets** → **Add**, tích ô **Secret**, tên `KHOA_DASHBOARD`, giá trị là mật khẩu bạn tự nghĩ. Chưa đặt thì dashboard khóa cửa.
3. Mở https://song-sot-noi-cong-so.minhnguyen-t-1308.workers.dev/so-lieu và nhập khóa đó. Kiểm tra nhanh khóa còn hay mất: mở `/api/so-lieu`, thấy "Sai khóa." là khóa còn, thấy "Chưa đặt khóa" là khóa đã mất.

Thử trên máy: tạo file `.dev.vars` (đã có trong `.gitignore`) với dòng `KHOA_DASHBOARD=mat-khau-thu`, chạy `npx wrangler dev`, rồi mở http://localhost:8787/so-lieu. D1 lúc này là bản trên máy, không đụng dữ liệu thật.

Giới hạn gói miễn phí D1: 100.000 dòng ghi và 5 triệu dòng đọc mỗi ngày. Một ván chơi trọn 40 ngày ghi khoảng 60 dòng.

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `visual-design/` | Mã game: `tang-intern.html` (màn chính, chỉ gọi khung trang với bản đồ tầng 1), `van-phong.js` + `van-phong.css` (khung trang văn phòng dùng chung cho mọi tầng: HUD, hộp thoại, vòng một ngày, cảnh dàn dựng), `ban-do-intern.js` (bản đồ tầng 1: phòng, đồ đạc, người, điểm bấm, câu thoại), `tang-junior.html` + `ban-do-junior.js` (tầng 2 Junior trên cùng khung trang; mở thẳng ván Junior mới bằng `tang-junior.html?van-moi`), `phong-tro.html`, `tra-sua.html`, `engine.js` (luật chơi), `world.js` (dựng thế giới 3D), `minigames.js`, `noi-that.js` (đồ trong phòng trọ), `canh-ket-cuc.js` (đạo cụ và kiểm tra dữ liệu cho cảnh riêng của mỗi kết cục), `so.css` (khung "cuốn sổ" dùng chung cho Chợ Trọ và Bộ sưu tập), `gop-y.js` (hộp góp ý), `so-lieu.html` (dashboard); cùng ảnh mẫu thiết kế và câu thoại NPC |
| `kich-ban/` | Dữ liệu kịch bản: `cards.json` (lá kịch bản), `handbook.json`, `minigames.json`, `danh-gia.json`, `su-kien.json` (event theo ngày thật, tự bật/tắt; event `yearly` quay lại mỗi năm), `su-kien-la.json` (lá event dùng chung cho cả hai tầng), tài liệu cấu trúc |
| `kich-ban/mo-phong/` | Bot chơi thử để cân bằng game: `node kich-ban/mo-phong/mo-phong.mjs` (cần Node 18+) |
| `build.sh` | Tạo thư mục `dist/` chơi được |
| `worker/index.js` | Máy chủ nhỏ: nhận sự kiện ẩn danh, góp ý, trả số liệu cho trang `/so-lieu` |
| `wrangler.jsonc` | Cấu hình deploy lên Cloudflare (bản thật) và khối `previews` (bản test) |
| `package.json` | Chỉ ghim phiên bản wrangler cho Cloudflare; game không cần cài gì |
