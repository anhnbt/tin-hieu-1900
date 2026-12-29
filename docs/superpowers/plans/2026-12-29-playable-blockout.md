# Bản chơi được bằng hình khối: kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chơi trọn một lượt Tín Hiệu 1900 trên trình duyệt, từ gọi tổng đài tới kết quả, bằng hình khối thay thế.

**Architecture:** Luật chơi là TypeScript thuần trong `src/sim/`, chạy nhịp cố định 10 ms, nhận lệnh và mã số, trả trạng thái và sự kiện. `src/flow.ts` điều khiển các cảnh. Phần vẽ, âm thanh và bàn phím chỉ đọc trạng thái và sự kiện, không tự quyết luật.

**Tech Stack:** TypeScript 5.9.3, Vite 8.4.5, Vitest 5.1.2, Playwright 1.66.1, Canvas 2D, Web Audio. Không có thư viện lúc chạy.

**Spec:** `docs/superpowers/specs/2026-12-29-mine-cart-design.md` (gọi tắt "TK")

**Phạm vi:** bước 1 ở TK mục 10, kèm lời thoại vì cảnh gõ màn hình cần nó. Ghép hình Codex, hiệu ứng tivi hoàn chỉnh và PWA có kế hoạch riêng sau khi chơi thử bản này.

## Global Constraints

