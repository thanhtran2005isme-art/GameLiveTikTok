# MVP 1 — Boss Battle Demo

## Mục tiêu
Dựng một trận Boss Battle độc lập với TikTok để kiểm tra bố cục 16:9, gameplay và luồng điều khiển trước khi triển khai connector.

## Đã scaffold
- React + Vite + TypeScript.
- Phaser 3 render đấu trường demo.
- Dashboard streamer và màn hình game riêng tại /game.
- Đồng bộ Dashboard → màn hình game bằng BroadcastChannel.
- Simulation: JOIN, ATTACK, HEAL, DEFEND, GIFT.
- HP Boss, HP đội, khiên, năng lượng, timer và leaderboard.
- Trạng thái Lobby, Battle, Victory, Defeat.

## Chưa có
- Kết nối TikTok LIVE thật.
- Backend Node.js / Socket.IO.
- Lưu dữ liệu bền vững.
- Sprite/animation chuyên nghiệp.

## Chạy thử
1. Chạy npm install rồi npm run dev.
2. Mở http://127.0.0.1:5173/.
3. Nhấn Mở màn hình game.
4. Ở Dashboard, nhập tên người xem và nhấn JOIN.
5. Nhấn Bắt đầu trận, sau đó ATTACK / HEAL / DEFEND / GIFT.
6. Quan sát màn hình /game cập nhật.
7. Thêm cửa sổ /game vào TikTok LIVE Studio bằng Window Capture.

## Tiêu chí kiểm thử
- Frontend build thành công.
- /game giữ tỷ lệ 16:9.
- Dashboard và màn hình game đồng bộ không cần reload.
- JOIN tạo chiến binh; ATTACK làm giảm HP Boss.
- HEAL và DEFEND cập nhật chỉ số đội.
- Boss HP về 0 chuyển sang Victory.
- Hết timer chuyển sang Defeat.
- Reset mở vòng mới và đưa Boss về đầy HP.
