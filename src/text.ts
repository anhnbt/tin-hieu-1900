import type { DelayId } from './sim/config'

/** Every word the player can see. Nothing outside this file holds display text. */
export const UI = {
  title: 'TÍN HIỆU 1900',
  play: 'CHƠI',
  again: 'CHƠI LẠI',
  others: 'CHỌN MÀN KHÁC',
  invite: 'THỬ ĐƯỜNG DÂY XƯA',
  score: 'Điểm',
  best: 'Kỷ lục',
  newBest: 'Kỷ lục mới!',
  line: 'Đường truyền',
  lag: 'TRỄ',
  tx: 'TX',
  fork: 'NGÃ RẼ',
  start: 'BẮT ĐẦU',
  mute: 'Tắt tiếng',
  unmute: 'Bật tiếng',
  pressOnce: 'Bấm một lần',
  paused: 'Đường dây tạm giữ. Chạm màn hình hoặc bấm phím bất kỳ để nối lại.',
  treasure: 'Đèn Trời',
  screen: 'Màn hình tivi',
  menuCart: 'Đi xe goòng',
  menuOstrich: 'Cưỡi đà điểu',
  menuRope: 'Leo dây',
  openMap: 'Bản đồ',
  goLeft: 'Phím 4, rẽ trái',
  goUp: 'Phím 2, đi thẳng',
  goRight: 'Phím 6, rẽ phải',
  goMap: 'Phím 0, mở bản đồ',
}

/** What to do about a practice obstacle, with a finger or with a keyboard. */
export const HOW = {
  touch: { left: 'Chạm bên trái', right: 'Chạm bên phải', duck: 'Vuốt xuống' },
  keys: { left: 'Phím ←', right: 'Phím →', duck: 'Phím ↓' },
}

export const DELAY_NAMES: Record<DelayId, string> = {
  cable: 'Cáp quang',
  phone: 'Điện thoại bàn',
  busy: 'Tổng đài quá tải',
}

