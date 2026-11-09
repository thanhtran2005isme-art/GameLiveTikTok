# BOSS BATTLE LIVE

> **Current runtime mode (2026-11-09): SIMULATION ONLY.** MVP 2.6 symmetric PvP is active. TikTokAdapter source/tests are retained for future work, but the runtime has no TikTok connection controls, socket handlers or auto-connect path. Use local Simulation Mode only until the owner explicitly requests TikTok integration. Simulation-only runtime was introduced in `b8c7ccba`; phase reporting and current-flow documentation were refined in `5dfc6c7`. CI [run 42582085484](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42582085484) passed 41/41 tests, typecheck and production build. P0 manual browser/Spine/LIVE Studio acceptance remains pending.

> Web game PvP hai phe, nhận tương tác giả lập trên máy streamer và phát hình ảnh qua TikTok LIVE Studio.

<p align="center">
  <strong>One Boss. One Community. One Live Battle.</strong>
</p>

---

## Khởi động nhanh trên Windows (Simulation Mode)

1. Đồng bộ nhánh `main`: `git pull --ff-only origin main` (sau khi kiểm tra working tree sạch).
2. Nhấp đúp `run.bat`, hoặc chạy `npm run dev` trong thư mục dự án.
3. Launcher chạy một Node.js process manager (không lồng `concurrently` / `tsx watch` qua Windows CMD), khởi động Backend trước và xác nhận `http://127.0.0.1:3001/api/health` trả về `status: ok`, `phase: mvp2.6` và `inputMode: simulation`, rồi mới mở Vite Frontend ở `http://127.0.0.1:5173/`.
4. Mở `/game` để xem trận PvP; nhấn **BẬT GIẢ LẬP** trên Dashboard.

Nếu Backend không mở được cổng 3001, launcher sẽ báo nguyên nhân thay vì để Vite liên tục báo `ECONNREFUSED`. Nếu cổng 3001 đã có tiến trình chiếm dụng, launcher yêu cầu đóng tiến trình cũ. **Backend chạy ở chế độ ổn định (không tự reload); khi sửa source backend hãy khởi động lại `run.bat`. Frontend vẫn hỗ trợ HMR.** Kiểm tra log `[dev:server]` và cài đặt `.env` (`HOST=127.0.0.1`, `PORT=3001`). Tắt các tiến trình dev cũ trước khi chạy lại `run.bat`. `npm run dev:web` chỉ chạy Frontend độc lập, không tự mở Backend.

**Nếu cửa sổ CMD tự đóng hoặc lỗi:** chạy từ CMD đã mở sẵn bằng `cmd /k run.bat`. Từ bản này, `run.bat` sẽ dừng tại màn hình kết quả dù exit code là 0 hay khác 0; bản ghi Backend/Vite/launcher được lưu vào `logs/dev-session.log` (file chỉ lưu trên máy, đã thêm vào .gitignore). Nếu cần gửi log để hỗ trợ, hãy kiểm tra và ẩn thông tin cá nhân/bí mật trước khi chia sẻ. **Chưa xác định được nguyên nhân crash trên máy Windows 10 cho tới khi xem log thực tế.**

TikTok LIVE API vẫn tạm hoãn; không có kết nối TikTok thật ở chế độ này.

---

## 1. Giới thiệu dự án

**Boss Battle LIVE** là web game PvP tương tác dành cho streamer. MVP 2.6 có hai phe Player và Boss đối xứng; cả hai phe đều có fighter Zoro thật và cùng luật chiến đấu. Runtime hiện chỉ bật Simulation Mode: người xem ảo, comment và quà demo đi qua Game Server. TikTokAdapter source/tests được giữ lại cho giai đoạn sau nhưng hiện không được khởi tạo hoặc kết nối.

Game chạy trên máy tính của streamer bằng trình duyệt. TikTok LIVE Studio chỉ dùng để capture cửa sổ game và phát livestream. Người xem chủ yếu xem bằng điện thoại, bình luận hoặc thả tim trực tiếp trên TikTok; họ không cần cài ứng dụng hay mở website riêng.

### Mục tiêu sản phẩm

- Tạo trải nghiệm LIVE mà người xem cảm thấy mình đang tham gia trận đấu, không chỉ đứng ngoài quan sát.
- Biến chat, like và gift thành sự kiện gameplay dễ hiểu, có phản hồi trực quan.
- Tạo vòng chơi liên tục: chờ Boss → tập hợp chiến binh → chiến đấu → hạ Boss → công bố kết quả → Boss tiếp theo.
- Có bảng xếp hạng, thành tích và tiến trình để khuyến khích người xem quay lại.
- Xây dựng kiến trúc có thể mở rộng sang nhiều Boss, bản đồ, lớp nhân vật và chế độ chơi.

### Định hướng hiện tại

| Hạng mục | Định hướng |
|---|---|
| Sản phẩm | Web game chạy local trên PC streamer |
| Thể loại | Two-faction PvP / Interactive LIVE Game |
| Khung hình game | Ngang 16:9 |
| Độ phân giải thiết kế | 1920 × 1080 |
| Phong cách hình ảnh | 2.5D Isometric là định hướng đề xuất |
| Game engine | Phaser 3 |
| Frontend | React + TypeScript + Vite |
| Game backend | Node.js + TypeScript |
| Realtime | Socket.IO 4.8.4 |
| Simulation adapter | Đã triển khai trong backend |
| Input runtime | Simulation Mode only; không có đường kết nối TikTok LIVE trong runtime |
| Phần mềm phát sóng | TikTok LIVE Studio |
| Nguồn capture | Window Capture |
| Ngôn ngữ tài liệu | Tiếng Việt |

