# Mô phỏng cân bằng tầng Intern

Chạy từ thư mục này (Node 22+): `N=2500 node mo-phong.mjs` và `N=2500 SEED=77 node mo-phong.mjs`.
Hai lần chạy đó là "2×2500 ván": chăm chỉ lên Junior **46,2%** (SEED=0) và **45,9%** (SEED=77) với dữ liệu ngày 14/11 (có lá tối N1–N6, V_*; Làm task XP 2).
Script đọc thẳng `../../visual-design/engine.js`, `../cards.json`, `../handbook.json`, nên chạy lại sau khi sửa dữ liệu là có số mới.

## Điều kiện lên Junior (theo doc kịch bản)
XP ≥ 100, Uy tín ≥ 60 (cộng 5 nếu Quan hệ ≥ 70), Quan hệ ≥ 50, xong đủ 10 nhiệm vụ sổ tay, và không burnout/bị đuổi trước ngày 40.

## Mini-game
Ngày mốc và phần thưởng đọc từ `../minigames.json` (kho mini-game). Kết quả người chơi rút theo biến `MG` (mặc định `25,50,25` = Xuất sắc/Đạt/Trượt %). Sau khi Lily thêm Pin +5 mỗi sáng ngủ dậy (14/11), với 40/45/15 Junior tăng lên khoảng 60%, nên độ khó mini-game được đặt lại 25/50/25: Junior 46,0% (SEED=0) và 46,6% (SEED=77). Tỉ lệ này vẫn là giả định, chưa đo trên người chơi thật.

## Bot "chăm chỉ" (`chamchi`)
- **Chọn lá:** tính điểm mỗi lựa chọn = 3·XP + 1,6·Uy tín + 0,6·Quan hệ + 0,25·Pin (trọng số Pin ×4 khi Pin < 35), cộng 4 nếu lựa chọn cho cờ `ghi_diem_voi_sep`; chọn điểm cao nhất. Nhưng với xác suất `NOISE` = 0,65 thì chọn ngẫu nhiên (mô phỏng người chơi thật không tối ưu). NOISE và SLACK được chỉnh để bản dữ liệu trước ngày 14/11 cho ~47%, khớp số 49% của lần cân bằng trước.
- **Việc chiều:** Pin < 30 và căng tin mở thì ăn trưa với cô Ba. Còn lại, nếu số việc nhiệm vụ còn thiếu (ăn trưa 3, báo cáo 3, giúp chị Mai 2, làm task 5, tám chuyện đủ 3 người và có một người thân 40) ≥ số ngày làm việc còn lại − SLACK (4) thì làm việc nhiệm vụ đó. Sau ngày 18, Quan hệ < 50 thì tám chuyện. Mặc định: báo cáo sếp nếu Uy tín < 62 vào ngày lẻ, còn lại làm task.
- **Chào hỏi / đi phòng:** coi như nói chuyện với đủ 7 người trong 12 ngày đầu và ghé mọi phòng đã mở (hai nhiệm vụ gần như miễn phí).
- **Tối ở phòng trọ:** rút lá tối bằng `drawNight` và chọn theo cùng công thức.

## Bot "lo quan hệ" (`xahoi`)
Chọn lá với trọng số 1·XP + 1·Uy tín + 3·Quan hệ + 0,3·Pin. Chiều nào cũng tám chuyện (trước khi căng tin mở thì hỏi senior), ăn trưa khi Pin < 30, sau ngày 20 làm nốt báo cáo nếu còn thiếu. Bot này không lên Junior (thiếu XP và nhiệm vụ), dùng để xem nhánh quan hệ.

## Biến môi trường
`N`, `SEED`, `MG`, `NOISE`, `SLACK`, `CARDS` (đường dẫn cards.json khác, tính từ thư mục này), `TASKXP` (ghi đè XP của Làm task), `PF`/`XF` (nhân Pin âm / XP của các lá tối N*, V*), `RHYTHM=0` (chạy không có nhịp chơi: không sự kiện giữa buổi, ngày đặc biệt, KPI tuần), `KPI=smart|nhan|lo` (cách bot trả lời tờ giấy nhớ KPI, xem mục dưới).

## Quán trà sữa (14/11)
Bot mua trà sữa một lần mỗi ngày sau việc chiều, khi quán đã mở: `TEA=smart` (mặc định) chọn theo trọng số của bot (thường là mua cho đồng nghiệp, Pin < 35 thì mua cho mình); `TEA=off|self|colleague` để so sánh. Với dữ liệu có 5 lá mở quán: chăm chỉ lên Junior 46,2% (SEED=0) và 44,3% (SEED=77); `off` 44,9%/44,6%, `self` 43,4%/44,4%, `colleague` 45,3%/46,1%. Quán mở trung vị ngày 4.