export const LINES = {
  idle: [
    'Khò... khò... Có ai gọi không?',
    'Bác chờ điện thoại từ năm 2000 tới giờ!',
    'Bấm nút xanh đi cháu, nó không cắn đâu!',
    'Gọi đi, bác trực một mình buồn lắm!',
  ],
  idleSteer: ['Chưa lên xe mà cháu lái đi đâu?'],
  key1: ['Phím 1 gọi vợ bác đấy! Tắt, tắt ngay!'],
  key2: ['Phím 2 à? Cho bác hai tô phở!'],
  key3: ['Phím 3: tư vấn râu. Bác nghe đây!'],
  key5: ['Phím 5 hỏng từ năm ngoái rồi cháu!'],
  key7: ['Phím 7 để làm gì, bác cũng chịu!'],
  key9: ['Phím 9 gọi lên mặt trăng, đắt lắm!'],
  key0: ['Tổng đài đi ăn trưa rồi cháu ơi!'],
  keyStar: ['Sao à? Dưới hầm làm gì có sao!'],
  keyHash: ['Phím thăng à? Bác hát toàn giọng trầm!'],
  wake: ['Á! Ai đấy? Bác có ngủ đâu!', 'Hả? Phở chín rồi à?'],
  onAir: ['A lô! Nghe rõ không cháu? Lên xe nào!', 'Lên sóng rồi à? Râu bác có lệch không?'],
  map: ['Nhìn kỹ đường đỏ, bác không mở lại đâu!', 'Bản đồ bác tự vẽ đấy. Đẹp không? Nhớ chưa?'],
  enter: ['Bám chắc vào, cháu ơi!', 'Tối thui à, cháu nhìn giùm bác!', 'Xe này phanh hỏng rồi, cứ yên tâm!'],
  chat: [
    'Hầm này bác đào đấy. Đào nhầm!',
    'Cháu lái êm ghê, bác suýt ngủ!',
    'Có mùi gì ấy nhỉ? À, tất bác!',
    'Đèn mũ này trả góp, còn hai kỳ!',
    'Nhanh lên, nồi cá kho đang cháy!',
    'Bác không sợ. Răng nó tự run đấy!',
  ],
  proud: ['Né như múa thế! Dạy bác với!', 'Ghê chưa! Hàng xóm mà thấy nhỉ!'],
  again: ['Lại nó! Cháu ghét bác à?', 'Hai lần rồi đấy, bác có đếm!'],
  hitSide: ['Ui da, cái vai bác!', 'Nghiêng người chứ cháu!', 'Đá này quen quen, hôm qua cũng nó!'],
  hitTop: ['Cốp! May có cái mũ!', 'Cúi xuống chứ cháu ơi!', 'Ơ, sao ban ngày cháu ạ!'],
  practice: ['Đường dây chậm lắm, bấm sớm lên cháu!'],
  gold: ['Vàng kìa, vàng kìa!', 'Tối nay có phở rồi!', 'Của bác! À quên, của chúng ta!'],
  forkSeen: ['Trái hay phải đây cháu?', 'Bản đồ chỉ hướng nào nhỉ?', 'Cháu nhớ không? Bác thì quên rồi!'],
  forkRight: ['Nhớ giỏi đấy!', 'Đúng rồi! Bác suýt nhắc sai!'],
  fallHang: ['Ơ... đường ray đâu rồi cháu?', 'Khoan... sao êm thế nhỉ?'],
  fall: ['Ô bé quááááá!', 'Bác ghét độ caooooo!', 'Bác đã bảo nhìn kỹ bản đồ màaaa!'],
  lastLife: ['Còn mỗi cái đèn này thôi đấy!'],
  knock: ['Cốc cốc! Có ai ở nhà không?', 'Này! Bác gọi cháu đấy!'],
  smash: ['Ối! Vỡ tivi rồi. Đừng mách mẹ!', 'Không phải bác! Nó tự vỡ đấy!', 'Chết! Tivi này trả góp chưa xong...'],
  knockDelay: ['Lêu lêu! Bấm sớm hơn chút đi!', 'Lêu lêu! Cháu ngủ quên à?', 'Lêu lêu! Mẹ gọi ăn cơm rồi hả?'],
  knockCable: ['Lêu lêu! Mạng nhanh thế mà trượt!', 'Lêu lêu! Cháu ngủ quên à?'],
  treasure: ['Đèn Trời đây rồi! Cháu giỏi quá!'],
  treasureOops: ['Úi da! Rơi trúng ngón chân cái!', 'Á á á! Ngọc gì mà nặng thế!'],
  menu: ['Mời bạn chọn xe! Xe nào cũng hỏng phanh cả.', 'Chọn đi bạn ơi! Cước tính từ lúc nãy rồi!', 'Bạn là người gọi thứ... nhất. Và duy nhất!', 'Tổng đài 1900 xin nghe. Mời bạn chọn màn!'],
  invite: ['Thử đường dây ngày xưa không? Bấm một đằng, lát sau bác mới nghe!'],
  runFlatter: ['Tám Cổ đẹp trai, cho bác đi nhờ tí!', 'Tám Cổ ơi, hôm nay lông mượt thế!', 'Nó không cắn đâu cháu. Thường thì không!'],
  runSnatch: ['Ơ! Trả mũ đây!'],
  runGiveBack: ['Mũ dính toàn nước dãi! Eo ôi!', 'Lần thứ ba trong ngày rồi đấy!'],
  runQuarrel: ['Nhìn đường kìa, đừng nhìn bác!', 'Ừ thì bác nặng! Mày nhẹ lắm chắc?', 'Đau! Bác trả tiền thuê rồi mà!'],
  runQuiet: ['Sao... im ắng thế nhỉ?', 'Cháu có nghe gì không?'],
  runBoar: ['Lợn! Lợn! Lợnnnn!'],
  runRush: ['Từ từ thôi, bác chưa đóng bảo hiểm!', 'Ai cho nó uống cà phê thế?'],
  runScream: ['Á á á á á!'],
  runBump: ['Bay! Bác bay kìaaaa!', 'Ui da! Lưng bác!'],
  runTrousers: ['Quần! Quần của bác!'],
  runHive: ['Ong! Ong! Chạy điiii!', 'Ai tắt đèn thế?'],
  runHoney: ['Đừng liếm! Bác không phải kẹo!'],
  runBoarHit: ['Nó chở bác đi đâu thế nàyyyy!'],
  runFaint: ['Ơ kìa, nó đã đâm đâu mà ngất?'],
  runTease: ['Cháu bấm bằng chân à?', 'Hay để hàng xóm bấm hộ cho?'],
  runBlame: ['Nhìn gì mà nhìn? Tại nó đấy!'],
  runShouldLeft: ['Trái! Bác bảo trái cơ mà!'],
  runShouldRight: ['Phải! Bác bảo phải cơ mà!'],
  runCamel: ['Suỵt... đừng đánh thức nó!', 'Ơ, ai để cái gối giữa đường?'],
  runPractice: ['Đổi làn đi cháu, bấm sớm lên!'],
  runGem: ['Ngọc kìa! Tám Cổ, không được nuốt!'],
  runMelon: ['Dưa hấu! Nó ăn cả vỏ kìa!', 'Ăn no rồi thì chạy đi chứ!'],
  runJunction: ['Rẽ đâu đây cháu? Bấm 0 xem bản đồ!', 'Tám Cổ hỏi đường kìa cháu!', 'Bác nhớ mang máng là... quên rồi!'],
  runMap: ['Góc kia nó gặm mất, đừng để ý!', 'Tìm cốc nước mía ấy, đích đấy!'],
  runRight: ['Đúng đường rồi! Bác ngửi thấy nước mía!', 'Giỏi! Hơn hẳn con đà điểu này!'],
  runDeadEnd: ['Ngõ cụt! Cháu học địa lý ở đâu thế?'],
  runNoWay: ['Hướng đó toàn cây thôi cháu!'],
  runTired: ['Ơ kìa, dậy đi Tám Cổ! Còn mỗi tí nữa!', 'Nó nằm lăn ra rồi! Ai cõng ai đây?'],
  runChat: ['Nó thuê theo giờ, cháu lái nhanh lên!', 'Đom đóm đấy, không phải mắt cọp đâu!', 'Tám Cổ chê bác nặng. Tại cái mũ!'],
  goal: ['Tới quán nước mía rồi! Cho bác một cốc!'],
  goalOops: ['Ơ! Cốc của bác! Nó hút sạch rồi!'],
  climbStart: ['Leo lên chỉnh ăng-ten cho cháu xem tivi đây!', 'Cây cao thế này, ai mắc ăng-ten vậy trời!'],
  climbPractice: ['Chuyền dây đi cháu, bấm sớm lên!'],
  climbMonkey: ['Ơ! Con khỉ lấy mũ bác!', 'Trả đây! Mày có đi mỏ đâu!'],
  climbFruit: ['Mít! Mít rơi trúng bác rồi!', 'Ui da! Mít này chín rồi cháu ạ!'],
  climbSnake: ['Dây này sao nó mềm thế nhỉ?', 'Ơ, sợi dây nó cười với bác!'],
  climbTease: ['Ba sợi dây mà chọn đúng sợi đó!', 'Cháu nhắm mắt bấm à?', 'Tay bác ngắn, đừng bắt bác bay!'],
  climbGem: ['Ngọc trên cây! Ai treo khéo thế!'],
  climbChat: ['Đừng nhìn xuống! Thôi, bác nhìn rồi!', 'Bác sợ độ cao, nói nhỏ thôi cháu!', 'Hồi trẻ bác leo nhanh lắm. Chắc thế!'],
  climbHigh: ['Thấy trăng rồi! Sắp tới nơi rồi cháu!'],
  climbGoal: ['Tới ngọn rồi! Để bác xoay ăng-ten!'],
  climbOops: ['Có sóng rồi! Ơ, toàn quảng cáo thế!'],
  runBye: ['Gọi lại đi, bác đã thua đâu!'],
  bye: ['Cảm ơn bạn đã gọi. Hẹn gặp lại!', 'Cước cuộc gọi đã tính cho hàng xóm!', 'Cả tổng đài vừa cười xong. Mời bạn gọi lại!'],
} satisfies Record<string, string[]>