> **Lưu ý:** 2.5D Isometric là hướng đồ họa đề xuất cho prototype, không phải ràng buộc bắt buộc. Có thể điều chỉnh sau khi dựng thử đấu trường và kiểm tra khả năng đọc trên màn hình điện thoại.

---

## 2. Trải nghiệm người dùng

### 2.1. Người xem TikTok LIVE

Người xem chỉ cần mở livestream trên điện thoại. Họ có thể:

1. Nhìn thấy Boss, thanh máu và các chiến binh đang chiến đấu.
2. Bình luận lệnh ngắn để tham gia hoặc chọn hành động.
3. Thả tim để đóng góp năng lượng cho toàn đội.
4. Gửi quà tặng để kích hoạt hiệu ứng hoặc kỹ năng theo cấu hình của streamer.
5. Theo dõi sát thương, thành tích cá nhân và kết quả trận đấu.

Người xem không cần cài game, đăng ký tài khoản game hoặc truy cập trang web riêng.

### 2.2. Streamer

Streamer vận hành hệ thống trên một máy tính:

1. Mở Dashboard và backend game.
2. Chọn số người xem ảo và nhấn **BẬT GIẢ LẬP** trên Dashboard.
3. Mở trang game trong Chrome hoặc Edge.
4. Mở TikTok LIVE Studio và capture cửa sổ game.
5. Điều khiển trận đấu từ Dashboard riêng.
6. Theo dõi trạng thái kết nối, số người tham gia và sự kiện LIVE.

### 2.3. Luồng dữ liệu tổng quát

~~~mermaid
flowchart TD
    A["Simulation Dashboard"] --> B["Socket.IO"]
    B --> C["Node.js Game Backend"]
    C --> D["GameEngine / Event Queue"]
    D --> E["Authoritative Match State"]
    E --> B
    B --> F["Dashboard + Game Display"]
    F --> G["Phaser Renderer"]
    G --> H["TikTok LIVE Studio"]
    H --> I["Người xem"]
~~~

---

## 3. Gameplay cốt lõi

### 3.1. Vòng lặp trận đấu

**Auto-combat:** sau khi streamer bấm Bắt đầu trận, tất cả chiến binh đã JOIN tự đánh Boss và tự tung kỹ năng theo cooldown. Người xem không cần gửi ATTACK/SKILL liên tục; các lệnh thủ công chỉ là tùy chọn.

Một phiên LIVE có thể chạy liên tục theo chu kỳ:

1. **Lobby / Tập hợp:** hiển thị Boss sắp xuất hiện, hướng dẫn lệnh và danh sách chiến binh.
2. **Bắt đầu trận:** Boss xuất hiện, thanh HP và thời gian được hiển thị.
3. **Chiến đấu:** người xem gửi lệnh; backend tính sát thương, hồi máu, phòng thủ và hiệu ứng.
4. **Cao trào:** Boss dùng kỹ năng, gọi quái phụ hoặc chuyển trạng thái khi HP xuống thấp.
5. **Kết thúc:** Boss bị hạ hoặc hết thời gian.
6. **Tổng kết:** công bố người gây sát thương cao, người hỗ trợ, đóng góp tập thể và phần thưởng trong game.
7. **Vòng mới:** chuyển Boss tiếp theo hoặc quay lại Lobby.

Thời lượng ban đầu đề xuất:

| Giai đoạn | Thời lượng tham khảo |
|---|---:|
| Lobby | 30–60 giây |
| Một trận Boss | 2–4 phút |
| Tổng kết | 10–20 giây |
| Chuyển vòng | 5–10 giây |

Các mốc này cần được điều chỉnh bằng thử nghiệm thực tế, không phải giới hạn kỹ thuật.

### 3.2. Vai trò nhân vật

Prototype có thể bắt đầu với ba vai trò:

| Vai trò | Chức năng | Ví dụ hành động |
|---|---|---|
| Warrior | Gây sát thương chính | Attack |
| Healer | Hỗ trợ hồi máu | Heal |
| Guardian | Giảm sát thương, bảo vệ đội | Defend |

Mỗi người xem có một hồ sơ người chơi trong phiên LIVE. Một người chỉ nên được tạo một nhân vật cho mỗi phiên, tránh tạo nhân vật mới mỗi lần họ bình luận.

### 3.3. Boss

Boss có thể có:

- Tên, hình minh họa, cấp độ và độ hiếm.
- HP tối đa và HP hiện tại.
- Bộ kỹ năng theo giai đoạn.
- Đòn đánh diện rộng hoặc hiệu ứng cảnh báo.
- Trạng thái thay đổi khi HP xuống các mốc.
- Thời gian giới hạn.
- Phần tổng kết sau trận.

Ý tưởng Boss theo chủ đề:

- Rồng Hắc Ám.
- Ma Vương.
- Thần Thú.
- Cự Nhân Đá.
- Quái Vật Biển.
- Boss theo mùa hoặc sự kiện.