## Nhịp chơi: sự kiện, ngày đặc biệt, KPI tuần (15/11)
Bot đọc `../nhip-choi.json`. Ngày đặc biệt: chọn lựa chọn như lá thường; luật của ngày (việc bị đóng, việc được nhân đôi) áp lên việc chiều, việc bị đóng thì bot thử việc kế tiếp. Sự kiện giữa buổi được xử lý trước việc chiều. KPI dạng "làm việc X n lần" được bot ưu tiên khi còn thiếu. Kết quả (N=2000 mỗi lần): chăm chỉ lên Junior **45,4%** (SEED=0) và **45,1%** (SEED=77). Mỗi ván có khoảng 5 sự kiện giữa buổi, 4,3 ngày đặc biệt; bot chăm chỉ đạt 79% số KPI, 83% ván có huy hiệu "Nhân viên KPI"; bot lo quan hệ đạt 40%, 12% có huy hiệu. Để giữ cân bằng, KPI không thưởng XP, và vài lựa chọn sự kiện XP 2 được hạ còn 1.

## Nhận hoặc Làm lơ KPI tuần (15/11)
Sáng thứ Hai có KPI, người chơi chọn **Nhận việc** (như cũ: đạt thì thưởng, trượt không sao) hoặc **Làm lơ**: tuần đó không có KPI (tối thứ Sáu không chấm) và mất ngay 2–5 (ngẫu nhiên) của một chỉ số ngẫu nhiên trong XP, Pin, Uy tín, Quan hệ. Đây là ngoại lệ duy nhất của luật "XP không bao giờ bị trừ" (`applyEffects(..., {xpLoss: true})`, Lily duyệt 15/11).

Vì Nhận không bao giờ thiệt, lựa chọn tốt nhất của bot luôn là Nhận. Giống cách bot chọn lá, với xác suất `NOISE` = 0,65 bot trả lời ngẫu nhiên (50/50), nên làm lơ khoảng 1,3 trong 4 KPI mỗi ván (`KPI=smart`, mặc định). `KPI=nhan` luôn nhận, `KPI=lo` luôn làm lơ.

| N=2500, chăm chỉ lên Junior | SEED=0 | SEED=77 |
|---|---|---|
| `smart` (mặc định) | **40,6%** | **39,7%** |
| `nhan` (luôn nhận, như trước 15/11) | 45,4% | 45,1% |
| `lo` (luôn làm lơ) | 32,7% | 33,1% |

Khi chưa tính XP (chỉ trừ Pin/Uy tín/Quan hệ) `smart` là 43,0% / 43,2%; tính cả XP thì tụt dưới khoảng 42–49% vì XP trung bình cuối ván chỉ quanh 101, sát mốc 100. Lily chọn giữ nguyên mốc XP 100 và chấp nhận ~40% (15/11): làm lơ KPI phải có hậu quả thật. Với `smart`: bot chăm chỉ đạt 79% số KPI đã nhận, nhưng huy hiệu "Nhân viên KPI" (cần đạt 3 KPI) giảm từ 83% xuống 36% số ván vì ít KPI được nhận hơn. Bot lo quan hệ: đạt 39%, huy hiệu 4%.

`choi-thu-mot-van.mjs` (in nhật ký một ván) chưa nạp nhịp chơi, nên ván mẫu chưa có các sự kiện này.

## Kết cục (16/11, bước 2 của plan đợt 1)
Script gọi `G.review` ở ngày 40 và in phân bố kết cục theo id (`junior`, `van_nghe`, `khach_hang`, `phu_bep`, `ca_phong`, `gia_han`, `cam_on`, `burnout`, `fired`). Hai kết cục mới: `ca_phong` (Quan hệ ≥ 80 và ít nhất 2 người thân ≥ 60) và `phu_bep` (bí mật: cô Ba thân ≥ 60 và ≥ 12 bữa trưa với cô).
2×2500 ván: chăm chỉ Junior 40,6% / 39,7%; lối quan hệ: Được cả phòng giữ lại 54% / 54%, Thêm 30 ngày từ 62,5% còn 8% / 9%.
Dùng `KINDS=coba N=500 node mo-phong.mjs` (bot chiều nào cũng ăn với cô Ba) để kiểm tra kết cục bí mật có đạt được: Phụ bếp danh dự 86%.