- Không tên, hình, tiếng, lời thoại hay cốt truyện của Hugo.
- Mọi chữ hiển thị là tiếng Việt đủ dấu, nằm trong `src/text.ts`.
- Khung dọc 9:16, `100dvh`, không cuộn. Hình trong tivi 320×240, phóng to không làm mờ.
- Độ trễ 0 / 400 / 750 ms, mặc định 400. 3 mạng.
- Âm thanh tạo bằng code, chỉ mở sau lần bấm đầu tiên.
- Máy bật giảm chuyển động: không rung hình, không nhấp nháy, sọc đứng yên.
- Đỏ cam chỉ cho mép vật cản; vàng tươi chỉ cho vàng và viên ngọc.
- Cổng: chơi 5280, kiểm thử 5281, điện thoại 5290 (game Mầm đang dùng 5180, 5181, 5190).
- Commit chỉ thêm đúng file của task; không đụng `assets/tulo_ref/` và `docs/art-log.md`, Codex đang làm ở đó. Cuối commit có dòng `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. Giữ phím rồi chuyển tab: quay lại nhân vật không được kẹt tư thế nghiêng (Task 4).
2. Bàn phím máy tính tự lặp khi giữ phím: chỉ tính một lần bấm (Task 5).
3. Hai ngón bấm 4 và 6 cùng lúc, thả phím cũ trước: tư thế theo phím mới vẫn giữ (Task 2).
4. Trình duyệt chặn `localStorage` hoặc dữ liệu hỏng: vẫn chơi được, kỷ lục coi như 0 (Task 4).
5. Trình duyệt không cho mở âm thanh: game vẫn chạy, chỉ im tiếng (Task 6).

## Cấu trúc file

| File | Việc |
|---|---|
| `src/sim/config.ts` | Mọi con số của TK mục 6 |
| `src/sim/rng.ts` | Số ngẫu nhiên theo mã |
| `src/sim/track.ts` | Sinh vật cản, vàng, ngã rẽ |
| `src/sim/ride.ts` | Hàng đợi trễ, tư thế, va chạm, mạng, điểm |
| `src/flow.ts` | Cảnh, bỏ qua, tạm dừng, gọi lại |
| `src/storage.ts` | Kỷ lục, loại vật đã học, cài đặt |
| `src/text.ts` | Toàn bộ chữ và chọn câu thoại |
| `src/input.ts` | Phím bấm, vuốt, bàn phím máy tính |
| `src/audio.ts` | Tiếng DTMF và hiệu ứng |
| `src/render/project.ts` | Tính chiều sâu |
| `src/render/sprites.ts` | Kích thước từng ID và hình khối thay thế |
| `src/render/scenes.ts` | Vẽ từng cảnh |
| `src/main.ts`, `src/style.css`, `index.html` | Ghép lại, khung tivi, bàn phím |

---

### Task 1: Dựng dự án và sinh đường hầm

**Files:**
- Create: `package.json`, `tsconfig.json` (strict), `vite.config.ts`, `.gitattributes` (`* text=auto eol=lf`, ảnh là binary), `index.html`, `src/sim/config.ts`, `src/sim/rng.ts`, `src/sim/track.ts`
- Test: `tests/track.test.ts`

**Interfaces — Produces:**
```ts
// config.ts
export const STEP_MS = 10
export const SEGMENT_MS = 11000, FORK_WINDOW_MS = 3000, SEGMENTS = 5
export const LEAD_MS = [2600, 2425, 2250, 2075, 1900]   // theo đoạn
export const GAP_MS  = [1800, 1675, 1550, 1425, 1300]
export const GOLD_RATE = 0.3
export const DELAYS = { cable: 0, phone: 400, busy: 750 } as const
export type DelayId = keyof typeof DELAYS
export const MIN_HOLD_MS = 600, PRESS_ONCE_MS = 900, STALL_MS = 600, INVULN_MS = 1500, FALL_MS = 2500, LIVES = 3
export const POINTS = { dodge: 20, gold: 50, fork: 200, finish: 500, perLife: 300 }
// rng.ts
export function makeRng(seed: number): () => number          // mulberry32, [0,1)
// track.ts
export type Side = 'left' | 'right'
export type ItemKind = 'left' | 'right' | 'top' | 'goldLeft' | 'goldRight'
export interface Item { at: number; lead: number; kind: ItemKind; practice: boolean; segment: number }
export interface Fork { windowAt: number; at: number; correct: Side; initial: Side }
export interface Track { items: Item[]; forks: Fork[]; endAt: number }
export function makeTrack(seed: number): Track
```
Quy ước thời gian đường ray: đoạn `i` bắt đầu ở `i * 14000`, dài 11000, rồi tới cửa sổ ngã rẽ 3000 (đoạn cuối không có). `endAt = 67000`. Vật đầu của đoạn ở `đầu đoạn + LEAD_MS[i]`, các vật sau cách nhau `GAP_MS[i]`, không vật nào sau khi đoạn kết thúc.

- [ ] **Step 1:** Tạo cấu hình dự án. Scripts: `dev` (cổng 5280, strictPort), `build` (`tsc --noEmit && vite build`), `test` (`vitest run`), `e2e` (`playwright test`), `phone` (`npm run build && vite preview --host --port 5290`). Ghim đúng phiên bản ở Tech Stack. Chạy `npm install`.
- [ ] **Step 2:** Viết test, lặp trên mã 1 đến 300:
```ts
expect(makeTrack(7)).toEqual(makeTrack(7))
expect(t.endAt).toBe(67000); expect(t.forks).toHaveLength(4)
expect(new Set(t.forks.map(f => f.correct)).size).toBe(2)            // không cả 4 giống nhau
expect(t.items.slice(0, 3).map(i => i.kind)).toEqual(['left', 'right', 'top'])
expect(t.items.map(i => i.practice).filter(Boolean)).toHaveLength(3)
for (const f of t.forks) expect(t.items.some(i => i.at > f.windowAt && i.at <= f.at)).toBe(false)
// không có 3 vật cản cùng loại liền nhau (bỏ qua vàng khi xét); mỗi item.lead === LEAD_MS[item.segment]
// khoảng cách hai vật liền nhau trong cùng đoạn === GAP_MS[segment]
// tổng tỉ lệ vàng ngoài chỗ tập trên 300 mã nằm trong 0.25..0.35
```
- [ ] **Step 3:** `npm test`, phải lỗi vì chưa có `makeTrack`.
- [ ] **Step 4:** Viết ba file trong `src/sim/`.
- [ ] **Step 5:** `npm test` đạt, `npx tsc --noEmit` sạch.
- [ ] **Step 6:** Commit `feat: project setup and seeded mine track`.

### Task 2: Luật chơi trong hầm

**Files:** Create `src/sim/ride.ts`; Test `tests/ride.test.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces:
```ts
export type Action = 'left' | 'right' | 'duck'
export type Pose = 'sit' | Action
export interface RawInput { type: 'down' | 'up'; action: Action }
export type RideStatus = 'riding' | 'stalled' | 'falling' | 'dead' | 'finished'
export type RideEvent =
  | { type: 'dodge'; kind: ItemKind } | { type: 'gold' }
  | { type: 'hit'; kind: ItemKind; practice: boolean; lives: number }
  | { type: 'forkSeen'; index: number } | { type: 'forkRight'; index: number }
  | { type: 'fall'; index: number; lives: number }
  | { type: 'segment'; index: number } | { type: 'dead' } | { type: 'finished' }
export interface RideOptions { seed: number; delayMs: number; pressOnce: boolean }
export interface Ride {
  readonly opts: RideOptions; readonly track: Track
  timeMs: number; trackMs: number; status: RideStatus; pose: Pose
  lives: number; score: number; switchDir: Side | null   // hướng ghi hiện tại trong cửa sổ ngã rẽ
}                                                         // được thêm trường nội bộ
export function createRide(opts: RideOptions): Ride
export function stepRide(r: Ride, inputs: RawInput[]): RideEvent[]   // đúng một STEP_MS
export function clearInputs(r: Ride): void                           // xóa hàng đợi, về 'sit'
```
Quyết định:
- `timeMs` luôn chạy và dùng cho hàng đợi, tư thế; `trackMs` đứng yên khi `stalled`, `falling`.
- Lệnh có tác dụng khi `timeMs >= lúc bấm + delayMs`, đúng thứ tự bấm. Thả phím không khớp `pose` hiện tại thì bỏ qua. Thả sớm thì giữ tới đủ `MIN_HOLD_MS` tính từ lúc tư thế bắt đầu. `pressOnce`: bỏ qua mọi lần thả, giữ `PRESS_ONCE_MS`.
- Va chạm xét một lần, khi `trackMs` đạt `item.at`: `left` cần `right`, `right` cần `left`, `top` cần `duck`; `goldLeft` cần `left`, `goldRight` cần `right`. Trong lúc bất tử, vật cản không tránh thì bỏ qua, không cộng điểm.
- Đâm: `stalled` 600 ms rồi bất tử 1500 ms. Chỗ tập: vẫn khựng, không trừ mạng.
- `switchDir` bắt đầu bằng `fork.initial`, đổi theo mỗi lệnh `left`/`right` có tác dụng trong cửa sổ. Tới `fork.at` thì so với `correct`.
- Rơi: `falling` 2500 ms, gọi `clearInputs`, rồi `riding` ở ngay `fork.at`. Hết mạng: sang `dead` khi khựng hoặc rơi xong.
- Sau `dead` hoặc `finished`, `stepRide` không làm gì.