### 3.4. Số lượng người chơi hiển thị

Số người tham gia không nên bị giới hạn bởi số avatar được vẽ trên màn hình.

Đề xuất:

- Backend ghi nhận tất cả người tham gia hợp lệ.
- Chỉ render một nhóm avatar đại diện trong đấu trường để giữ hiệu suất và dễ quan sát.
- Người không nằm trong nhóm avatar hiển thị vẫn được tính hành động, sát thương và thành tích theo luật trận đấu.
- Avatar có thể luân phiên theo người mới tham gia, người đang hành động hoặc người có đóng góp nổi bật.
- Có tổng số chiến binh và bảng xếp hạng để thể hiện quy mô cộng đồng.

Mốc 12–16 avatar hiển thị đồng thời chỉ là giá trị khởi đầu để thử nghiệm, cần đo hiệu năng và khả năng đọc trước khi chốt.

---

## 4. Tích hợp tương tác TikTok LIVE (THIẾT KẾ TƯƠNG LAI — ĐANG TẠM HOÃN)

> Phần này chỉ lưu đặc tả nghiệp vụ và ý tưởng cho giai đoạn sau. **Runtime hiện tại không kết nối TikTok LIVE**; chỉ SimulationAdapter được bật. Không triển khai các luồng bên dưới cho đến khi chủ dự án yêu cầu rõ ràng.


### 4.1. Các nhóm sự kiện

| Sự kiện | Dữ liệu cần quan tâm | Hành động trong game |
|---|---|---|
| CHAT | Tên người dùng, nội dung bình luận | Tham gia hoặc gửi lệnh |
| LIKE | Người gửi và số lượt thích / giá trị cộng dồn | Tăng năng lượng chung |
| GIFT | Người gửi, quà, số lượng, trạng thái streak | Kích hoạt hiệu ứng hoặc kỹ năng |
| FOLLOW | Người theo dõi | Hiệu ứng chào mừng hoặc ghi nhận |
| MEMBER / JOIN | Người vừa vào phòng LIVE | Hiển thị thông báo chào mừng |
| ROOM_USER | Số người xem do connector cung cấp | Cập nhật thông tin phòng |

Không phải mọi connector đều trả về mọi trường dữ liệu giống nhau. Adapter phải kiểm tra dữ liệu thực tế và xử lý trường thiếu.

### 4.2. Bộ lệnh chat mặc định

Các lệnh dưới đây là đặc tả tham khảo cho giai đoạn tích hợp thật sau này; Dashboard hiện chỉ nhận comment giả lập và chưa có cấu hình lệnh TikTok:

| Bình luận | Hành động |
|---|---|
| JOIN | Tham gia đội chiến đấu |
| A hoặc ATTACK | Tấn công Boss |
| S hoặc SKILL | Dùng tuyệt kỹ theo vai trò để gây sát thương lớn |
| H hoặc HEAL | Hỗ trợ hồi máu |
| D hoặc DEF | Phòng thủ |
| INFO | Xem hướng dẫn lệnh |
| TOP | Xem thứ hạng hiện tại |

Nguyên tắc thiết kế lệnh:

- Lệnh ngắn, dễ nhớ và dễ nhập bằng điện thoại.
- Không yêu cầu người xem nhập chuỗi dài.
- Có phản hồi rõ khi lệnh được chấp nhận hoặc bị từ chối.
- Có cooldown cho từng người và từng loại hành động.
- Có thể tắt hoặc đổi lệnh trong Dashboard.
- Chat thông thường không được hiểu nhầm thành lệnh game.

### 4.3. Mapping quà tặng

Quà tặng được ánh xạ sang hành động bằng cấu hình, không hard-code trực tiếp vào gameplay.

Ví dụ cấu hình minh họa:

| Nhóm quà | Hiệu ứng đề xuất |
|---|---|
| Quà cơ bản | Đòn đánh hoặc hiệu ứng nhỏ |
| Quà hỗ trợ | Lá chắn hoặc hồi máu |
| Quà cấp cao | Kỹ năng đặc biệt |
| Chuỗi quà | Hiệu ứng liên tục theo số lượng hợp lệ |
| Mốc tổng quà | Sự kiện cộng đồng hoặc hiệu ứng toàn đội |

Các nguyên tắc:

- Tên quà, gift ID và giá trị phải được lấy từ sự kiện connector thực tế, không giả định ID cố định.
- Không cộng trùng sự kiện quà tặng theo chuỗi.
- Có giới hạn sát thương / hiệu ứng tối đa để trận đấu không mất cân bằng.
- Quà tặng nên tạo khoảnh khắc vui và hiệu ứng trực quan; người không tặng quà vẫn có thể tham gia và đóng góp.
- Streamer có thể bật/tắt từng mapping.
- Không xây cơ chế cá cược, đổi thưởng tiền mặt hoặc hứa hẹn lợi ích tài chính dựa trên quà tặng.

### 4.4. Like và viewer count

- Không xử lý mỗi lượt like như một hành động nặng riêng biệt.
- Gom lượt like theo cửa sổ thời gian hoặc theo mốc cấu hình.
- Khi đạt mốc, kích hoạt một sự kiện tập thể, ví dụ tăng năng lượng hoặc mở kỹ năng.
- Viewer count chỉ là số liệu phòng do connector cung cấp, không đồng nghĩa có thể xác định danh tính mọi người đang xem.
- Không tự tạo nhân vật cho toàn bộ viewer count; chỉ tạo nhân vật khi người xem gửi lệnh tham gia hợp lệ.