## Đặc quyền thân thiết (16/11, bước 3 của plan đợt 1)
Script nạp `../than-thiet.json` (14 đặc quyền: mỗi người hai cái, mở ở độ thân 40 và 60). `PERKS=off` chạy không có; `PERKS=tuan40,hang40` chạy riêng từng đặc quyền. Mẹo anh Minh (nâng hạng mini-game sát nút) được mô phỏng bằng giả định 30% lần trượt/đạt là sát nút; gợi ý chị Mai được mô phỏng bằng việc chọn lựa chọn tốt nhất ở sự kiện giữa buổi.
Kết quả 2×2500 ván: chăm chỉ lên Junior 40,6% / 39,7%, y hệt khi tắt đặc quyền (không đặc quyền nào cho XP, và XP vẫn là chỗ nghẽn của lối chơi này); lối quan hệ: XP trung bình 74,9 so với 73,6, kết cục gần như giữ nguyên. Từng đặc quyền chạy riêng đều không đổi Junior quá 0,1 điểm. Với bot chăm chỉ thì đặc quyền chủ yếu giúp sống sót (Pin), không phải lên Junior.

## Quà ván sau (16/11, bước 4)
`GIFT=thu_gioi_thieu|kinh_nghiem|tieng_lanh|goi_quen` (và `GIFT_NPC=hang` cho thư giới thiệu) áp quà lúc bắt đầu ván. Chăm chỉ lên Junior (N=2500, SEED=0): không quà 40,6%; Kinh nghiệm 40,8%; Tiếng lành 41,0%; Gối quen 39,5%; Thư giới thiệu 40,6% (anh Tuấn) đến 51,0% (chị Hằng). Mọi quà đều dưới trần 55%.

## Nội thất phòng trọ (17/11)
Ví tiền và đồ đạc không cộng chỉ số, nên bot không mua sắm. Tin nhắn mở Chợ Trọ của chị Mai đến trên laptop buổi tối (không phải lá buổi sáng), không chiếm chỗ lá nào: 2×2500 ván vẫn là **40,6%** (SEED=0) và **39,7%** (SEED=77), y như trước. (Bản thử đặt nó làm lá buổi sáng ở sảnh làm số này giảm còn 38,8% / 39,0%.)
Kiểm tra luật mua, đặt, cất đồ và lương thứ Sáu: `node kiem-tra-noi-that.mjs` (54 mục, gồm phần tầng Junior bên dưới).

## Kinh tế tầng Junior (10/12)
Lily chốt: thưởng lên chức 750, lương tuần bằng tầng Intern (350, đúng chuyện "lương sau Tết" của lá EO_LUONG), thưởng KPI 80; mang căn phòng và tiền còn lại từ ván Intern đạt Junior lên; bình giữ nhiệt (EO_GIAI) và cốc của Na (NA_DU_HOC) là quà tặng giá 0.
Ví người lên bằng phòng trống, tính theo `mo-phong-junior.mjs` (2×1.500 ván, SEED 0 và 77): bot chăm chỉ trung vị 3.010 ở ngày 40, 3.360 ở ngày 50, 3.790 ở ngày 60 (bot chỉ đạt trung vị 2 KPI tới ngày 40). Mục tiêu "vừa đủ" (phòng rộng + 1 tường + 1 sàn + bộ Trọ tiêu chuẩn) 2.840: ngày 40 không KPI 2.850, ngày 33 đủ 4 KPI 2.820. Bot không mua sắm nên không đo được cách người thật tiêu tiền. Bot tầng Intern vẫn **40,6%** (SEED=0), không đổi.

## Giếng thần là ngày ngoài lịch (19/11)
Kiểm tra từng kiểu đụng độ (ngày 1, ngày mở phòng, ngày mini-game, ngày đặc biệt khác, giấy KPI thứ Hai, sự kiện giữa buổi, ngày 40, buổi chiều, tối, cuối tuần) và thử vào game ở mọi thời điểm của 30 ván: `node kiem-tra-gieng-than.mjs` (115 mục, gồm hướng C của Lily 19/11: mỗi ngày 2005 nhặt 2–3 mảnh báo cáo, chưa đủ 5 mảnh thì giếng kéo về thêm ngày ngoài lịch; 300 ván: 83% ở 2005 hai ngày, 17% ba ngày, ván nào cũng ghép báo cáo ngay sáng hôm sau).
Bot `mo-phong.mjs` không nạp event nên vẫn **40,5%** như trước. Khi bật event và cho Giếng thần đến ở mọi ván (người chơi mới: trước ngày 3), chăm chỉ lên Junior **45,3%** (ngày ngoài lịch là một ngày thưởng có cộng chỉ số, Lily chọn giữ 19/11), dưới trần 55%.


