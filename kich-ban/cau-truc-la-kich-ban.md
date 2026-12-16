# Cấu trúc dữ liệu lá kịch bản (đã được Lily duyệt kho lá ngày 13/11/2026)

Nguồn nội dung: doc "Kịch bản MVP tầng 1: 40 ngày thử việc" (https://claude.ai/artifact/3PqcPB6JA18nB2VkyyLF6x), tab "Kho 45 lá kịch bản" và "Nội dung 4 ngày mốc".

Mỗi lá là một object trong file `cards.json` (mảng). Thêm lá mới = thêm object, không sửa code.

```json
{
  "id": "T1",
  "title": "File lúc 17:55",
  "type": "normal",              // normal | followup (chỉ hẹn lại) | character_event | invitation | weekend
  "phases": [1, 2, 3],           // giai đoạn được rút: 1 = ngày 1–12, 2 = 15–26, 3 = 29–40
  "weight": 3,                   // ưu tiên 5, thường 3, ít 2, hiếm 1
  "heavy": true,                 // nặng hay nhẹ, dùng để cân nhịp
  "repeatable": false,
  "npc": "tuan",                 // tuan | hang | linh | minh | tung | mai | coba | client | null
  "room": "boss",                // nơi NPC đứng chờ: lobby | intern | boss | canteen | meeting
  "requires": {                  // tất cả đều tùy chọn
    "flags": ["du_an"],          // phải có các sự kiện/huy hiệu này
    "notFlags": ["da_nhan_loi_moi"],
    "stats": { "qh": 40 },       // ngưỡng tối thiểu thanh chung
    "closeness": { "linh": 40 }  // ngưỡng thân thiết với từng NPC
  },
  "intro": "Thứ Sáu 17:55, sếp nhắn: \"Em xem giúp anh file này nhé, không gấp đâu, sáng thứ Hai anh cần.\"",
  "choices": [
    {
      "label": "\"Dạ vâng ạ\", làm xuyên cuối tuần",
      "effects": { "xp": 3, "pin": -15, "ut": 5, "qh": 0 },   // qh cộng vào cả thanh chung và thân thiết của npc của lá
      "addFlags": ["chien_binh_cuoi_tuan"],
      "followup": null,          // ví dụ { "card": "T2", "afterDays": 2 }
      "comment": "Cuối tuần của bạn đã được tái cơ cấu."
    }
  ]
}
```

## Luật rút mỗi sáng (theo thứ tự)
1. Lọc lá: đúng `phases`, thỏa `requires`, chưa rút trong ván (trừ `repeatable`). `followup` không tự rút.
2. Nếu có lá hẹn lại đến hạn: rút lá đó. Nếu có `character_event` vừa mở khóa (thân thiết đạt 40): rút lá đó.
3. Cân nhịp: không cùng `npc` hai ngày liền, không quá hai lá `heavy` liên tiếp.
4. Rút ngẫu nhiên theo `weight`.

## Gắn vào bản 3D
- Lá buổi sáng: NPC của lá đứng chờ ở `room`, có dấu chấm than trên đầu; người chơi đi tới và bấm nói chuyện để mở lá.
- Buổi chiều: 1 lượt tự do, đi tới địa điểm và chọn việc (bàn làm việc: làm task / hỏi senior; căng tin: ăn với cô Ba / tám chuyện; phòng sếp: báo cáo; sảnh: giúp chị Mai).
- Lá có cảnh họp (T3, T6, H4, U2) đặt `room: "meeting"`.
- Các id phòng ở trên là gợi ý; thread hình ảnh đổi cho khớp id trong bản 3D (đã biết `meeting`).

## Trường bổ sung (thêm khi xuất cards.json)
- `qhTarget` trong một lựa chọn: điểm `qh` cộng vào thân thiết của NPC này thay vì `npc` của lá; `null` nghĩa là chỉ cộng thanh Quan hệ chung. Không có trường này thì cộng cho `npc` của lá (lá có `npc: null` chỉ cộng thanh chung).
- `requires.anyFlags`: chỉ cần có một trong các cờ (dùng cho L7).
- `autoResolve` (lá U2): nếu người chơi có `ifFlags` thì lá tự xử lý bằng `effects` và `comment`, không hiện lựa chọn.
- `followup` có thể trỏ về chính lá đó (L7 lựa chọn C), chỉ hẹn lại một lần.
- `type: "character_event"`: rút ngay sáng hôm sau khi thân thiết với `npc` đạt 40, mỗi ván một lần.
- `type: "weekend"`: chỉ rút trên màn hình cuối tuần (khoảng một trong ba cuối tuần).
- Cờ `hoc_macro`: mini-game Chạy deadline có thêm 1 ô giờ.
- Danh sách cờ nằm ở đầu cards.json (`flagsBadges` hiện ở màn kết, `flagsHidden` để mở khóa).
- Sổ nhiệm vụ: handbook.json. Các `action` buổi chiều: lam_task, hoi_senior, an_trua_co_ba, tam_chuyen, bao_cao_sep, giup_chi_mai.
- `when: "night"` (thêm 14/11/2026, Lily duyệt): lá tin nhắn đêm (T7, K5). Không rút buổi sáng; tối ở phòng trọ, sau 17:55, có 1/3 cơ hội rút một lá loại này (không rút tối thứ Sáu vì đã có màn cuối tuần). Engine: `drawNight`, `tonightsCard`; chọn xong không đổi buổi trong ngày.

## Mở dần bản đồ (Lily yêu cầu 14/11/2026)
- `rooms.start` trong cards.json: phòng mở từ ngày 1 (lobby, intern, boss). `rooms.lockedSigns`: chữ trên biển cửa phòng còn khóa; bấm vào không tốn lượt.
- `type: "unlock"` (MO_CANTEEN ngày 5, MO_MEETING ngày 10): chạy lúc 08:29 đúng ngày `day`, trước lá buổi sáng và không thay lá đó; chọn xong thì phòng `unlocks` mở và tính là đã ghé phòng đó (nhiệm vụ 2). Ngày mở phòng chỉ nằm ở trường `day`.
- Phòng còn khóa: bước Lọc bỏ mọi lá có `room` là phòng đó; ẩn việc buổi chiều ở đó (an_trua_co_ba, tam_chuyen trước ngày 5). Cô Ba chưa xuất hiện trước ngày 5.

## Tối ở phòng trọ kiếm XP (Lily duyệt 14/11/2026)
- Tỉ lệ có lá tối (when "night") nâng từ 1/3 lên 1/2.
- 6 lá tự học N1–N6 (`when: "night"`, `type: "normal"`): học thì được XP nhưng trừ Pin nặng (−8 đến −15) để người chơi thấy rõ sự đánh đổi.
- `type: "visit"` (luôn kèm `when: "night"`): đồng nghiệp ghé phòng trọ làm việc cùng, có cảnh riêng (người đó vào phòng, ngồi ở bàn thấp). 6 lá: V_HANG, V_LINH, V_MINH, V_TUNG cần Quan hệ chung ≥ 70; V_MAI, V_TUAN cần thêm thân thiết với chính người đó ≥ 80. `npc` phải là một trong hang, linh, minh, tung, mai, tuan.
  - Lá ghé phòng đầu tiên ra ngay tối đầu tiên đủ điều kiện, chọn người bạn đang thân nhất trong số đủ điều kiện. Các lá sau vào bốc chung với lá tối thường. Mỗi người một lần mỗi ván.
- Cân bằng lại bằng mô phỏng 2×2500 ván: việc chiều "Làm task" giảm XP từ 3 xuống 2, vì tối ở nhà giờ cũng ra XP. Lối chơi chăm chỉ lên Junior khoảng 46% (mục tiêu 42–49%).

## Kho mini-game và buổi đánh giá ngày 40 (Lily duyệt 14/11/2026)
- Mini-game không viết cứng theo ngày nữa: `minigames.json` có danh sách ngày mốc (`days`: 12, 26, 40) và kho game; mỗi game tự khai báo ngày được phép xuất hiện. Sáng ngày mốc rút ngẫu nhiên theo `weight` trong các game được phép, ưu tiên game chưa chơi. Engine: `useMinigames`, `drawMinigame`, `gradeOf`, `playMinigame(s, grade, extras)`.
- Ba kiểu chơi: `sort` (Dọn inbox), `schedule` (Chạy deadline), `quiz` (Thuyết trình). Chơi 1 lần, có hướng dẫn 1 câu và đếm ngược 3 giây. Hạn task: ô cuối của task bắt đầu muộn nhất đúng giờ hạn.
- Nhiệm vụ 8 trong handbook.json xét theo ngày mốc (`days: [12, 26]`), nên game nào ra ở hai ngày đó cũng tính.
- Ngày 40: lật hồ sơ (3 huy hiệu) → mini-game → phán quyết kết cục và màn thống kê. Nội dung ở `danh-gia.json`. Engine: `dossier`, `review`.
- Độ khó nhắm 40% Xuất sắc / 45% Đạt / 15% Trượt cho người chơi chăm chỉ; mô phỏng 2×2500 ván: Junior 47,6% và 46,6%.
- Hướng dẫn thêm mini-game: `huong-dan-minigame.md`.

## Cảnh mới và Pin khi ngủ dậy (Lily 14/11/2026)
- Ngủ dậy mỗi sáng (kể cả sáng thứ Hai sau cuối tuần): Pin +5 (`WAKE_PIN` trong engine.js), hiện thông báo "Ngủ dậy: Pin +5" khi vào văn phòng. Mô phỏng: Junior của lối chăm chỉ lên khoảng 60% nếu mini-game 40/45/15, nên độ khó mini-game đặt lại 25/50/25 (Junior 46,0% và 46,6%).
- Ngày 5 (MO_CANTEEN): chọn "rủ cả phòng" thì cả phòng intern ngồi ăn ở căng tin; chọn khác thì bạn đứng cạnh cô Ba, 2–3 người xếp hàng trước quầy. Khai báo bằng `scene` trong lựa chọn của lá.
- Ngày 10 (MO_MEETING): bắt đầu bằng cảnh mọi người ngồi sẵn trong phòng họp, lời kể và lựa chọn hiện tại đó, xong ai về vị trí người đó. Khai báo bằng `openScene` trong lá.
- Pin về 0 (17:55): người chơi xỉu giữa văn phòng rồi mới hiện kết cục "Về quê nuôi gà" (`early.burnout.faint` trong danh-gia.json).
- Ngày 40: mọi người trừ cô Ba tập trung ở phòng họp trước phán quyết (`gather` trong danh-gia.json).

## Quán trà sữa dưới tòa nhà (Lily 14/11/2026)
- Quán là trang riêng `visual-design/tra-sua.html` (trong bản chơi: cùng thư mục với `index.html`), cùng góc nhìn, bảng màu, nhân vật và HUD với phòng trọ. Có chị Thu chủ quán, quầy gọi món, kệ chờ lấy ly, đúng hai bàn nhỏ bên cửa kính, vỉa hè có xe máy và anh shipper.
- Mở quán bằng sự kiện: lá có `sceneAt: "trasua"` (H1 chị Hằng, TS_LINH, TS_TUNG, TS_MINH, TS_TUAN). Người rủ đứng chờ ở `room` như lá thường; nói chuyện thì hiện `intro` và nút "Xuống quán cùng …", chuyển cảnh sang quán, ở quán hiện `sceneLine` và các lựa chọn. Chọn xong người đó cầm ly đi lên trước, bạn ở lại quán và tự đi ra vỉa hè tới lối vào tòa nhà để lên văn phòng. Lá đầu tiên loại này mở quán cho cả ván (`trasua` vào `rooms`). Mô phỏng: quán mở trung vị ngày 4.
- Sau khi biết quán: thang máy có dòng "T · Quán trà sữa", xuống được từ sau lá buổi sáng đến trước khi về phòng trọ (không phải ngày 40). Mỗi ngày mua một lần, không tốn lượt chiều: mua cho mình Pin +2, mua cho đồng nghiệp Quan hệ chung +1 (không cộng thân thiết). Luật ở `TEA`, `teaOpen`, `buyTea` trong engine.js.
- Tầng Junior (Lily 13/12/2026): cùng luật, cùng trang `tra-sua.html`. Lá mở quán `TS_VY_KHAO` có ngày riêng (`day: 3`, chạy như lá có ngày của tầng Junior): chị Vy dẫn xuống quán khao mừng lên Junior, nên ván nào cũng mở quán từ ngày 3. Sau đó còn 4 lá rủ xuống quán rút như lá thường: `TS_KHOA`, `TS_NA` (Na đã đến, chưa đi du học), `TS_TUNG_JR`, `TS_THAO`; save đã qua ngày 3 thì lá nào trong số này đến trước sẽ mở quán (luật tầng Intern). Lá nào cũng có một lựa chọn lạnh (Quan hệ −2) như H1 của tầng Intern, để không đẩy Quan hệ cả tầng lên. `requires.rooms` (mới): lá chỉ ra khi đã biết các nơi đó; `EO_THANG_MAY` ("bạn bấm nút Quán trà sữa") cần `trasua`. Ở quán, ván Junior gặp thêm chị Vy, Khoa, chị Thảo, Na (khi Na còn ở công ty). Kiểm tra: `node mo-phong/kiem-tra-junior.mjs`, mục Quán trà sữa.
- Thỉnh thoảng (60%) gặp một đồng nghiệp đang xếp hàng hoặc chờ lấy ly; nói chuyện tính vào nhiệm vụ "Chào hỏi cả công ty".
- Mô phỏng 2×2500 ván với bot mua mỗi ngày theo trọng số của nó: chăm chỉ lên Junior 46,2% và 44,3% (mục tiêu 42–49%).

## Sự kiện có cảnh, ngày đặc biệt, KPI tuần (Lily duyệt 15/11/2026)
**Trường `stage`** (dùng chung cho mọi lá có cảnh): `{map: "office"|"home", spot, time, people?, mood?, eyebrow?, button?}`. Khi lá chạy: bong bóng "!" hiện trên đầu nhân vật khoảng 1,3 giây, màn chuyển cảnh, mọi người đứng vào chỗ (`spot` là tên chỗ trong bảng SPOTS của từng trang), rồi mới hiện lời kể và lựa chọn. `people` là id nhân vật (kể cả 4 nhân vật phụ mới: `sep_tong`, `chu_tro`, `shipper`, `hang_xom`, dùng lại mẫu người có sẵn, đổi màu). `mood: "dark"` làm tối phòng (cúp điện). `MO_MEETING.openScene` cũ đã chuyển sang `stage`; trang vẫn đọc `openScene` cho save cũ. Thêm (Lily 16/12, ông già Noel thật): `visitor: {who, gift}` cho một người đến từ thang máy (`who` trong EXTRA_PEOPLE, ví dụ `ong_gia_noel`): ông đi tới chỗ `guest` của spot, rồi người trong `people` mới đi bộ tới vây quanh; chọn xong, ông trao đạo cụ `gift` cho từng người, lựa chọn có quà đồ nội thất thì hộp mở ra thành chính món đó và bạn giơ lên khoe; bấm tiếp, ông quay về thang máy. `floors: {junior: {spot, people}}` cho lá dùng chung hai tầng: chỗ và người riêng của tầng đó.

**Sự kiện** (`type: "event"`):
- `when: "night"`: sự kiện ở nhà (EN_*), rút chung kho lá tối. Tỉ lệ một đêm có lá: `nhip-choi.json events.night`.
- `when: "midday"`: sự kiện ở công ty (EO_*), rút lúc 08:29 với xác suất `events.midday`, xảy ra sau khi xong chuyện buổi sáng, trước việc buổi chiều. Trong lúc chờ xử lý, việc buổi chiều bị khóa.
- Lá có `when` không vào kho rút buổi sáng.

**Ngày đặc biệt** (`type: "special_day"`): mỗi tuần trong `specialDays.weeks` có xác suất `chance` rơi vào một ngày thường (không phải ngày mở phòng, mini-game, ngày 40). Không báo trước. `weekday` (0 = thứ Hai) ghim vào thứ đó. `rules`:
- `npc`: buổi sáng chỉ rút lá của người này.
- `skipMorningCard`: bỏ chuyện buổi sáng, vào thẳng buổi chiều.
- `actions.<việc>.off`: đóng việc đó (chuỗi là lý do hiện cho người chơi); `.mult`: nhân hiệu ứng (`close` = thân thiết); `.add`: cộng thêm.
- `shirt`: màu áo cả văn phòng (người chơi chỉ đổi nếu chọn lựa chọn đầu).
- `note`: dòng ghi chú trên HUD.

**KPI tuần** (`nhip-choi.json kpi`): giao sáng thứ Hai các tuần trong `kpi.weeks` (2–5; 40 ngày chỉ có 6 tuần làm việc), chấm tối thứ Sáu. Ba dạng `goal`: `action_count` (làm việc X n lần), `stat_min` (chỉ số không xuống dưới n cả tuần), `stat_gain` (chỉ số tăng thêm n). Đạt thì nhận `reward` (không bao giờ có XP) và câu `lineOk`; trượt chỉ nghe `lineFail`, không bị phạt. Đạt `badge.min` tuần thì có huy hiệu `nhan_vien_kpi` (danh-gia.json).

**Chỗ đặt đối tác** (`placements.json`, chưa bật): `slots` là các chỗ có thể hiện liên kết (bảng tin sảnh, màn hình laptop), `items` để trống. Luật cố định trong `placements.js`: luôn ghi nhãn "Liên kết đối tác", lưu game trước khi mở tab mới, và không bao giờ thưởng gì trong game cho việc bấm.

## Phần mở đầu và tutorial (Lily duyệt 15/11/2026)
- Nội dung chữ: `mo-dau.json` (welcome, Ảnh thẻ hồ sơ, Phiếu thông tin nhân viên mới, 4 thẻ dẫn truyện, tutorial Ngày 1, mẹo lần đầu). Code: `visual-design/mo-dau.js`.
- Giao diện theo hướng B "Tòa nhà bảy tầng" (Lily chọn 15/11): màn chào là tòa nhà 7 tầng, Ảnh thẻ là gương trong thang máy (một khung 3D nhỏ chỉ có nhân vật, kéo để xoay), Phiếu là bìa kẹp hồ sơ trên quầy lễ tân, chị Mai phản ứng với tên trong bong bóng thoại. Mỗi màn phủ kín trang, map 3D không hiện phía sau. Máy tính xếp hai cột, điện thoại xếp một cột.
- Trang mở mới (không phải từ phòng trọ hay quán trà sữa về) hiện welcome: chưa có ván thì "Bắt đầu thử việc", có ván thì "Đi làm tiếp" kèm "Ván mới" (bấm hai lần). Chơi lại từ màn kết hoặc Sổ tay đi lại Ảnh thẻ, Phiếu (giữ lựa chọn cũ) và dẫn truyện.
- Ngoại hình chỉ đổi hình, không đổi chỉ số: kiểu tóc, màu tóc, phụ kiện (`LOOKS` trong world.js). Áo sơ mi trắng và dây thẻ intern cố định. Ván lưu `name` và `look`; ván cũ chỉ có `female` thì tự đổi sang tóc dài/ngắn. Nút Nam/Nữ trên HUD đã bỏ ở cả 3 trang.
- Tên: viết `{ten}` (hoặc `{TEN}` viết hoa) trong bất kỳ câu nào của lá, câu thoại, KPI, đánh giá; game tự thay bằng tên người chơi (`G.fillName`). Đang dùng ở lá D1, câu Sổ tay, lời giới thiệu lần đầu của anh Tuấn, giấy nhớ KPI, lật hồ sơ ngày 40, nút chia sẻ kết cục và dòng "Intern · tên" trên HUD.
- Cách xưng hô: viết `{anh_chi}` (hoặc `{Anh_chi}` khi đứng đầu câu) ở câu thoại mà intern mới (Na, các bạn thực tập sau này) gọi người chơi; game thay bằng "anh" hoặc "chị" theo ô Giới tính trên Phiếu nhân viên mới (lưu trong save là `gender`: `nam` / `nu`). Save cũ chưa có giới tính được đưa lại Phiếu (giữ tên) để tích trước khi chơi tiếp; nếu vẫn thiếu thì game đọc "anh/chị". Lily chốt 10/12.
- Tutorial Ngày 1 do chị Mai dẫn, chỉ hiện khi không có hộp thoại nào đang mở; tắt được ở bước đầu. Chỉ chạy một lần mỗi trình duyệt (`localStorage` khóa `ssns-huong-dan`), bước cuối ở phòng trọ tối ngày 1. Mẹo lần đầu (căng tin, quán trà sữa, KPI, ngày đặc biệt, Pin dưới 20, thân thiết 40) mỗi mẹo hiện một lần.

## Đợt 1 của plan "ván thứ hai" (16/11)
- `danh-gia.json` → `endings[].when` thêm hai điều kiện: `closeCount: {min, count}` (ít nhất `count` người có độ thân ≥ `min`) và `actions: {id: n}` (đã làm việc chiều đó ≥ n lần). Kết cục mới: `phu_bep`, `ca_phong`.
- `danh-gia.json` → `collection.hints`: câu gợi ý cho mục chưa mở trong Bộ sưu tập, khóa theo id kết cục / cờ huy hiệu / id lá. Thêm kết cục, huy hiệu hay sự kiện mới thì thêm một dòng gợi ý ở đây.
- `danh-gia.json` → `share.url`: địa chỉ in ở chân thẻ chia sẻ (để trống đến khi deploy).
- Hồ sơ người chơi nằm ở `ho-so.js`, lưu ở khóa riêng `ssns-profile` (ván mới không xóa nó). Save một ván thêm `played` (các lá đã trả lời) và `dayLog` (mỗi ngày: có tăng không, Pin cuối ngày dưới 20 không).
- `than-thiet.json`: đặc quyền thân thiết. Mỗi đặc quyền: `id`, `npc`, `at` (40 hoặc 60), `name`, `line` (câu hiển thị trong màn Thân thiết), `effect.kind` (action_add, no_extra, heads_up, forgive_loss, minigame_upgrade, kpi_head, kpi_rescue, wake_bonus; `once: true` = một lần trong ván). `headsUp` là câu tin nhắn báo trước, `eventHints` là gợi ý của chị Mai cho 6 sự kiện giữa buổi (thêm sự kiện giữa buổi mới thì thêm một dòng). Ngưỡng 80 chỉ đổi danh hiệu (`title80`).
- `than-thiet.json` → `gifts`: quà mang sang ván sau (`needs`: best / ending / ever; `effect`: close_start, stat_start, wake_days). Màn chọn quà hiện sau bước Ký tên, từ ván thứ hai nếu hồ sơ đã mở khóa ít nhất một quà. Mỗi ván một quà, không cho XP, không tick sẵn nhiệm vụ.
- `do-luong.json`: bộ đếm ẩn danh. `endpoint` để trống = chỉ đếm trong trình duyệt, không gửi đi đâu.
- `the-ket-cuc.js`: vẽ thẻ chia sẻ 1080×1350 bằng canvas. Chân thẻ lấy `share.url` trong `danh-gia.json` (đang trống, hỏi Lily khi deploy).

## Event theo ngày thật: Giếng thần kho hồ sơ (Lily 19/11/2026)
- Lịch nằm ở `su-kien.json`: `from` 2026-11-19, `to` 2026-12-01, tính cả hai đầu theo giờ máy người chơi (giả định: "đến 1/12" là hết 23:59 ngày 1/12). Ngoài khoảng đó mọi thứ của event tự ẩn; bot mô phỏng không nạp file này nên kết quả cân bằng y như cũ. Thử ngày khác: thêm `?ngay=2026-12-02` vào địa chỉ trang. Xem ngay ngày Giếng thần: `?thu=gieng_than` mở một ván nháp đúng sáng ngày đó (ngày 11, không lưu, không mở gì trong Bộ sưu tập; tan làm là hết ván nháp). Mini-game Ghép báo cáo: `?thu=ghep_bao_cao`. Engine: `useEvents`, `eventOn`, `eventLines`, `eventGameToPlay`, `playEventGame`, `validateEvents`.
- Trường mới trong lá: `event` (lá chỉ ra khi event đang chạy) và `deck` (lá không vào kho rút thường, chỉ rút vào ngày đặc biệt có `rules.deck` cùng tên).
- Ngày đặc biệt `SD_GIENG_THAN` (đổi 19/11 theo yêu cầu Lily): mỗi người chơi (mỗi trình duyệt) gặp đúng **một lần**, ngay khi mở game trong thời gian event (`firstOpen` trong su-kien.json, engine `queueEventDay`; trang ghi "đã gặp" vào hồ sơ `ssns-profile`, ván mới không xóa). Ngày này không còn rút ngẫu nhiên theo tuần.
  - Là **ngày ngoài lịch** (sửa lỗi đụng độ, Lily 19/11): Giếng thần luôn được ưu tiên và không chiếm chỗ của chuyện nào. Ngày thật được giữ nguyên (`heldDay`: mở phòng, ngày đặc biệt của tuần, giấy KPI, mini-game, mảnh báo cáo, lá buổi sáng, sự kiện giữa buổi) và đến ngay sáng hôm sau, cùng số ngày. Số ngày, tuần, KPI thứ Sáu, ngày 40 không đổi; dải 40 ngày trên thẻ kết cục không có ngày này. Chỉ số và việc làm trong ngày Giếng thần vẫn tính như mọi ngày. HUD ghi "Ngày ngoài lịch (trước ngày N)".
  - Trước đây (lỗi Lily gặp): Giếng thần chỉ chen vào ngày làm việc thường, nên bị đẩy lùi qua ngày mở phòng, ngày mini-game, sau một ngày đặc biệt khác, không bao giờ rơi vào ngày 40; và khi chen vào thì ghi đè ngày đặc biệt của tuần (ngày đó mất luôn).
  - Đang ở buổi sáng (bất kỳ ngày nào trừ ngày 1, kể cả đã trả lời lá mở phòng hay ngày đặc biệt khác): sáng đó thành ngày Giếng thần luôn.
  - Đang giữa ngày (buổi chiều, tối ở văn phòng hay phòng trọ, cuối tuần): sáng hôm sau ở văn phòng, có thông báo nhỏ (`soon`).
  - Ván mới: Giếng thần chỉ xuất hiện từ ngày 2 trở đi (Lily 19/11). Người chơi mới chơi ngày 1 (chị Mai hướng dẫn) và ngày 2 như thường, rồi gặp Giếng thần sáng hôm sau, trước ngày 3. Người mở lại save đang ở sáng ngày 2 thì gặp ngay.
  - Ván đã kết thúc (màn kết cục): hẹn sang ván mới, như người chơi mới (trước ngày 3).
  - Người chơi chủ động xóa ván đang có để chơi lại (Lily 19/11: "Ván mới" bấm hai lần ở màn chào, hoặc "Chơi lại từ đầu" bấm hai lần trong Sổ tay): hồ sơ quên luôn dấu "đã gặp" (`forgetEvents`), ván mới gặp lại Giếng thần trước ngày 3. Bộ sưu tập vẫn giữ lá đã mở. Bấm "Chơi lại" ở màn kết cục sau khi ván tự kết thúc thì không tính là xóa, dấu "đã gặp" vẫn giữ.
  - Kiểm tra từng kiểu đụng độ và thử vào game ở mọi thời điểm của 30 ván: `node kich-ban/mo-phong/kiem-tra-gieng-than.mjs`.
  - Chỉ tính "đã gặp" khi người chơi bấm chọn trong hộp thoại ngày Giếng thần; ván nháp `?thu=gieng_than` không tính. `rules.look: "gieng_than"` đổi cả tầng sang tông "thời Chiến Quốc công sở" (trời tím chàm hoàng hôn, đèn ấm, đèn lồng giấy đỏ dọc hành lang, giếng đá có dây thừng thiêng ở sảnh với 5 mảnh ngọc hồng tím bay quanh, nút và nhãn nhấn màu đỏ son; chỉ lấy cảm hứng, không dùng tên, hình, logo gốc), `rules.shirt` cho đồng phục đỏ son, `rules.deck` cho 5 lá chuyện lạ (G_TUAN_2005, G_BUZZ, G_DIA_MEM, G_FAX, G_RAN_SAN_MOI), `rules.shard` cho chắc chắn một mảnh. Nếu event hết trước ngày đã hẹn thì ngày đó thành ngày thường.
- Mảnh báo cáo (`shards`): mỗi sáng ngày làm việc thường (không phải ngày 1, ngày mở phòng, ngày mini-game, ngày 40) có 35% nhặt một mảnh, báo bằng thông báo nhỏ; HUD văn phòng và phòng trọ có dòng "Event Giếng thần · đến hết 1/12 · Mảnh báo cáo n/5". Lưu trong ván: `events.gieng_than = {shards, game}`.
- Đủ 5 mảnh: sáng đó (sau ngày đặc biệt và KPI, trước lá buổi sáng; nếu mảnh thứ 5 nhặt trong ngày Giếng thần thì sáng hôm sau) chơi mini-game `ghep_bao_cao` (kiểu mới `match`), một lần mỗi ván, không dùng đặc quyền thân thiết. Xuất sắc hoặc Đạt thì có huy hiệu `bao_cao_ngoc` (group `su_kien`: mục "Event" riêng trong Bộ sưu tập, không vào hồ sơ ngày 40). Thưởng chỉ có Uy tín, không có XP.
- Bộ sưu tập: lá có `event` nằm ở mục "Event" của tab Câu chuyện thay vì mục thường.
- Mô phỏng 2×2000 ván với event bật (bot không chơi phần ghép): chăm chỉ lên Junior 39,2% so với 40,5% khi tắt.

## Tầng Junior: bộ file dữ liệu riêng (10/12/2026)
Xuất từ doc Kịch bản tầng Junior (đợt 1, 2, 3 Lily duyệt 10/12). Từ 11/12 engine đọc các file này (xem mục "Tầng Junior trong engine" bên dưới); bot `mo-phong/mo-phong-junior.mjs` (luật tự chạy) và `mo-phong/choi-thu-junior.mjs` (engine thật) chạy trên chúng.
- `cards-junior.json`: 96 lá, cùng cấu trúc `cards.json`. `cau-thoai-junior.json`: 60 câu "gặp lại đứa intern cũ", 80 câu người tầng 2, câu lẻ (Na từ nước ngoài, cô Ba, chị Hiền). `danh-gia-junior.json`: 7 kết cục tự nhận, 2 kết cục bắt buộc, luật sa thải, luật Na, huy hiệu. `nhip-choi-junior.json`: chỉ số lúc vào, giai đoạn, việc chiều, KPI tuần và KPI ẩn, mini-game, 360 độ. `handbook-junior.json`: sổ tay 10 ô.
- Khóa mới trong lá: `effects.na` (tay nghề Na, 0 đến 10); `close: {npc: n}` (chỉ cộng thân thiết, không cộng Quan hệ chung; "qh +n (chung)" trong doc là `qhTarget: null`); `requires` trên từng lựa chọn; `requires.minDay`, `requires.weekActionsMax`; `removeFlags` (BB3 "Không cười" gỡ `giu_nu_cuoi`); `introVariants` (rút một câu mở đầu); `introIf: [{flags, intro}]` (đổi câu mở đầu theo cờ, Lily duyệt 10/12); `messages` (thông báo hiện lần lượt, `ui: "lockscreen"`); `unlocks` là danh sách phòng, `unlocksActions` là việc chiều mở thêm; `trigger` (lá chạy theo luật, không rút: `na_hong`, `na_thu_viec`, `kpi_fail`, `sa_thai`); `branches` (NA_THU_VIEC: nhánh qua và nhánh trượt); `afterLine` (câu nối sau mọi lựa chọn); `timedRule` (luật có hạn: mì gói 5 ngày ở A2, trông hộ dự án từ HI1 đến HI2); `countsAs` (lựa chọn tính như một lần việc chiều); `hiddenKpi`, `kpiNextWeek`; `perk` (đặc quyền của lá sự kiện nhân vật, chữ của doc); `scene` (chữ mô tả cảnh, chưa là `stage`); `docNote` (ghi chú nguyên văn của doc cho người code, game không hiện).
- Giai đoạn: 1 đến ngày 12, 2 đến ngày 26, 3 đến ngày 40, 4 từ ngày 41. `rules` của ngày đặc biệt dùng cùng cú pháp tầng Intern, thêm `replaceWith` (SD_AI: Làm task thành Học dùng AI).
- Chưa có trong doc nên còn trống: câu chị Vy giao KPI và câu khen/nhắc, phần thưởng từng ô sổ tay, tên 5 huy hiệu `than_voi_*`, ngày mở cầu thang bộ (tạm mở từ đầu), nội dung mini-game tầng Junior.

## Tầng Junior trong engine (11/12/2026)
Một engine cho cả hai tầng (Plan story: "xây thêm tầng trên cùng một cái móng"). Luật của tầng lấy từ file dữ liệu, tầng của ván lấy từ `s.floor`; mọi luật mới chỉ chạy khi `s.floor` là `junior`, nên tầng Intern chơi y như cũ (bot `mo-phong.mjs` vẫn ra đúng 40,6% / 39,7%).
- Trang tầng 2 gọi `useRhythm(nhip-choi-junior.json)`, `useReview(danh-gia-junior.json, handbook-junior.json)`, rồi `newGame({floor: 'junior'})`. `nhip-choi-junior.json` mang chỉ số lúc vào, 9 người, giai đoạn, việc chiều; ván mới có sẵn sổ tay, không có lá ngày đầu của tầng 1, không có ngày 40 và không có luật "Uy tín dưới 10 là bị cho nghỉ".
- Việc chiều tầng 2: thêm khóa `room` (phòng phải mở), `fromDay`, `needs` (cú pháp requires: Na đi du học thì hết Dạy và Giao việc), `opensWith` (Học dùng AI mở sau SD_AI), `daysPerWeek`, `countsAs` (1:1 cũng là một lần báo tiến độ), `failChance` + `onFail {card, counter, max}` (Giao việc hỏng thì NA_NHAM sáng làm việc kế tiếp, tối đa 3 lần), `safeWeeklyIfFlags` (đặc quyền E_NA). Việc chưa có câu kết quả riêng thì mượn câu của việc cùng tên ở tầng 1, không có thì hiện tên việc.
- Sáng theo luật, không rút (thứ tự): biên bản, Na thử việc (ngày 45, và 75 nếu trượt; nhánh `branches` theo tay nghề và số lần hỏng), Na đi du học (sau ngày 76, ngày làm việc kế tiếp), lá có `day` riêng (HH_A ngày 15). Sau đó mới tới mini-game, rồi lời mời kết cục, rồi lá rút.
- Lời mời kết cục: xét cuối ngày (`nextDay`). Mở thì sáng hôm sau người mời đứng chờ thay lá buổi sáng (`todaysOffer`, `laterOffer`, `acceptOffer`); tụt dưới mốc thì treo và người mời nhắn `pauseLine`; đủ lại thì mở lại trong Sổ tay, không đứng chờ lần hai. `offerWarnings` cho dòng "sắp treo" (còn hơn mốc từ 5 điểm trở xuống), `offerList` cho mục "Kết cục đang mở".
- Sa thải: xét lúc 17:55 theo `forced[fired].watch` (thẻ vàng tối đó, biên bản sáng làm việc sau khi hết hạn, 5 ngày Tám chuyện gấp đôi Quan hệ, phòng họp riêng lúc 17:55). Hạn tính theo ngày lịch như bot, nên hạn rơi vào cuối tuần thì xét sáng thứ Hai. `firedReport` ghép danh sách vi phạm từ cờ thật của ván.
- KPI tuần: mọi tuần từ tuần 2; thêm kiểu `action_ok_count` và `action_max`; KPI cần việc chưa mở (Na trước ngày 5) không được giao; `kpiNextWeek` của BB1 giao KPI của chị Thảo tuần sau. KPI ẩn do lá có `hiddenKpi` bắt đầu, xét đầu buổi chiều thứ Sáu tuần đó: trượt thì lá `onFail.card` chiếm buổi chiều (`afternoonCard`).
- Ngày đặc biệt có `weeks` (SD_AI tuần 5 hoặc 6) đến chắc chắn một lần, chia đều các tuần đó; `replaceWith` đổi một việc chiều cả ngày.
- Lá: `close`, `removeFlags`, `requires` trên lựa chọn (`choicesFor` giữ số thứ tự gốc), `introIf` / `introVariants` (`cardIntro`, cả ngày một câu), `timedRule` (A2 thêm `actions` để engine áp: ăn trưa nửa Pin 5 ngày), `afterLine` (chooseOption trả về `after`), lá tối có `day` (HH_A_HOI), lá tối hẹn lại (B2, HI_DEM). Sáng không còn lá nào thì buổi sáng vẫn mở để trang hiện tin 08:29, trang gọi `endMorning`.
- Sổ tay thêm kiểu `flag`, `kpi_done`, `minigame_grade`, `closeness_any` có `npcs`.
- Kiểm tra: `node mo-phong/kiem-tra-junior.mjs` (71 mục). Bot bằng engine thật: `N=2000 node mo-phong/choi-thu-junior.mjs`.
- Còn trống, chờ doc: câu chị Vy giao KPI và câu khen/nhắc (8 KPI chưa có `lineOk`/`lineFail`), câu kết quả cho 1:1, Dạy intern, Giao việc, Học dùng AI, nội dung mini-game tầng 2, màn 360 độ, đặc quyền E_VY, E_KHOA, E_TUNG, E_LINH (bot mô phỏng cũng chưa tính).

## Tầng Junior: hồ sơ, màn chào, màn kết thúc (11/12/2026)
- Hồ sơ (`ho-so.js`): những gì ván Junior mở được ghi kèm tên tầng (`junior.ky_cuu`, `junior.giu_nu_cuoi`, `junior.<id lá>`), vì hai tầng có vài id trùng mà không cùng nghĩa (burnout, fired, than_voi_tung, than_voi_linh, EO_THANG_MAY). Tầng 1 giữ id trần nên hồ sơ cũ đọc như trước. Quà cho ván tầng 1 sau (`than-thiet.json`) chỉ nhìn các ván tầng 1.
- Bộ sưu tập hiện bộ của tầng đang chơi: ván Junior thấy 9 kết cục (7 tự nhận và 2 bắt buộc), 13 huy hiệu, lá của `cards-junior.json`; ô chưa mở dùng `hint` của từng kết cục.
- Màn kết thúc Junior theo `danh-gia-junior.json` `text.after`: "Đã phá giải x/7 kết cục tầng Junior. Còn y." (đủ 7 thì câu bảng lương), thẻ chia sẻ (nhãn "TẦNG 2 · JUNIOR", ô ngày bằng số ngày của ván), nút "Ván mới ở tầng 2". Hộp xác nhận nhận lời mời theo `text.confirm` ("Nhận và kết thúc" bấm hai lần, "Chơi tiếp").
- Màn chào: người chơi đã lên Junior (kết cục `junior` ở tầng 1, hoặc đã mở gì đó ở tầng 2) có thêm nút "Ván mới ở tầng 2", và nút "Ván mới" đổi thành "Ván mới ở tầng 1". Ván Junior đang chơi hiện "Tầng Junior · Ngày n" dưới "Đi làm tiếp" và đưa thẳng lên tầng 2. Kết cục `junior` ở tầng 1 có nút "Lên tầng 2" (giữ tên, ngoại hình, phòng trọ).
- Ván Junior xuống tầng 1 chỉ thấy nhãn việc chiều ở chỗ ván đó có việc (căng tin).

## Cảnh riêng cho mỗi kết cục (13/12/2026)
- Mỗi kết cục có một cảnh ngắn diễn ra đúng nơi câu `scene` kể, trước thẻ kết cục: chuyển cảnh (thẻ đen ghi giờ, nơi, tên kết cục), mọi người vào vị trí, camera kéo gần, lời hiện từng nhịp với bong bóng trên đầu người nói, đạo cụ trao tay. Xong cảnh mới tới thẻ kết cục như cũ; cảnh vẫn đứng sau thẻ.
- Khai báo bằng khối `canh` trên kết cục (`danh-gia.json` `endings[]` và `early.*`, `danh-gia-junior.json` `endings[]` và `forced[]`): `spot` (chỗ có tên trên bản đồ tầng, `SPOTS` trong `ban-do-*.js`), `time`, `when` (tùy chọn, thay thứ trong tuần: "Ngày 41", "Quý sau"), `people` (id kịch bản, đứng theo thứ tự chỗ của spot), `from` (tùy chọn: bắt đầu ở điểm bấm này rồi tự đi tới, như ôm thùng từ bàn ra sảnh), `props` (đạo cụ trên tay ai `on`, hoặc đặt ở `at` của một spot có `anchor`, `hidden` để hiện ở nhịp sau), `beats` (lời theo nhịp: `text`, `who` người nói, `give` trao đạo cụ, `show` hiện đạo cụ, `focus` đưa camera sang spot khác, `flash` đèn chụp ảnh), `button`.
- Một nguồn chữ: `beats` nối lại bằng dấu cách phải đúng từng chữ câu `scene` (thẻ kết cục và ảnh chia sẻ vẫn đọc `scene`). Sai là trang báo trong console.
- Ngày 40: phán quyết anh Tuấn đọc ngay trong phòng họp, rồi mới chuyển sang nơi của kết cục. Pin về 0: cảnh xỉu vẫn đi trước.
- Đã có cảnh: tầng 1 Junior (căng tin), Văn nghệ (sảnh, kịch bản không nói nơi nên chọn sảnh), Phụ bếp (cửa phòng anh Tuấn), Cả phòng giữ lại (phòng họp), Thêm 30 ngày và Mạnh dạn ở chỗ khác (quầy chị Mai), Cảm ơn em (ôm thùng từ bàn ra sảnh); tầng 2 Senior (góc cửa sổ, thang máy sáng số 3), Trưởng ban phong trào (pantry), Junior kỳ cựu (cái cây góc phòng). Ván Junior diễn ở tầng 1 (`tang: "1"`, đi thang máy xuống rồi mới diễn; `opens` mở tạm phòng đang đóng với ván Junior): Gương mặt tuyển dụng (poster đứng ở sảnh), Người được intern nhớ (Phòng Intern), Nhảy việc (sảnh: trả thẻ, hộp cơm cô Ba, Na vẫy ở thang máy), Chuyên gia AI (phòng họp kín chỗ), Nội quy đã ghim (quầy chị Mai, đổi thẻ). Ngoài tòa nhà: một bối cảnh dùng chung dựng cạnh mỗi tầng (`buildOutside` trong `canh-ket-cuc.js`, spot `que` và `cong_ty_moi`): Về quê nuôi gà cả hai tầng (sân quê, chuồng gà, điện thoại rung; cảnh xỉu vẫn đi trước), Chuyên viên sửa một chút (văn phòng công ty mới có bể cá, vị khách cũ là sếp mới). Đủ 18/18 kết cục có cảnh.
- Mỗi cảnh chỉ chạy một lần (`endSceneSeen`): tải lại trang thì vào thẳng thẻ kết cục. Sổ tay vẫn giấu kết cục: cảnh chỉ chạy sau khi đã nhận.
- `truong_ban`: câu "(nối kết cục Trưởng ban văn nghệ không lương của tầng Intern)" là ghi chú thiết kế, trước hiện lên màn kết cục; đã chuyển sang `note`.
- Xem thử một cảnh không cần chơi tới cuối: thêm `?canh=<id kết cục>` vào trang của tầng đó (`index.html?canh=phu_bep`, `tang-junior.html?canh=senior`; cảnh Junior ở tầng 1 tự chuyển sang `index.html?canh=…&van=junior`). Chạy trên ván nháp: không lưu, không vào Bộ sưu tập, ván thật giữ nguyên.