### 4.5. Chuẩn hóa sự kiện

Tất cả dữ liệu từ connector cần được chuyển thành định dạng nội bộ thống nhất trước khi đưa vào game engine.

Ví dụ cấu trúc sự kiện nội bộ:

~~~json
{
  "eventId": "unique-event-id",
  "source": "tiktok-live",
  "type": "chat",
  "roomId": "live-room",
  "user": {
    "id": "platform-user-id",
    "uniqueId": "viewer_name",
    "displayName": "Viewer Name"
  },
  "payload": {
    "comment": "JOIN"
  },
  "receivedAt": "2026-01-01T12:00:00.000Z"
}
~~~

Đây chỉ là schema nội bộ minh họa. Dữ liệu gốc từ connector có thể khác và cần được chuyển đổi bởi adapter.

---

## 5. Giao diện livestream

### 5.1. Khung hình

Game dùng bố cục ngang 16:9, độ phân giải thiết kế 1920 × 1080.

Lý do:

- Đấu trường có đủ chiều rộng để Boss và đội hình cùng xuất hiện.
- Dễ bố trí nhiều nhân vật, hiệu ứng và bảng hoạt động.
- Phù hợp với cách capture cửa sổ game trên máy tính.
- Có thể xem trên điện thoại; người xem có thể xoay ngang để xem rộng hơn. Khi xem dọc, video ngang sẽ được hiển thị nhỏ hơn và cần kiểm tra khả năng đọc thực tế.

### 5.2. Bố cục đề xuất

| Khu vực | Nội dung |
|---|---|
| Header | Tên Boss, cấp độ, trạng thái trận |
| Boss status | HP, thanh tiến trình, thời gian |
| Arena | Boss, avatar, animation, kỹ năng |
| Battle feed | Lệnh được chấp nhận, gift, sự kiện nổi bật |
| Leaderboard | Top sát thương và hỗ trợ |
| Footer | Hướng dẫn JOIN / ATTACK / HEAL / DEF |

Nguyên tắc UI:

- Boss và thanh HP phải là điểm nhìn chính.
- Số liệu quan trọng cần lớn, tương phản cao.
- Không đưa quá nhiều dòng chat lên màn hình game.
- Hiệu ứng quà tặng không được che toàn bộ Boss trong thời gian dài.
- Có vùng an toàn để tránh nội dung quan trọng nằm sát cạnh.
- Có thể bật/tắt từng lớp overlay trong Dashboard.
- Hỗ trợ thay đổi kích thước cửa sổ mà không vỡ layout.

### 5.3. Dashboard streamer

Dashboard là giao diện riêng, không xuất hiện trong nguồn capture game.

Chức năng dự kiến:

- Kết nối TikTok LIVE: tạm hoãn; hiện chỉ sử dụng Simulation Mode.
- Hiển thị trạng thái connector.
- Bắt đầu, tạm dừng, kết thúc trận.
- Chọn Boss, HP, thời gian và độ khó.
- Chỉnh mapping chat, like và gift.
- Điều chỉnh cooldown và giới hạn hàng đợi.
- Theo dõi số người tham gia và sự kiện mới.
- Reset trận và xử lý sự cố.
- Chuyển sang chế độ demo / giả lập khi chưa có LIVE.

---

## 6. Công nghệ và kiến trúc

### 6.1. Stack hiện tại và định hướng

| Thành phần | Công nghệ | Trạng thái / vai trò |
|---|---|---|
| Game renderer | Phaser 3 | Đã tích hợp; render đấu trường |
| UI | React + TypeScript | Đã triển khai Dashboard và Game Display |
| Build tool | Vite | Đã triển khai frontend dev/build |
| Backend | Node.js + TypeScript | Đã triển khai authoritative game server |
| Realtime | Socket.IO 4.8.4 | Đã triển khai giữa backend và hai browser clients |
| Simulation adapter | SimulationAdapter | Đã triển khai, dùng để test không cần TikTok |
| Game rules | GameEngine + EventQueue | Đã triển khai; queue, dedupe, cooldown và rate limit |
| TikTok adapter | TikTokAdapter source/tests retained | Paused; not wired into runtime until explicitly requested |
| Validation | Runtime validation trong GameEngine | Đã triển khai cho command contract |
| Persistence | Chưa có database | Match state đang lưu trong RAM |
| Livestream | TikTok LIVE Studio | Dùng Window Capture cửa sổ /game |

Runtime hiện tại chỉ sử dụng SimulationAdapter. Không có kết nối TikTok LIVE thật; adapter/connector source chỉ được giữ làm tài liệu và mã nguồn tham khảo cho phase sau.

### 6.2. Phân chia module

