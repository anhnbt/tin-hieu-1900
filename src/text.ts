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
  operator: ['Tổng đài 1900 xin nghe. Mời bạn giữ máy!'],
  onAir: ['A lô! Nghe rõ không cháu? Lên xe nào!'],
  map: ['Nhìn kỹ đường đỏ nhé, bác không mở lại đâu!'],
  enter: ['Bám chắc nhé cháu!', 'Tối thui à, cháu nhìn giùm bác!'],
  hitSide: ['Ui da, cái vai bác!', 'Nghiêng người chứ cháu!'],
  hitTop: ['Cốp! May có cái mũ!', 'Cúi xuống chứ cháu ơi!'],
  practice: ['Đường dây chậm lắm, bấm sớm lên cháu!'],
  gold: ['Vàng kìa, vàng kìa!', 'Tối nay có phở rồi!'],
  forkSeen: ['Trái hay phải đây cháu?', 'Bản đồ chỉ hướng nào nhỉ?'],
  forkRight: ['Nhớ giỏi đấy!', 'Đúng đường rồi!'],
  fall: ['Ơ... hết đường ray rồiiii!', 'Bác đã bảo nhìn kỹ bản đồ màaaa!'],
  lastLife: ['Còn mỗi cái đèn này thôi đấy!'],
  knockDelay: ['Này, bấm sớm hơn chút đi!', 'Cháu ngủ quên bên điện thoại à?', 'Mẹ gọi ăn cơm rồi hả cháu?'],
  knockCable: ['Mạng nhanh thế mà còn trượt!', 'Cháu ngủ quên bên điện thoại à?'],
  treasure: ['Đèn Trời đây rồi! Cháu giỏi quá!'],
  bye: ['Cảm ơn bạn đã gọi. Hẹn gặp lại!'],
} satisfies Record<string, string[]>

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