/** What the player has earned the right to be called. */
export const RANKS = {
  lost: 'Chuyên gia húc đá',
  lostFar: 'Khách quen của vực thẳm',
  lostNear: 'Suýt thành huyền thoại',
  won1: 'Về đích nhờ ăn ở',
  won2: 'Thợ mỏ có tay nghề',
  won3: 'Tổ sư xe goòng',
}

export const RUN_RANKS = {
  lost: 'Khách du lịch lạc đường',
  lostFar: 'Bạn thân của lạc đà',
  spent: 'Người ru đà điểu ngủ',
  won1: 'Tới nơi bằng niềm tin',
  won2: 'Kỵ sĩ rừng già',
  won3: 'Thuộc đường hơn kiểm lâm',
}

export const CLIMB_RANKS = {
  lost: 'Quả rụng đầu mùa',
  lostFar: 'Họ hàng xa của khỉ',
  won1: 'Leo bằng ý chí',
  won2: 'Thợ mắc ăng-ten',
  won3: 'Vua của ngọn cây',
}

export type LineKey = keyof typeof LINES

/** Which recording says a line: sounds/voice-<moment>-<number>.mp3, made by tools/build_voices.py. */
export const VOICES: Record<string, string> = Object.fromEntries(
  Object.entries(LINES).flatMap(([key, lines]) => lines.map((line, i) => [line, `${key}-${i + 1}`])),
)

/** Picks a line for a moment, never the one it picked last time for that moment. */
export function makeSpeaker(rng: () => number): (key: LineKey) => string {
  const last = new Map<LineKey, string>()
  return (key) => {
    const lines: string[] = LINES[key]
    const fresh = lines.length > 1 ? lines.filter((l) => l !== last.get(key)) : lines
    const line = fresh[Math.floor(rng() * fresh.length)]
    last.set(key, line)
    return line
  }
}
