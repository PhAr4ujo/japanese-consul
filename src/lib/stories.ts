/** Every news page: its kanji on the curtain, and the part of the planet it opens over. The text lives in db.json and db.ja.json. */
const SP = 0, SEA = Math.PI / 2, JP = Math.PI
const at = (kanji: string, color: string, angle: number, zoom = 1.3) => ({ kanji, color, angle, zoom, lift: 0.12 })
export const stories = {
  shizuoka: at('富', '#2a62a6', JP - 0.02, 1.15),
  botucatu: at('秋', '#f4bf2f', SP + 0.12),
  'okinawa-vila-carrao': at('祝', '#c62f2c', SP - 0.2, 1.45),
  dourados: at('初', '#2b6353', SP + 0.22, 1.2),
  'registro-tooro-nagashi': at('灯', '#16305c', SEA - 0.03),
  'kumano-kodo': at('道', '#2b6353', JP + 0.22, 1.6),
  ibaraki: at('創', '#2a62a6', SP - 0.05, 1.2),
  'feriados-janeiro': at('休', '#f3b3c0', JP - 0.12, 1.4),
  'manutencao-passaporte': at('報', '#2a62a6', SEA + 0.05, 1.2),
  'discover-japan-flavors': at('味', '#f4bf2f', JP + 0.05, 1.5),
  'tupa-bastos': at('訪', '#2b6353', SP + 0.05, 1.45),
  'comenda-outono': at('章', '#16305c', JP + 0.1, 1.3),
}
