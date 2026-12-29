import type { DelayId } from './sim/config'

/** Every word the player can see. Nothing outside this file holds display text. */
export const UI = {
  title: 'TÍN HIỆU 1900',
  call: 'GỌI TỔNG ĐÀI',
  recall: 'GỌI LẠI',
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
  paused: 'Đường dây tạm giữ. Bấm phím bất kỳ để nối lại.',
  treasure: 'Đèn Trời',
  keypad: 'Bàn phím điện thoại',
  screen: 'Màn hình tivi',
}

export const KEY_LABELS = {
  left: 'Phím 4, nghiêng trái',
  right: 'Phím 6, nghiêng phải',
  duck: 'Phím 8, cúi xuống',
  other: 'Phím',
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
  operator: ['Tổng đài 1900 xin nghe. Mời bạn giữ máy!', 'Bạn là người gọi thứ... nhất. Và duy nhất!'],
  onAir: ['A lô! Nghe rõ không cháu? Lên xe nào!', 'Lên sóng rồi à? Râu bác có lệch không?'],
  map: ['Nhìn kỹ đường đỏ nhé, bác không mở lại đâu!', 'Bản đồ bác tự vẽ đấy. Đẹp không? Nhớ chưa?'],
  enter: ['Bám chắc nhé cháu!', 'Tối thui à, cháu nhìn giùm bác!', 'Xe này phanh hỏng rồi, yên tâm nhé!'],
  chat: [
    'Hầm này bác đào đấy. Đào nhầm!',
    'Cháu lái êm ghê, bác suýt ngủ!',
    'Có mùi gì ấy nhỉ? À, tất bác!',
    'Đèn mũ này trả góp, còn hai kỳ!',
    'Nhanh lên, nồi cá kho đang cháy!',
    'Bác không sợ. Răng nó tự run đấy!',
  ],
  proud: ['Né như múa thế! Dạy bác với!', 'Ghê chưa! Hàng xóm mà thấy nhỉ!'],
  again: ['Lại nó! Cháu ghét bác à?', 'Hai lần rồi đấy, bác có đếm nhé!'],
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
  smash: ['Ối! Vỡ tivi rồi. Đừng mách mẹ nhé!', 'Không phải bác! Nó tự vỡ đấy!', 'Chết! Tivi này trả góp chưa xong...'],
  knockDelay: ['Lêu lêu! Bấm sớm hơn chút đi!', 'Lêu lêu! Cháu ngủ quên à?', 'Lêu lêu! Mẹ gọi ăn cơm rồi hả?'],
  knockCable: ['Lêu lêu! Mạng nhanh thế mà trượt!', 'Lêu lêu! Cháu ngủ quên à?'],
  treasure: ['Đèn Trời đây rồi! Cháu giỏi quá!'],
  treasureOops: ['Úi da! Rơi trúng ngón chân cái!', 'Á á á! Ngọc gì mà nặng thế!'],
  bye: ['Cảm ơn bạn đã gọi. Hẹn gặp lại!', 'Cước cuộc gọi đã tính cho hàng xóm!', 'Cả tổng đài vừa cười xong. Gọi lại nhé!'],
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

export type LineKey = keyof typeof LINES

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