# Mô phỏng cân bằng tầng Junior (10/12)

Chạy: `N=2000 node mo-phong-junior.mjs` và `N=2000 SEED=77 node mo-phong-junior.mjs`. Script tự chạy luật tầng Junior (viết trước khi engine có tầng 2; từ 11/12 xem thêm `choi-thu-junior.mjs` bên dưới) trên `../cards-junior.json`, `../danh-gia-junior.json`, `../nhip-choi-junior.json`, `../handbook-junior.json`. Biến: `N`, `SEED`, `DAYS` (mặc định 90), `NOISE` (0,65), `MG`, `SLACK`, `BOTS`.

Bot không nhận lời mời nào: nó chơi tiếp đến ngày 90 để đo mỗi kết cục mở lần đầu vào ngày nào. Chỉ burnout và sa thải dừng ván.

**Bốn bot:** `chamchi` (XP, Uy tín, lo đủ sổ tay, Na đủ tay nghề trước ngày 45); `xahoi` (chiều nào cũng Tám chuyện); `kemna` (Dạy intern tới tay nghề 8 rồi xen Giao việc); `lo` (cố tình chọn lựa chọn trừ Quan hệ, để kiểm tra chuỗi sa thải). Cả bốn chọn ngẫu nhiên 65% số lần như bot tầng Intern.

**Giả định của bot (doc chưa có số):** việc chiều lấy số của việc tương ứng tầng Intern (Làm task XP 2, Uy tín 1, Pin −10; 1:1 như Báo cáo anh Tuấn cộng thân thiết Vy 3; Tám chuyện Quan hệ 5, Pin 5, thân thiết người ngồi cùng 5; Ăn trưa Pin 15); thân thiết lúc vào 20; mỗi tuần tối đa một ngày đặc biệt (85%); mini-game ngày 12, 26, 40… dùng thưởng của game tầng Intern; lấy lại đủ 10 điểm Quan hệ thì hết bị theo dõi và mức cao nhất tính lại từ đó; lời mời mới đến thay lá buổi sáng hôm sau.

**Kết quả 2×2000 ván (SEED=0 / SEED=77), mốc tạm của doc, tay nghề Na trên lá tối đa +2 (Lily chọn 10/12):**

| Kết cục mở trước ngày 60 | chamchi | xahoi | kemna | lo |
|---|---|---|---|---|
| 1 Senior | 56% / 60% | 0% | 0% | 0% |
| 2 Gương mặt tuyển dụng | 13% / 14% | 54% / 59% | 0% | 0% |
| 3 Người được intern nhớ | 0,6% / 0,8% | 16% / 16% | 100% | 0% |
| 4 Nhảy việc | 23% / 24% | 1,6% / 1,3% | 13% / 15% | 12% / 12% |
| 5 Chuyên gia AI | 75% / 78% | 0% | 75% / 74% | 0% |
| 6 Trưởng ban phong trào | 0% | 24% / 25% | 0% | 0% |
| 7 Junior kỳ cựu (ngày 50) | 100% | 100% | 100% | 53% / 55% |

- Senior mở sớm nhất ngày 45 vì cần Na qua thử việc; trung vị ngày 54, đến ngày 90 khoảng 88% / 90%. Ngày 40 bot chăm chỉ có XP khoảng 89, Uy tín 78, Quan hệ 63, sổ tay 8,4/10.
- Na: trước khi giới hạn, lá cộng tay nghề Na tới +6 (N_KHONG_GAP, E_NA, V_NA…) nên bot nào cũng đưa Na qua thử việc ở 65% đến 100% ván. Sau khi giới hạn +2 (7 lựa chọn): bot có dạy vẫn qua 100%; bot hầu như không dạy (xahoi) chỉ qua 37% / 39% ở ngày 45, Na đi du học 51% / 50% (trước là 24%). Giảm Dạy intern xuống +1 thì gần như không đổi gì, vì tay nghề đến chủ yếu từ lá.
- Sa thải chỉ đến với bot cố tình làm tụt Quan hệ: 47% / 46% ván, trung vị ngày 38; ba bot còn lại dưới 0,2%. Burnout dưới 2% ở mọi bot.
- Mọi lá trong `cards-junior.json` đều ra ít nhất một lần trong 1.200 ván. Lá NA_NHAM hiếm (dưới 2% ván) vì bot chỉ giao việc khi Na đã khá.