- [ ] **Step 1:** Viết test với hàm phụ `run(ride, plan: {t: number; input: RawInput}[], untilMs)`:
  - `delay`: với 0, 400, 750, bấm `left` lúc `t=1000` thì `pose` là `'sit'` tại 990+delay và `'left'` tại 1010+delay.
  - `tap keeps pose 600 ms`; `hold longer keeps pose`; `pressOnce keeps 900 ms and ignores up`.
  - `releasing the old key keeps the new pose`: down left, down right, up left → `'right'`.
  - `practice hit costs no life`: không bấm gì, sau vật thứ ba `lives === 3`, có 3 sự kiện `hit` với `practice: true`.
  - `hit costs one life then invulnerable`; `third life lost gives one dead event, after the stall`.
  - `fork`: bấm đúng → `forkRight`, +200; bấm sai → `fall`, `lives` giảm 1, sau 2500 ms `trackMs` tiếp tục từ `fork.at`; không bấm → kết quả theo `initial`; bấm sai rồi bấm đúng trong cửa sổ → đúng; lệnh bấm trong cửa sổ nhưng có tác dụng sau `fork.at` → không tính cho ngã rẽ.
  - `perfect run score`: 20 × số vật cản + 50 × số vàng + 800 + 500 + 900.
  - `same seed and inputs give the same event list`.
  - `every track is beatable at every delay`: mã 1 đến 100 × 3 độ trễ. Máy chơi chỉ bấm từ `item.at - item.lead + 400` trở đi, tại `max(mốc đó, item.at - delay - 100)`, thả sau 100 ms; ở ngã rẽ bấm `windowAt + 400`. Phải `finished` với `lives === 3`.