~~~mermaid
flowchart LR
    subgraph Inputs["Nguồn đầu vào"]
        D["Dashboard / Simulation Mode"]
        SA["SimulationAdapter — ACTIVE"]
        T["TikTok LIVE — DEFERRED"]
        TA["TikTokAdapter — DORMANT"]
        D --> SA
        T -.-> TA
    end

    subgraph Backend["Node.js Backend"]
        Q["Queue / Rate Limiter"]
        R["Game Rules Engine"]
        M["Authoritative Match State"]
        W["Socket.IO Server"]
    end

    subgraph Frontend["Web Application"]
        P["React UI"]
        G["Phaser Game"]
    end

    SA --> Q --> R --> M --> W
    TA -.->|future only| Q
    W <--> P
    P --> G
    G -.->|video capture only| S["TikTok LIVE Studio"]
~~~ 

### 6.3. Nguyên tắc kiến trúc

- **Server authoritative:** backend là nguồn sự thật cho HP Boss, sát thương, cooldown, thứ hạng và kết quả.
- **Frontend rendering:** trình duyệt nhận trạng thái và vẽ game; không tự quyết định kết quả trận.
- **Adapter isolation:** logic game không phụ thuộc trực tiếp vào cấu trúc sự kiện riêng của một thư viện TikTok.
- **Event queue:** sự kiện được đưa qua hàng đợi để tránh xử lý dồn dập.
- **Idempotency:** một sự kiện không được áp dụng nhiều lần nếu connector gửi trùng.
- **Rate limiting:** giới hạn lệnh theo người dùng, loại lệnh và toàn phòng.
- **Reconnect:** có khả năng kết nối lại connector và thông báo tình trạng mất kết nối.
- **Simulation mode:** có thể giả lập chat, like, gift và viewer để phát triển mà không cần mở LIVE.
- **Observability:** ghi log loại sự kiện, kết quả xử lý và lỗi, không log cookie hoặc thông tin xác thực.

---

## 7. Luồng xử lý một trận đánh

### Luồng hiện tại — Simulation Mode

1. Streamer nhập comment hoặc bật 3/6/9/12 người xem ảo trên Dashboard.
2. Dashboard gửi dữ liệu qua Socket.IO bằng các event thuộc namespace simulation.
3. SimulationAdapter chuẩn hóa comment, nhận diện lệnh và tạo GameCommandRequest.
4. GameEngine kiểm tra thành viên, phe đã chọn, trạng thái trận, event ID, cooldown, rate limit và queue.
5. GameEngine cập nhật HP, shield, Energy, combat event và kết quả theo luật PvP hai phe.
6. Backend phát authoritative snapshot tới Dashboard và Game Display.
7. Phaser chỉ render snapshot/effect; không tự quyết định sát thương hoặc kết quả trận.

### Ví dụ lệnh JOIN / PLAYER / BOSS

- PLAYER / P / JOIN tạo fighter phe Player; BOSS / B tạo fighter phe Boss.
- Người chơi bị khóa phe trong một vòng đấu; lệnh join trùng hoặc đổi phe bị từ chối.
- Hai phe dùng chung role và combat rules.

### Ví dụ lệnh A / ATTACK

1. SimulationAdapter phân tích comment và ánh xạ sang action ATTACK.
2. GameEngine kiểm tra người gửi đã tham gia, trận đang BATTLE và cooldown hợp lệ.
3. GameEngine xác định mục tiêu thuộc phe đối phương, tính sát thương và áp dụng shield.
4. Backend phát snapshot và combat event; Game Display render hiệu ứng.
5. Trận kết thúc khi một phe bị loại hoặc hết thời gian và phân định theo tổng HP phần trăm.

### Quà giả lập

GIFT trong Simulation Mode chỉ cộng Energy demo theo luật hiện tại. Không có dữ liệu quà thật, gift streak thật hoặc giao dịch TikTok nào được xử lý. Nếu tích hợp thật được yêu cầu sau này, phải duyệt mapping và cân bằng game trước khi đưa quà thật vào gameplay.

---

## 8. Cấu trúc repository dự kiến

Định hướng monorepo để game frontend, backend và connector dùng chung type/schema:

~~~text
boss-battle-live/
├── apps/
│   ├── web/                         # React + Vite
│   │   └── src/
│   │       ├── app/
│   │       ├── game/
│   │       │   ├── scenes/
│   │       │   ├── entities/
│   │       │   ├── systems/
│   │       │   └── effects/
│   │       ├── components/
│   │       ├── dashboard/
│   │       └── styles/
│   │
│   └── server/                      # Node.js backend
│       └── src/
│           ├── connector/
│           ├── events/
│           ├── game/
│           ├── matches/
│           ├── realtime/
│           ├── config/
│           └── storage/
│
├── packages/
│   ├── shared/                      # Types, schemas, constants
│   └── game-config/                 # Boss, skills, gift mappings
│
├── docs/
│   ├── GAME_DESIGN.md
│   ├── ARCHITECTURE.md
│   ├── TIKTOK_INTEGRATION.md
│   └── UI_LAYOUT.md
│
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── LICENSE
~~~

Cấu trúc này là mục tiêu kiến trúc, không phải danh sách file đã tồn tại trong repository.

---

## 9. Phạm vi MVP

### MVP 1 — Game chạy độc lập

- [x] Khởi tạo frontend React + Vite + TypeScript.
- [x] Tích hợp Phaser 3 vào React.
- [x] Tạo màn hình game ngang 16:9.
- [x] Tạo một đấu trường và một Boss demo.
- [x] Hiển thị tên Boss, HP và timer.
- [x] Tạo avatar chiến binh đại diện.
- [x] Có nút demo để giả lập JOIN / ATTACK / HEAL / DEFEND / GIFT.
- [x] Boss có thể bị đánh bại và hiển thị kết quả.