## Bot tầng Junior chạy bằng engine thật (11/12)
Chạy: `N=2000 node choi-thu-junior.mjs` và `N=2000 SEED=77 node choi-thu-junior.mjs`. Cùng bốn bot, cùng cách chọn như `mo-phong-junior.mjs`, nhưng luật là của `visual-design/engine.js`, nên đây là số của game thật. Mini-game tầng 2 chưa có nội dung: bot mượn thưởng của game tầng Intern cho ngày 12, 26, 40… như bản mô phỏng. Kiểm tra từng luật: `node kiem-tra-junior.mjs` (71 mục).

**Kết quả 2×2000 ván (SEED=0 / SEED=77), so với bản mô phỏng ở bảng trên:**

| Kết cục mở trước ngày 60 | chamchi | xahoi | kemna | lo |
|---|---|---|---|---|
| 1 Senior | 66% / 66% (mô phỏng 56% / 60%) | 0% | 0% | 0% |
| 2 Gương mặt tuyển dụng | 16% / 15% | 57% | 0% | 0% |
| 3 Người được intern nhớ | 0,5% / 0,3% | 14% | 100% | 0% |
| 4 Nhảy việc | 22% / 23% | 1% | 14% | 15% |
| 5 Chuyên gia AI | 78% / 78% | 0% | 79% | 0% |
| 6 Trưởng ban phong trào | 0% | 24% | 0% | 0% |
| 7 Junior kỳ cựu (ngày 50) | 100% | 100% | 100% | 55% |

- Senior mở trung vị ngày 54, như bản mô phỏng, nhưng trước ngày 60 nhiều hơn khoảng 6–10 điểm. Chưa tìm ra nguyên nhân: chỉ số ngày 40 của hai bên gần như bằng nhau (XP 87 so với 89, Uy tín 78,5 so với 78, sổ tay 8,3 so với 8,4); đã thử bỏ `countsAs` của HH_A_HOI thì không đổi (65,5% / 64,9%). Nên chốt mốc Senior theo số của engine.
- Sa thải chỉ đến với bot cố tình làm tụt Quan hệ: 47,5%, trung vị ngày 38 (mô phỏng 47% / 46%, ngày 38). Burnout dưới 1%.
- Na: bot hầu như không dạy (xahoi) đưa Na qua thử việc ở 51% ván (tính cả lần ngày 75), Na đi du học 49% (mô phỏng 51% / 50%).

## Ngày kiểm toán có lựa chọn giúp chị Mai (11/12)
`SD_KIEM_TOAN` trước chỉ có một lựa chọn ("Cất hết giấy tờ cá nhân khỏi bàn") không trả lời lời nhờ của chị Mai; thêm lựa chọn đầu "Xuống sảnh bê hồ sơ giúp chị ngay" (Pin −3, Quan hệ +2, thân thiết với chị Mai), giống mẫu hai lựa chọn của các ngày đặc biệt khác ở tầng Intern. 2×2500 ván: chăm chỉ lên Junior 40,6% (SEED=0, không đổi) và 39,4% (SEED=77, trước 39,7%); lối quan hệ không đổi kết cục quá 0,2 điểm. Mô phỏng tầng Junior và ba script kiểm tra (nội thất, Junior, Giếng thần) cho kết quả y hệt trước khi sửa.

## Mất điện buổi chiều có hai lựa chọn (11/12)
`SD_MAT_DIEN` trước chỉ có câu xác nhận "Dạ, em biết rồi ạ"; Lily chọn thêm lựa chọn đầu "Tranh thủ làm cho xong việc trước 13 giờ" (Pin −3, Uy tín +1), câu cũ thành lựa chọn B. Từ đây mọi lá tầng Intern có ít nhất hai lựa chọn. 2×2500 ván: chăm chỉ lên Junior 40,4% (SEED=0, trước 40,6%) và 40,0% (SEED=77, trước 39,4%); lối quan hệ không đổi. Mô phỏng tầng Junior và ba script kiểm tra không đổi.

# KPI tuần nhiều việc (13/12)