- [ ] **Step 2:** `npm test`, test mới phải lỗi.
- [ ] **Step 3:** Viết `src/sim/ride.ts`.
- [ ] **Step 4:** `npm test` đạt.
- [ ] **Step 5:** Commit `feat: cart rules with line delay, forks and lives`.

### Task 3: Chữ và lời thoại

**Files:** Create `src/text.ts`; Test `tests/text.test.ts`

**Interfaces — Produces:**
```ts
export const UI: { title; call; recall; best; score; delay; mute; unmute; pressOnce; paused; fork; ... }  // chuỗi
export const DELAY_NAMES: Record<DelayId, string>   // "Cáp quang" | "Điện thoại bàn" | "Tổng đài quá tải"
export type LineKey = 'operator' | 'onAir' | 'map' | 'enter' | 'hitSide' | 'hitTop' | 'practice' | 'gold'
  | 'forkSeen' | 'forkRight' | 'fall' | 'lastLife' | 'knockDelay' | 'knockCable' | 'treasure' | 'bye'
export const LINES: Record<LineKey, string[]>
export function makeSpeaker(rng: () => number): (key: LineKey) => string   // không lặp câu vừa dùng của cùng key
```
- [ ] **Step 1:** Test: mọi `LineKey` có ít nhất 1 câu; mọi chuỗi bằng chính nó sau `normalize('NFC')`; không chuỗi nào khớp `/hugo/i`; gọi 50 lần một key có từ 2 câu thì không có hai câu liền nhau giống nhau.
- [ ] **Step 2:** `npm test`, phải lỗi.
- [ ] **Step 3:** Chép nguyên văn câu từ TK mục 5, 6.3 (chỗ tập), 6.6 (tạm dừng) và 7.
- [ ] **Step 4:** `npm test` đạt. Commit `feat: all Vietnamese text and dialogue`.

### Task 4: Luồng cảnh và lưu dữ liệu

**Files:** Create `src/flow.ts`, `src/storage.ts`; Test `tests/flow.test.ts`, `tests/storage.test.ts`

**Interfaces:**
- Consumes: `createRide`, `stepRide`, `clearInputs`.
- Produces:
```ts
// storage.ts
export interface Save { best: Record<DelayId, number>; learned: Array<'left' | 'right' | 'top'>; delay: DelayId; muted: boolean; pressOnce: boolean }
export function loadSave(store?: Storage): Save      // hỏng, thiếu hoặc bị chặn → mặc định, không ném lỗi
export function writeSave(s: Save, store?: Storage): void   // không ném lỗi; khóa 'tin-hieu-1900.v1'
// flow.ts
export type Scene = 'IDLE' | 'DIALING' | 'ON_AIR' | 'MAP' | 'RIDING' | 'TREASURE' | 'KNOCK_SCREEN' | 'RESULT'
export const SCENE_MS = { DIALING: 2500, ON_AIR: 2000, MAP: 5000, TREASURE: 4000, KNOCK_SCREEN: 3000 }
export const SKIP_AFTER_MS = 500
export type FlowEvent = RideEvent | { type: 'scene'; scene: Scene } | { type: 'paused' } | { type: 'resumed' }
export interface Flow { scene: Scene; sceneMs: number; paused: boolean; ride: Ride | null; save: Save; newBest: boolean }
export function createFlow(save: Save, nextSeed: () => number): Flow
export function call(f: Flow): void                         // nút GỌI TỔNG ĐÀI hoặc GỌI LẠI
export function press(f: Flow, action: Action | null): void // null: phím không có tác dụng trong hầm
export function release(f: Flow, action: Action): void
export function pause(f: Flow): void                        // chỉ khi RIDING
export function stepFlow(f: Flow): FlowEvent[]              // đúng một STEP_MS
```
Quyết định: `ride` tạo lúc vào `MAP`, để bản đồ vẽ từ `ride.track.forks`. `call` từ `RESULT` vào thẳng `MAP`. `press` lúc đang dừng chỉ để chơi tiếp, không thành lệnh. `learned` thêm loại vật khi có `dodge` loại đó. `stalled`/`falling` nằm trong `ride.status`, không phải cảnh riêng.