**Tiêu chí hoàn thành:** có thể mở trình duyệt và chơi thử một trận bằng dữ liệu giả lập, chưa cần TikTok.

### MVP 2 — Realtime và luật trận đấu

- [x] Node.js + TypeScript backend.
- [x] Socket.IO server và typed event contracts.
- [x] Dashboard và Game Display đồng bộ snapshot từ server.
- [x] Backend quản lý HP Boss, HP từng chiến binh và sát thương.
- [x] Warrior / Healer / Guardian, kỹ năng và cooldown.
- [x] Boss tự đánh và Hắc Ám Nova.
- [x] Event queue, dedupe, global rate limit và structured logs.
- [x] Unit tests và Socket.IO integration test.

**CI:** [13 tests, typecheck và build Passed](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41766084807). Kiểm thử thủ công trên Windows/LIVE Studio vẫn chờ xác nhận.

### MVP 3 — TikTok LIVE Connector (DEFERRED; NOT ACTIVE)

> Chưa triển khai trong giai đoạn hiện tại. Chỉ tiếp tục khi chủ dự án yêu cầu rõ ràng.

- [x] Xây dựng TikTokAdapter source tách biệt khỏi GameEngine.
- [x] Chuẩn hóa CHAT thành command contract và viết unit tests bằng fake connector.
- [x] Thiết kế telemetry cho LIKE và GIFT streak; chưa quy đổi quà thật thành Energy.
- [ ] Chỉ xem xét runtime wiring sau khi có yêu cầu mới và duyệt provider/license.
- [ ] Chỉ kiểm thử phiên LIVE thật sau khi có phê duyệt riêng.

**Tiêu chí mở lại:** có quyết định rõ ràng của chủ dự án, đánh giá provider/license, kế hoạch bảo mật và regression test bảo đảm Simulation Mode vẫn hoạt động độc lập.

### MVP 4 — Hiệu ứng và vận hành livestream

- [ ] Thêm hiệu ứng kỹ năng.
- [ ] Thêm gift mapping có thể cấu hình.
- [ ] Thêm hiệu ứng cộng đồng theo mốc like.
- [ ] Thêm lobby, kết quả và vòng Boss tiếp theo.
- [ ] Tạo Dashboard điều khiển.
- [ ] Tối ưu bố cục 16:9.
- [ ] Capture bằng TikTok LIVE Studio.
- [ ] Kiểm tra khả năng đọc trên điện thoại.
- [ ] Kiểm tra tải sự kiện cao và mất kết nối.

**Tiêu chí hoàn thành:** streamer có thể chạy một phiên LIVE thử nghiệm từ kết nối đến kết thúc và bắt đầu trận mới.

---

## 10. Chạy dự án

MVP 2.6 hiện có frontend, backend Node.js, Socket.IO và SimulationAdapter. TikTok LIVE Connector thuộc MVP 3 nhưng đang tạm hoãn; runtime chỉ sử dụng Simulation Mode.

### Yêu cầu môi trường
- Node.js 20.19+ hoặc 22.12+.
- npm.
- Google Chrome hoặc Microsoft Edge.
- TikTok LIVE Studio (chỉ cần khi capture livestream).
- Git.

### Khởi chạy

~~~bash
git clone https://github.com/thanhtran2005isme-art/GameLiveTikTok.git
cd GameLiveTikTok
npm install
npm run dev
~~~

Lệnh dev khởi động đồng thời Vite frontend và Node backend.

**Windows:** có thể nhấp đúp `run.bat` ở thư mục gốc để chạy cả hai service. Launcher kiểm tra Node.js, tự chạy `npm install` nếu dependencies còn thiếu, sau đó gọi `npm run dev`. Nhấn `Ctrl+C` trong cửa sổ đang chạy để dừng cả frontend và backend.

- Dashboard: http://127.0.0.1:5173/
- Game Display: http://127.0.0.1:5173/game
- Health qua Vite proxy: http://127.0.0.1:5173/api/health
- Backend health trực tiếp: http://127.0.0.1:3001/api/health
- Snapshot backend: http://127.0.0.1:3001/api/snapshot

### Kiểm tra

~~~bash
npm test
npm run typecheck
npm run build
~~~

### Lưu ý bảo mật và dữ liệu

- Backend mặc định chỉ bind 127.0.0.1.
- Dashboard chưa có đăng nhập/admin authentication. Không expose backend ra LAN hoặc Internet.
- Match state lưu trong RAM; restart backend sẽ reset trận.
- GIFT trong Simulation Mode chỉ cộng năng lượng demo, không phải quà TikTok thật.
- Không đưa cookie, session hoặc token vào frontend hay Git.
- TikTok Connector thật chưa được kết nối.

---

## 11. Giới hạn, chính sách và bảo mật

### 11.1. TikTok API và connector

