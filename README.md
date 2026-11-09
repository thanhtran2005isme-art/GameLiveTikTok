# BOSS BATTLE LIVE

> **Current status (2026-11-09):** [MVP 2.6 symmetric PvP](docs/MVP-2.6.md) and the [MVP 3 TikTok LIVE adapter foundation](docs/TIKTOK_INTEGRATION.md) are merged into `main` via [PR #1](https://github.com/thanhtran2005isme-art/GameLiveTikTok/pull/1) and [PR #2](https://github.com/thanhtran2005isme-art/GameLiveTikTok/pull/2). Main CI passed 39/39 tests, TypeScript and production build. Manual browser/Spine/LIVE Studio acceptance and a controlled TikTok LIVE session remain pending.

> Web game nhiều người cùng đánh Boss, nhận tương tác từ TikTok LIVE và phát hình ảnh qua TikTok LIVE Studio.

<p align="center">
  <strong>One Boss. One Community. One Live Battle.</strong>
</p>

---

## 1. Giới thiệu dự án

**Boss Battle LIVE** là web game tương tác dành cho streamer TikTok. MVP 2.6 hiện là trận PvP đối xứng giữa hai phe Player và Boss; cả hai phe đều có fighter Zoro thật và cùng luật chiến đấu. Backend Node.js authoritative và Simulation Mode cho phép kiểm thử độc lập. MVP 3 đã có TikTokAdapter foundation để chuẩn hóa CHAT/LIKE/GIFT, nhưng connector runtime vẫn chờ duyệt giấy phép AGPL-3.0-only và chưa được nghiệm thu bằng một phiên LIVE thật.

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
| TikTok adapter | Foundation đã merge; connector runtime và LIVE acceptance còn chờ duyệt license / kiểm thử |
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
2. Ở MVP 3, kết nối TikTok LIVE bằng adapter riêng.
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
    T["TikTok LIVE Connector — MVP 3"] -.-> C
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

## 4. Tích hợp tương tác TikTok LIVE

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

Các lệnh dưới đây là cấu hình gợi ý, có thể sửa trong Dashboard:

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

- Kết nối / ngắt kết nối TikTok LIVE.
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
| TikTok adapter | TikTokAdapter + optional connector bridge | Adapter foundation implemented; license + LIVE validation pending |
| Validation | Runtime validation trong GameEngine | Đã triển khai cho command contract |
| Persistence | Chưa có database | Match state đang lưu trong RAM |
| Livestream | TikTok LIVE Studio | Dùng Window Capture cửa sổ /game |

MVP 2 hoàn tất phần backend và simulation. Không được nhầm SimulationAdapter với kết nối TikTok LIVE thật. Database, admin authentication và TikTok connector vẫn là các phần mở rộng.

### 6.2. Phân chia module

~~~mermaid
flowchart LR
    subgraph External["Nguồn bên ngoài"]
        T["TikTok LIVE"]
        S["TikTok LIVE Studio"]
    end

    subgraph Backend["Node.js Backend"]
        C["TikTok Connector Adapter"]
        N["Event Normalizer"]
        Q["Queue / Rate Limiter"]
        R["Game Rules Engine"]
        M["Match State"]
        W["Socket.IO Server"]
    end

    subgraph Frontend["Web Application"]
        P["React UI"]
        G["Phaser Game"]
        D["Streamer Dashboard"]
    end

    T --> C --> N --> Q --> R --> M --> W
    W <--> P
    P --> G
    D <--> W
    G --> S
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

Ví dụ người xem bình luận JOIN:

1. TikTok Connector nhận sự kiện chat.
2. Adapter chuẩn hóa username, nội dung và event ID.
3. Bộ lọc kiểm tra sự kiện trùng, lệnh hợp lệ và giới hạn tần suất.
4. Game Engine tìm người chơi trong phiên.
5. Nếu chưa có, tạo hồ sơ phiên và chọn vai trò mặc định.
6. Cập nhật số chiến binh.
7. Backend phát sự kiện PLAYER_JOINED qua Socket.IO.
8. Phaser hiển thị avatar hoặc cập nhật nhóm avatar đại diện.

Ví dụ người xem bình luận A:

1. Xác định người chơi đã tham gia.
2. Kiểm tra trận đang ở trạng thái BATTLE.
3. Kiểm tra cooldown.
4. Tính sát thương theo vai trò và trạng thái hiện tại.
5. Cập nhật HP Boss và bảng xếp hạng.
6. Phát kết quả tới frontend.
7. Nếu HP Boss về 0, khóa hành động trận hiện tại và chuyển sang trạng thái VICTORY.

Luồng gift phải có thêm xử lý gift streak, số lượng, event ID và kiểm tra mapping trước khi tác động vào trận.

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

### MVP 3 — TikTok LIVE Connector

- [ ] Tạo adapter riêng cho connector.
- [ ] Kết nối phòng LIVE bằng username hoặc cơ chế được thư viện hỗ trợ.
- [ ] Nhận và chuẩn hóa chat.
- [ ] Nhận và chuẩn hóa like.
- [ ] Nhận gift và xử lý streak.
- [ ] Nhận follow / member / viewer khi thư viện cung cấp.
- [ ] Chống trùng sự kiện.
- [ ] Tự kết nối lại khi mất kết nối.
- [ ] Hiển thị trạng thái connector trên Dashboard.

**Tiêu chí hoàn thành:** sự kiện LIVE thực tế được chuyển thành hành động trong game và có log kiểm tra được.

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

MVP 2 đã có frontend, backend Node.js, Socket.IO và SimulationAdapter. TikTok LIVE Connector thật thuộc MVP 3, chưa được tích hợp.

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

TikTok LIVE chưa được kết nối với một phiên thật. TikTokAdapter foundation đã được triển khai riêng: CHAT được chuẩn hóa thành GameCommandRequest và đi qua GameEngine; LIKE/GIFT được thống kê telemetry. Connector runtime vẫn chưa cài do license AGPL-3.0-only cần chủ dự án duyệt. Không dùng cookie/session TikTok. SimulationAdapter vẫn chạy độc lập và dùng chung GameEngine.


## Hai phe tương tác: Player vs Boss

Simulation Mode hiện hỗ trợ hai phe PvP đối xứng. Người xem bình luận `PLAYER` / `P` / `JOIN` để trở thành fighter phe Player; bình luận `BOSS` / `B` để trở thành fighter phe Boss. Cả hai phe đều có Zoro fighter, HP, role, cooldown, auto-combat và Ultimate theo cùng luật. Người xem bị khóa phe trong một vòng đấu. Lệnh `GIFT` demo cộng 20 Energy cho phe đã chọn; đây là quà giả lập, không phải quà TikTok LIVE thật.

## Character model strategy

Tất cả Player fighters hiện dùng chung model Spine Zoro/Hero 69 qua `characterId: 'zoro'` và registry `src/game/characterModels.ts`. Game Display render tối đa sáu nhân vật Zoro có animation riêng; toàn bộ người chơi vẫn được lưu và tính combat ở backend. Khi có model mới, đăng ký ID, asset và animation mapping trong registry mà không thay đổi luật chiến đấu. Mở `/zoro-test` để kiểm tra 14 animation gốc.

## MVP 3 — TikTok LIVE adapter (P2)

The server now contains a separate TikTok adapter foundation. It normalizes real CHAT commands into the same GameCommandRequest used by Simulation Mode and sends them through the authoritative GameEngine. LIKE counts are aggregated into configurable telemetry milestones. GIFT streaks are counted only after completion and are not converted into Energy until a per-gift mapping is approved.

The candidate tiktok-live-connector@2.5.0 package is **optional and not installed by default** because its license is AGPL-3.0-only. Review docs/TIKTOK_INTEGRATION.md before installing. If approved:

~~~bash
npm install
npm install --no-save --package-lock=false tiktok-live-connector@2.5.0
~~~

Copy .env.example to .env, set TIKTOK_LIVE_USERNAME, then connect from the Dashboard. The optional SIGN_API_KEY belongs only in the server environment. Public-room read access normally does not require TikTok session cookies.

**Current limitation:** automated tests use a fake connector. A real controlled LIVE session, reconnect and TikTok LIVE Studio acceptance are still required. Simulation Mode remains independent and must keep working when TikTok disconnects.