- [ ] **Step 1:** Test:
  - Đi hết `IDLE → DIALING → ON_AIR → MAP → RIDING` đúng `SCENE_MS`; `RIDING → KNOCK_SCREEN → RESULT` khi không bấm gì; `call` ở `RESULT` cho `MAP` với mã mới.
  - Bấm trước 500 ms không bỏ qua, sau 500 ms thì bỏ qua. Bấm `left` để bỏ `MAP`, giữ rồi thả trong hầm: `pose` luôn là `'sit'`.
  - `pause` khi đang nghiêng, đợi 60 giây bước: `trackMs` không đổi; bấm phím bất kỳ thì chạy tiếp với `pose === 'sit'`.
  - Kỷ lục lưu riêng từng độ trễ, chỉ tăng; `newBest` đúng.
  - `storage`: chuỗi JSON hỏng, thiếu trường, sai kiểu, `getItem`/`setItem` ném lỗi → mặc định `{best: 0 cả ba, learned: [], delay: 'phone', muted: false, pressOnce: false}` và không ném lỗi.
- [ ] **Step 2:** `npm test`, phải lỗi. **Step 3:** Viết hai file. **Step 4:** `npm test` đạt.
- [ ] **Step 5:** Commit `feat: call flow, pause and saved records`.

### Task 5: Khung tivi, bàn phím, điều khiển

**Files:** Create `src/input.ts`, `src/style.css`, `src/main.ts`, `playwright.config.ts`; Modify `index.html`; Test `e2e/controls.spec.ts`

**Interfaces:**
- Consumes: `Flow` và các hàm của Task 4, `UI`.
- Produces:
```ts
export type PhoneKey = '1'|'2'|'3'|'4'|'5'|'6'|'7'|'8'|'9'|'*'|'0'|'#'
export function actionOf(key: PhoneKey): Action | null       // 4 left, 6 right, 8 duck
export interface InputSink { down(key: PhoneKey): void; up(key: PhoneKey): void }
export function bindInput(keypad: HTMLElement, tv: HTMLElement, sink: InputSink): void
```
- Phím là `<button data-key="4">` có `aria-label`; dùng `pointerdown`, thả bằng `pointerup`/`pointercancel`/`lostpointercapture`; `touch-action: manipulation`, `user-select: none`. Vuốt trên tivi từ 24 px: trái, phải, xuống gửi `down` rồi `up`; vuốt lên bỏ qua. Bàn phím máy tính: mũi tên và số 4, 6, 8; bỏ sự kiện `repeat`; `blur` thì thả hết.
- `main.ts`: vòng `requestAnimationFrame`, cộng dồn thời gian rồi gọi `stepFlow`, tối đa 250 ms mỗi khung hình; `visibilitychange` ẩn thì `pause`. Khi có `?test` trong địa chỉ: mã cố định 1 và gắn `window.__game = { flow, advance(ms) }`.
- DOM: `#tv canvas` (320×240, `image-rendering: pixelated`), `#keypad`, nút `#call`, chọn đường truyền `#delay`, `#mute`, `#press-once`. Phần tử gốc mang `data-scene` theo cảnh hiện tại. Phím ít nhất 44 px.