Lily: "số lượng nhiệm vụ mỗi KPI từ 2 tới 5, random, cả tầng Intern và Junior, khuyến khích đi tương tác, dùng nhiều tính năng". Mỗi sáng thứ Hai có KPI, engine rút 2–5 việc (`kpi.count`) và lưu vào save (`s.week.tasks`), nên tải lại không rút lại. Việc đầu là **việc chính** (các KPI cũ, giữ nguyên thưởng và câu khen/nhắc); các việc sau là **việc phụ** (`side`): một lần báo cáo, giúp chị Mai, chào hỏi n người khác nhau, ghé chào một người cụ thể (cả về tầng 1 ở ván Junior), mua trà sữa / mời đồng nghiệp, sắm một món ở Chợ Trọ, Đạt mini-game thứ Sáu, giữ Pin từ 20. Đạt = xong cả danh sách; thưởng vẫn của việc chính.

Luật rút (engine.js `drawKpiTasks`, `taskOpen`): chỉ rút việc làm được ở tầng đó trong tuần đó (quán trà sữa đã mở, Chợ Trọ đã mở và ví đủ 40, tuần có mini-game, căng tin đã mở, Na còn ở đây...); hai việc không cùng nhóm; tối đa hai việc cùng loại; tổng số buổi chiều các việc cần (`cost`, mặc định bằng `count` của việc "làm X n lần") không vượt `kpi.budget` = 2, vì mỗi ngày chỉ có một việc chiều. Việc phụ người chơi chưa dùng lần nào trong ván được rút gấp đôi, việc của tuần trước rút một nửa.

`kpi-bot.mjs`: cách bot làm việc phụ (mỗi ngày làm mỗi việc phụ còn thiếu với xác suất `KPIFREE` = 0,7, vì người thật không lúc nào cũng làm theo HUD). `KPIFIRST=1`: bot làm KPI trước mọi thứ.

| | trước (1 việc) | sau (2–5 việc, budget 2) |
|---|---|---|
| Intern, chăm chỉ lên Junior (5 seed × 2500 ván) | 40,2% | 41,3% |
| Intern, chăm chỉ đạt KPI / huy hiệu KPI | 79% / 35% | 78% / 35% |
| Intern, lo quan hệ đạt KPI | 43% | 37% |
| Junior, chăm chỉ đạt KPI chị Vy (2 seed × 1000 ván) | 72% | 67% |
| Junior, kết cục Senior mở trước ngày 60 / 90 | 74% / 97% | 68% / 95% |

Trung bình 3,5 việc mỗi KPI. Budget 3 đẩy Junior tầng Intern lên ~43% và KPI Junior xuống 63%, nên chọn 2. Phần lớn chỗ tụt ở tầng Junior là việc "Đạt mini-game thứ Sáu" (trượt 20%, may rủi chứ không phải không làm được).
Kiểm tra: `node kiem-tra-kpi-tuan.mjs` (cả hai tầng): luật rút, tiến độ từng loại việc, save cũ, làm lơ, chấm thứ Sáu, và "người chơi lý tưởng" 300 ván mỗi tầng làm xong 100% mọi việc "làm X n lần", chào hỏi, trà sữa, Chợ Trọ, mini-game.

## Mùa lễ cuối năm (14/12)
Event `mua_le` trong `su-kien.json`: 1/12 đến 31/12 mỗi năm (`yearly`), cả hai tầng (`floors`). Đợt 1 có 5 lá Ông già Noel giữa buổi trong `su-kien-la.json` (lá chung hai tầng) và bảng quà `giftTables`. Trong tháng 12, tỉ lệ có chuyện giữa buổi là 30% thay cho 25%.
Kiểm tra: `node kiem-tra-mua-le.mjs` (N=1000 mỗi tầng, 40 ngày): Intern gặp Ông già Noel trung bình 2,96 lần/ván (2% ván không gặp), Junior 3,60 lần; không lá nào lặp; quà tiền trung bình 12 đến 15 nghìn/ván, quà đồ 0,1 món/ván. Ngoài tháng 12 không có gì thay đổi: `mo-phong.mjs` vẫn ra đúng số cũ.
Lịch Advent (đợt 1, PR thứ hai): `advent` trong event `mua_le`, bảng 24 ô ở sảnh tầng 1 (trên ghế sofa) và pantry tầng 2. `kiem-tra-mua-le.mjs` kiểm thêm: ô hôm nay, bóc bù tối đa 3 ô mỗi ngày thật, không bóc trước, không bóc lại, ô 24 là cây thông (có rồi thì 150 nghìn), sau 24/12 không bóc thêm, tầng Junior và năm sau vẫn có.