Các thư viện cộng đồng như [TikTok-Live-Connector](https://github.com/zerodytrash/TikTok-Live-Connector) sử dụng giao thức LIVE/Webcast không phải API LIVE công khai được TikTok bảo đảm cho mọi nhà phát triển.

Điều đó có nghĩa:

- Giao thức có thể thay đổi mà không báo trước.
- Một số sự kiện hoặc trường dữ liệu có thể không khả dụng.
- Kết nối có thể bị gián đoạn hoặc yêu cầu cập nhật thư viện.
- Không được xem connector cộng đồng là một tích hợp chính thức hay SLA của TikTok.
- Trước khi phát hành thương mại, cần rà soát điều khoản nền tảng, giấy phép thư viện và phương thức truy cập dữ liệu.

Cần giữ connector sau một interface độc lập để có thể thay thế bằng nguồn dữ liệu khác nếu cần.

### 11.2. Bảo mật

- Không lưu cookie hoặc session TikTok vào repository.
- Không gửi thông tin xác thực tới frontend.
- Kiểm tra và giới hạn tất cả dữ liệu đầu vào từ chat.
- Escape nội dung bình luận trước khi hiển thị.
- Không cho phép chat truyền lệnh tùy ý tới hệ điều hành hoặc trình duyệt.
- Có xác thực cho Dashboard và endpoint quản trị.
- Không công khai port backend ra Internet nếu không có nhu cầu và biện pháp bảo vệ.
- Không lưu dữ liệu cá nhân không cần thiết.

### 11.3. Cân bằng và tính minh bạch

- Người xem vẫn có thể tham gia miễn phí bằng bình luận.
- Quà tặng chỉ kích hoạt hiệu ứng / kỹ năng theo luật hiển thị rõ.
- Không cam kết quà tặng giúp thắng chắc.
- Không tổ chức cược, đổi thưởng tiền mặt hoặc cơ chế may rủi đổi thành giá trị tiền.
- Công bố rõ luật trận, cooldown và cách tính điểm.

---

## 12. Hướng mở rộng sau MVP

### Nội dung gameplay

- Nhiều loại Boss với kỹ năng riêng.
- Boss theo mùa và sự kiện.
- Nhiều bản đồ / đấu trường.
- Lớp nhân vật và bộ kỹ năng.
- Pet hoặc companion.
- Nhiệm vụ cộng đồng.
- Thành tích và bộ sưu tập.
- Nhiều chế độ: Raid, Survival, Defense, Guild War.

### Hệ thống LIVE

- Cấu hình mapping cho từng streamer.
- Nhiều preset giao diện.
- Bộ lọc lệnh chat tùy chỉnh.
- Hệ thống hàng đợi thông minh.
- Lịch sử trận đấu.
- Thống kê sự kiện theo phiên.
- Chế độ demo cho streamer.
- Tách nhiều phiên game khi mở rộng nhiều kênh.

### Vận hành và phân tích

Các chỉ số có thể theo dõi:

- Số người tham gia bằng lệnh JOIN.
- Số người quay lại ở nhiều trận.
- Số lệnh hợp lệ / không hợp lệ.
- Thời gian xử lý sự kiện.
- Số lần connector mất kết nối.
- Thời lượng một trận.
- Tỷ lệ Boss bị hạ.
- Số người tham gia đóng góp sát thương / hỗ trợ.

Không nên đồng nhất viewer count với số người chơi thực tế.

---

## 13. Nguyên tắc phát triển

1. Làm game demo chạy độc lập trước khi phụ thuộc TikTok.
2. Backend quyết định kết quả trận; frontend chỉ render.
3. Connector là module độc lập, có thể thay thế.
4. Mọi luật chat, gift và like phải cấu hình được.
5. Ưu tiên UX dễ hiểu với người xem điện thoại.
6. Game phát lên LIVE dùng khung ngang 16:9.
7. Không để hiệu ứng làm che mất Boss hoặc thông tin chính.
8. Mỗi tính năng cần có chế độ giả lập để kiểm thử.
9. Không commit bí mật, cookie, token hoặc dữ liệu LIVE nhạy cảm.
10. Không đánh dấu tính năng là hoàn thành khi chưa có kiểm thử thực tế.

---

## 14. Tài liệu và tham khảo

- [TikTok-Live-Connector](https://github.com/zerodytrash/TikTok-Live-Connector) — thư viện cộng đồng nhận sự kiện TikTok LIVE.
- [Phaser](https://phaser.io/) — HTML5 game framework.
- [React](https://react.dev/) — UI library.
- [Vite](https://vite.dev/) — frontend tooling.
- [Socket.IO](https://socket.io/) — realtime communication.
- [TikTok for Developers](https://developers.tiktok.com/) — tài liệu API chính thức.
- [TikTok LIVE Studio](https://www.tiktok.com/studio/download) — phần mềm phát livestream trên máy tính.

---

## 15. Trạng thái dự án

**Trạng thái hiện tại: MVP 2 — Backend + Socket.IO đã triển khai và CI Passed.**

Đã có:
- Node.js authoritative backend và Socket.IO.
- Dashboard và Game Display là hai client độc lập nhận chung snapshot.
- SimulationAdapter, event queue, event dedupe, rate limit và JSON logs.
- Individual HP/shield, 3 role, cooldown, Boss auto attack và Hắc Ám Nova.
- 13 unit/integration tests.

**Bằng chứng:** [GitHub Actions run 41766084807](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41766084807) trên commit [18c4bda](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/18c4bda101e2c9c0ae0bd8f99f4757cfb64ebfca): install, 13 tests, typecheck và production build đều Passed.

### Chưa triển khai
- TikTok LIVE connector thật và nhận comment/like/gift/viewer.
- Persistent database và lịch sử trận.
- Admin authentication; hiện backend chỉ dùng local loopback.
- Production sprites/animations, nhiều Boss và kết quả trận chi tiết.
- Kiểm thử thủ công trên Windows và capture TikTok LIVE Studio.

Bắt đầu tại [docs/README.md](docs/README.md), sau đó đọc [AGENTS.md](AGENTS.md), [docs/NEXT_STEPS.md](docs/NEXT_STEPS.md), [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) và [prompt tiếp tục dự án](docs/AI_HANDOFF_PROMPT.md). Chi tiết MVP 2.6 xem [docs/MVP-2.6.md](docs/MVP-2.6.md).


## Zoro Hero 69 model

The repository contains an existing Spine 3.8.75 2D character export in folder `69/`. The game loads its original skeleton JSON, atlas and four texture pages without converting the model into a sprite sheet.

Initial mapping: JOIN → rise, ATTACK → swipe, HEAL → skill3, DEFEND → skill2, GIFT → skill1, team damage → damage, VICTORY → win and DEFEAT → dead. Other viewer avatars and the Boss remain placeholders.

The official Spine 3.8 WebGL Player is rendered on a transparent layer over Phaser 3. See `docs/ARCHITECTURE.md` and `docs/THIRD_PARTY_NOTICES.md`. Open `/zoro-test` (also linked from the Dashboard) to inspect all 14 animations in isolation, switch loop / play-once mode and replay the selected clip. Open `/game` to verify the gameplay mapping. Browser and LIVE Studio visual validation is still pending.


**Legacy Zoro export note:** Hero_69.json declares Spine 3.8.75, which the official 3.8 runtime refuses because that editor patch had export defects. The app currently attempts to parse this specific JSON with a narrow compatibility exception because the model declares no IK/transform/path constraints. This is a workaround only; re-exporting the original `.spine` project with Spine 3.8.76+ is the preferred long-term fix.


## Simulation Mode (không cần TikTok API)

Dự án hiện chạy được độc lập bằng **Simulation Mode**. Mở Dashboard, chọn 3/6/9/12 người xem ảo rồi bật giả lập. Adapter sẽ tự tạo các viewer có danh tính ổn định, gửi JOIN vào đội và phát các tương tác chat demo (ATTACK, SKILL, HEAL, DEFEND, GIFT) theo nhịp 2,5 giây khi trận ở trạng thái BATTLE. Nhấn **Bắt đầu trận** để các tướng auto-combat và viewer ảo cùng tương tác với Boss.

Dashboard cũng có khung **Khung bình luận LIVE**: nhập nickname và gõ comment như người xem TikTok (JOIN, A, S, H, D, GIFT hoặc câu như đánh boss). Comment thường vẫn hiển thị trong lịch sử nhưng không tác động gameplay; lệnh hợp lệ đi qua GameEngine. Các nút gửi lệnh nhanh được giữ trong phần mở rộng riêng.

TikTok LIVE integration đang tạm hoãn theo quyết định chủ dự án. Runtime hiện chỉ có Simulation Mode; không khởi tạo TikTokAdapter, không có connect/disconnect UI hoặc Socket.IO events. Source TikTokAdapter và unit tests được giữ lại, không được bật lại cho đến khi chủ dự án yêu cầu rõ ràng.


## Hai phe tương tác: Player vs Boss

Simulation Mode hiện hỗ trợ hai phe PvP đối xứng. Người xem bình luận `PLAYER` / `P` / `JOIN` để trở thành fighter phe Player; bình luận `BOSS` / `B` để trở thành fighter phe Boss. Cả hai phe đều có Zoro fighter, HP, role, cooldown, auto-combat và Ultimate theo cùng luật. Người xem bị khóa phe trong một vòng đấu. Lệnh `GIFT` demo cộng 20 Energy cho phe đã chọn; đây là quà giả lập, không phải quà TikTok LIVE thật.

## Character model strategy

Tất cả Player fighters hiện dùng chung model Spine Zoro/Hero 69 qua `characterId: 'zoro'` và registry `src/game/characterModels.ts`. Game Display render tối đa sáu nhân vật Zoro có animation riêng; toàn bộ người chơi vẫn được lưu và tính combat ở backend. Khi có model mới, đăng ký ID, asset và animation mapping trong registry mà không thay đổi luật chiến đấu. Mở `/zoro-test` để kiểm tra 14 animation gốc.

## MVP 3 — TikTok LIVE adapter (DEFERRED; NOT ACTIVE)

The repository retains TikTokAdapter source and isolated unit tests for future evaluation. It is not wired into the running server: no runtime connection, UI controls, Socket.IO connect events, environment credentials or auto-connect are available. Do not implement or activate this integration until the owner explicitly asks to resume TikTok work.

The candidate tiktok-live-connector@2.5.0 package is not installed. Its license review and any installation are deferred. Do not install it in the current Simulation-only phase.

No TikTok environment variables or credentials are needed. Use `.env.example` only for local server HOST/PORT configuration.

**Deferred:** no real TikTok LIVE session, connector install or reconnect test is planned in this phase. Continue validating gameplay and presentation using Simulation Mode.