- [ ] **Step 1:** Cấu hình Playwright: server `vite --port 5281 --strictPort`, hai project chạy song song: `iphone` (WebKit, iPhone 14) và `desktop` (Chrome, 1280×800).
- [ ] **Step 2:** Viết e2e: trang không cuộn (`scrollHeight <= innerHeight`) ở 390×664, 360×640, 1280×800; bấm `#call` thì `data-scene` đổi `DIALING`; trong hầm bấm phím 4 thì `flow.ride.pose` thành `left` sau `advance(400)`; giữ `ArrowLeft` sinh sự kiện lặp chỉ tạo một lệnh; vuốt trái trên tivi cho `left`; phím 5 không đổi tư thế.
- [ ] **Step 3:** `npm run e2e`, phải lỗi. **Step 4:** Viết giao diện và điều khiển; canvas tạm tô một màu. **Step 5:** `npm run e2e` đạt.
- [ ] **Step 6:** Commit `feat: tv frame, phone keypad and controls`.

### Task 6: Âm thanh

**Files:** Create `src/audio.ts`; Modify `src/main.ts`; Test `tests/audio.test.ts`

**Interfaces — Produces:**
```ts
export const DTMF: Record<PhoneKey, [number, number]>
export interface Sound { unlock(): void; key(k: PhoneKey): void; play(name: 'ring'|'hit'|'gold'|'fall'|'knock'|'forkRight'|'win'|'babble'): void; wheels(on: boolean, segment: number): void; setMuted(m: boolean): void }
export function createSound(makeContext?: () => AudioContext): Sound
```
- [ ] **Step 1:** Test: `DTMF['2']` là `[697, 1336]`, `['4']` `[770, 1209]`, `['6']` `[770, 1477]`, `['8']` `[852, 1336]`, `['0']` `[941, 1336]`, `['*']` `[941, 1209]`, `['#']` `[941, 1477]`; đủ 12 phím; `makeContext` ném lỗi thì mọi hàm vẫn gọi được; chưa `unlock` thì không gọi `makeContext`.
- [ ] **Step 2:** `npm test`, phải lỗi. **Step 3:** Viết âm thanh. Nối: phím bất kỳ phát DTMF ngay lúc bấm và `navigator.vibrate?.(25)`; cảnh `DIALING` tự phát và làm sáng phím 1, 9, 0, 0 ở 0, 250, 500, 750 ms, chuông ở 1100 và 1800 ms; `wheels` chỉ kêu khi `riding`; tạm dừng thì im.
- [ ] **Step 4:** `npm test` đạt. Commit `feat: synthesized phone tones and effects`.

### Task 7: Vẽ hầm và các cảnh bằng hình khối

**Files:** Create `src/render/project.ts`, `src/render/sprites.ts`, `src/render/scenes.ts`; Modify `src/main.ts`; Test `tests/project.test.ts`, `e2e/scenes.spec.ts`

**Interfaces:**
- Consumes: `Flow`, `FlowEvent`, `makeSpeaker`, `UI`.
- Produces:
```ts
// project.ts: điểm tụ (160, 100), mặt gần nhất có scale 1
export function project(remainingMs: number, leadMs: number): { scale: number; x: number; y: number }
//   scale = 1 / (1 + 7 * remainingMs / leadMs); (x, y) là tâm lát cắt hầm: gần (160, 132), xa dần về điểm tụ
// sprites.ts
export type SpriteId = 'tulo_sit' | 'tulo_lean' | ...        // đủ ID ở bảng TK mục 9, trừ tulo_ref
export const SPRITES: Record<SpriteId, { w: number; h: number; frames: number }>
export function drawSprite(g: CanvasRenderingContext2D, id: SpriteId, frame: number, cx: number, cy: number, scale: number, flip?: boolean): void
// scenes.ts
export interface View { flow: Flow; bubble: string | null; reducedMotion: boolean }
export function render(g: CanvasRenderingContext2D, v: View): void
export function onEvent(e: FlowEvent, f: Flow): void          // bong bóng thoại, rung
```
Quyết định:
- `drawSprite` vẽ hình khối đúng kích thước; đây là chỗ duy nhất phải sửa khi có hình thật.
- Thứ tự vẽ: vách và ray, vật từ xa tới gần, xe và nhân vật, bong bóng, đèn mạng, điểm, "TRỄ n", đèn TX.
- Vật cản trái và phải cùng một hình, lật ngang. Mép vật cản viền đỏ cam; vàng là hình thoi vàng tươi, khác dáng.
- Trong cửa sổ ngã rẽ, hai nhánh ray hiện ra, nhánh `switchDir` sáng hơn, có biển `UI.fork`.
- Chỗ tập: hiện phím 6, 4 hoặc 8 từ `at - delayMs - 900` tới `at - delayMs`, bỏ qua loại đã có trong `save.learned` khi lượt bắt đầu.
- `MAP`: bốn ngã rẽ từ `track.forks`, nhánh đúng tô đỏ kèm mũi tên, nhánh cụt nét đứt.
- Bong bóng 1,5 giây, nằm trên cùng, không phủ vùng giữa hầm (x 60 đến 260, y 60 đến 200) khi đang chạy.
- Còn 1 mạng thì nói `lastLife` thay câu đâm. `KNOCK_SCREEN` dùng `knockCable` khi trễ 0, còn lại `knockDelay`. Vàng nói tối đa một lần mỗi đoạn.
- Rung khi đâm: tối đa 4 px trong 250 ms, tắt khi giảm chuyển động.

- [ ] **Step 1:** Test `project`: tại 0 có `scale` 1; tại `leadMs` có `scale` 0,125; `scale` giảm đều; tâm luôn nằm giữa điểm tụ và điểm gần.
- [ ] **Step 2:** `npm test`, phải lỗi. **Step 3:** Viết ba file vẽ và nối vào `main.ts`.
- [ ] **Step 4:** Viết `e2e/scenes.spec.ts`: dùng `advance` đi qua từng cảnh, chụp mỗi cảnh, mỗi loại vật cản, ngã rẽ, lúc rơi vào `test-results/scenes/`; canvas không một màu; không có lỗi console; đường không bấm gì tới `RESULT` hiện điểm và nút "GỌI LẠI"; bấm gọi lại vào `MAP`.
- [ ] **Step 5:** `npm run e2e` đạt. Mở xem toàn bộ ảnh chụp: phân biệt được vật cản với vàng khi còn nhỏ, chữ không tràn, bong bóng không che.
- [ ] **Step 6:** Commit `feat: blockout tunnel and scenes`.

### Task 8: Chơi trọn lượt và bàn giao

**Files:** Create `e2e/full-run.spec.ts`, `README.md`, `AGENTS.md`

- [ ] **Step 1:** e2e chơi thắng bằng phím bấm thật trên trang: đọc `flow.ride.track`, dùng `advance` tới từng mốc, bấm nút thật như máy chơi ở Task 2, tới `TREASURE` rồi `RESULT`; điểm trên màn hình bằng `flow.ride.score`; tải lại trang thì kỷ lục còn. Chạy với cả ba độ trễ, mỗi độ trễ là một test riêng để chạy song song.
- [ ] **Step 2:** Một test chạy thời gian thật 10 giây trong hầm trên project `desktop`: `trackMs` tăng 10000 ± 300, không lỗi console.
- [ ] **Step 3:** `README.md`: cách chơi, các lệnh, ba cổng. `AGENTS.md`: TK là nguồn duy nhất, phân công Claude và Codex, bảng Global Constraints rút gọn, vùng file của mỗi bên.
- [ ] **Step 4:** Chạy cùng lúc `npm test` và `npm run build`, rồi `npm run e2e`; tất cả đạt.
- [ ] **Step 5:** Commit `feat: full-run checks and project docs`.
- [ ] **Step 6:** Mở bản build bằng `npm run phone`, đưa chủ dự án link trong Wi-Fi để chơi thử trên điện thoại. Ghi rõ những gì chưa kiểm tra: iPhone và Android thật, cảm giác độ trễ, người từng xem chương trình có nhận ra không khí cũ không.
