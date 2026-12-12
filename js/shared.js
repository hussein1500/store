/* أدوات مشتركة بين المتجر ولوحة الإدارة: قراءة البيانات ورسوم المنتجات */
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
  const r = (x, y, w, h, fill, rx = 2, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`
  const c = (x, y, rad, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${extra}/>`
  const p = (d, stroke, w = 3) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
  const pads = (x, y, n, gap, vertical) => rep(n, (i) => c(x + (vertical ? 0 : i * gap), y + (vertical ? i * gap : 0), 2.6, '#d9b45a'))
  const pinsDown = (x, y, n, gap) => rep(n, (i) => r(x + i * gap, y, 3, 22, '#b9bfbc', 1))
  const ink = '#20282a', steel = '#c3c9c6', gold = '#d9b45a'

  // أرضية كل رسم 200 × 150
  const ART = {
    uno: () => r(30, 25, 140, 100, '#17679b', 6) + r(20, 38, 34, 26, steel) + r(20, 92, 28, 24, ink) + r(72, 30, 90, 9, ink) + r(86, 111, 76, 9, ink) + r(92, 76, 62, 18, ink) + rep(10, (i) => r(94 + i * 6, 71, 2, 5, steel, 0) + r(94 + i * 6, 94, 2, 5, steel, 0)) + r(64, 54, 14, 14, steel, 7) + c(68, 100, 4, '#8fd6a5') + c(160, 56, 5, gold),
    esp: () => r(62, 12, 76, 126, '#23292c', 4) + r(72, 18, 56, 54, steel, 2) + p('M80 30h8v-5h8v5h8v-5h8v5h8', '#59635f', 2) + pads(67, 26, 13, 8.4, true) + pads(133, 26, 13, 8.4, true) + r(90, 122, 20, 18, '#8f9794') + r(76, 110, 8, 8, '#e7e9e8') + r(116, 110, 8, 8, '#e7e9e8') + r(90, 84, 20, 20, '#0f1315'),
    nano: () => `<g transform="rotate(-18 100 75)">` + r(30, 50, 140, 50, '#17679b', 4) + r(22, 62, 24, 26, steel) + pads(40, 55, 15, 8.4) + pads(40, 95, 15, 8.4) + r(88, 63, 24, 24, ink, 2, 'transform="rotate(45 100 75)"') + r(134, 68, 10, 14, '#e7e9e8') + '</g>',
    pico: () => `<g transform="rotate(14 100 75)">` + r(28, 48, 144, 54, '#1c7a4d', 4) + r(20, 64, 24, 22, steel) + pads(38, 53, 16, 8.4) + pads(38, 97, 16, 8.4) + r(88, 63, 24, 24, ink) + r(58, 68, 14, 14, '#f2f3f1', 7) + r(126, 68, 14, 12, '#0f1315') + '</g>',
    sonic: () => r(20, 42, 160, 66, '#17679b', 5) + [62, 138].map((x) => c(x, 75, 29, '#e3e7e5') + c(x, 75, 24, '#8e9895') + c(x, 75, 20, '#596360') + p(`M${x - 18} 75h36M${x} 57v36M${x - 13} 62l26 26M${x + 13} 62l-26 26`, '#8e9895', 1.5)).join('') + r(94, 50, 12, 9, steel) + pinsDown(85, 108, 4, 9),
    dht: () => r(64, 18, 72, 92, '#2a86c7', 6) + rep(4, (j) => rep(3, (i) => r(75 + i * 18, 30 + j * 18, 13, 11, '#175a8a', 2))) + pinsDown(76, 110, 4, 15),
    pir: () => r(44, 34, 112, 84, '#1c7a4d', 4) + c(100, 74, 42, '#f5f7f6', 'stroke="#d5dad7" stroke-width="2"') + p('M100 32v84M58 74h84M70 44c20 16 40 16 60 0M70 104c20-16 40-16 60 0', '#c9d0cc', 2) + pinsDown(88, 118, 3, 10) + r(47, 37, 10, 10, '#e8741c') + r(143, 37, 10, 10, '#e8741c'),
    soil: () => r(62, 14, 76, 44, '#17679b', 5) + p('M76 58v76M124 58v76', '#17679b', 22) + p('M76 62v68M124 62v68', steel, 12) + r(84, 24, 32, 14, ink) + rep(3, (i) => r(88 + i * 10, 6, 3, 14, steel, 1)),
    resistor: () => [[-14, '#d63a2f', '#20282a'], [0, '#7a4bb5', '#e8741c'], [14, '#1a8f55', '#1f66c9']].map(([a, x, y], i) => `<g transform="translate(0 ${(i - 1) * 40}) rotate(${a * 0.5} 100 75)">` + p('M18 75h164', steel, 4) + r(58, 61, 84, 28, '#dcc197', 13) + r(70, 60, 9, 30, x, 1) + r(90, 61, 8, 28, y, 1) + r(108, 61, 8, 28, '#e8741c', 1) + r(125, 60, 7, 30, gold, 1) + '</g>').join(''),
    cap: () => [[40, 40, '#24384f'], [86, 26, '#23292c'], [134, 52, '#24384f']].map(([x, y, f]) => r(x + 7, 100, 3, 40, steel, 1) + r(x + 22, 100, 3, 32, steel, 1) + r(x, y, 34, 112 - y, f, 5) + r(x, y, 34, 8, steel, 4) + r(x + 22, y + 14, 7, 90 - y, '#c9d4dc', 1)).join(''),
    breadboard: () => r(14, 38, 172, 76, '#fdfefd', 5, 'stroke="#ccd3cf"') + r(20, 46, 160, 1.5, '#d63a2f', 0) + r(20, 105, 160, 1.5, '#1f66c9', 0) + rep(19, (i) => rep(8, (j) => r(22 + i * 8.6, 53 + j * 6 + (j > 3 ? 5 : 0), 3, 3, '#aab3ae', 0))),
    wires: () => ['#d63a2f', '#e8b100', '#1a8f55', '#1f66c9', '#7a4bb5', '#20282a'].map((col, i) => p(`M${32 + i * 9} 22C${26 + i * 12} 80 ${150 - i * 14} 60 ${124 + i * 10} 126`, col, 5) + r(29 + i * 9, 12, 7, 18, ink, 1) + r(121 + i * 10, 116, 7, 20, ink, 1)).join(''),
    chip: () => `<g transform="rotate(-10 100 75)">` + rep(4, (i) => r(58 + i * 24, 32, 9, 86, steel, 1)) + r(46, 46, 108, 58, '#23292c', 4) + c(58, 92, 4, '#434b4e') + `<path d="M46 67a9 9 0 0 1 0 18z" fill="#434b4e"/><text x="102" y="81" fill="#b9c2be" font-size="17" text-anchor="middle" font-family="monospace" direction="ltr">NE555</text></g>`,
    led: () => [[48, '#e23b30'], [86, '#f2b705'], [124, '#23a565'], [162, '#2f7fe0']].map(([x, f], i) => `<g transform="translate(-5 ${i % 2 ? 8 : -4})">` + r(x - 9, 76, 3, 56, steel, 1) + r(x + 5, 76, 3, 44, steel, 1) + `<path d="M${x - 15} 78V50a15 15 0 0 1 30 0v28z" fill="${f}"/>` + r(x - 18, 74, 36, 8, f) + p(`M${x - 8} 68V50a8 8 0 0 1 4-6`, '#fff', 2.5) + '</g>').join(''),
    lcd: () => r(16, 34, 168, 84, '#1c7a4d', 4) + r(30, 48, 140, 54, ink, 3) + r(38, 56, 124, 38, '#9cc63b', 2) + `<g fill="#26360d" font-family="monospace" font-size="15" direction="ltr"><text x="46" y="72">HELLO WORLD</text><text x="46" y="89">TEMP: 24 C</text></g>` + pads(34, 40, 14, 7),
    oled: () => r(50, 20, 100, 104, '#1b4f86', 5) + r(56, 42, 88, 56, '#0c0f11', 3) + p('M66 84l14-16 12 8 16-20 10 12 14-14', '#6fd3ff', 3) + pads(82, 30, 4, 12) + c(58, 28, 4, '#eef1ef') + c(142, 28, 4, '#eef1ef') + c(58, 116, 4, '#eef1ef') + c(142, 116, 4, '#eef1ef'),
    servo: () => p('M146 100c30 0 14 30 40 30', '#e8741c', 4) + p('M146 106c26 0 10 32 36 32', '#d63a2f', 4) + r(26, 72, 148, 11, '#2a6fc0', 2) + r(46, 52, 108, 78, '#2f7fd6', 4) + r(60, 34, 46, 20, '#2f7fd6', 10) + r(76, 26, 14, 12, '#f4f6f5') + r(28, 18, 110, 13, '#f4f6f5', 7, 'stroke="#ccd3cf"') + r(64, 92, 72, 22, '#f4f6f5'),
    motor: () => r(92, 60, 92, 34, '#e8b100', 5) + r(160, 64, 28, 26, steel, 4) + c(66, 76, 52, '#23292c') + c(66, 76, 36, '#e8b100') + c(66, 76, 26, '#23292c') + p('M66 42v68M32 76h68M42 52l48 48M90 52l-48 48', '#e8b100', 6) + c(66, 76, 9, '#f4f6f5'),
    driver: () => r(40, 20, 120, 110, '#b8342b', 5) + r(62, 30, 76, 40, '#23292c', 2) + rep(8, (i) => r(66 + i * 9, 24, 4, 42, '#434b4e', 1)) + [[44, 78], [140, 78]].map(([x, y]) => r(x, y, 16, 40, '#2a78b8')).join('') + r(76, 104, 48, 18, '#2a78b8') + c(84, 113, 5, steel) + c(100, 113, 5, steel) + c(116, 113, 5, steel) + c(78, 86, 8, '#23292c') + c(122, 86, 8, '#23292c'),
    relay: () => r(28, 40, 144, 70, '#23292c', 5) + r(64, 46, 62, 58, '#2f7fd6', 3) + `<text x="95" y="80" fill="#e6f0fa" font-size="13" text-anchor="middle" font-family="monospace">5V 10A</text>` + r(140, 48, 26, 54, '#1c7a4d', 2) + [58, 75, 92].map((y) => c(153, y, 6, steel)).join('') + rep(3, (i) => r(14, 58 + i * 14, 22, 3, gold, 1)) + c(50, 50, 4, '#e23b30'),
    battery: () => [[46], [88]].map(([y], i) => r(26, y - 18, 138, 36, i ? '#1a8f55' : '#7a4bb5', 8) + r(26, y - 18, 26, 36, '#23292c', 8) + r(164, y - 9, 8, 18, steel) + `<text x="106" y="${y + 6}" fill="#fff" font-size="17" text-anchor="middle" font-family="monospace" direction="ltr">18650 +</text>`).join(''),
    psu: () => r(34, 34, 132, 72, '#23292c', 4) + r(26, 48, 34, 30, '#0f1315', 3) + r(136, 46, 36, 24, steel) + r(82, 44, 30, 22, '#434b4e') + c(94, 88, 10, steel) + c(128, 88, 6, '#1a8f55') + r(40, 88, 22, 12, '#e8b100') + pinsDown(42, 106, 2, 12) + pinsDown(144, 106, 2, 12),
    meter: () => p('M86 128c-40 20-56-10-52-40', '#d63a2f', 4) + p('M114 128c40 20 56-10 52-40', ink, 4) + r(58, 10, 84, 124, '#e8b100', 10) + r(66, 18, 68, 108, '#2b3234', 6) + r(72, 24, 56, 30, '#c7d4ba', 3) + `<text x="122" y="47" fill="#23301c" font-size="20" text-anchor="end" font-family="monospace">5.02</text>` + c(100, 86, 21, '#454e50') + r(97, 66, 6, 24, '#f4f6f5') + c(86, 117, 4, '#d63a2f') + c(114, 117, 4, '#0c0f11'),
    iron: () => `<g transform="rotate(-24 100 75)">` + p('M172 75c20 0 20 22 34 22', ink, 5) + r(96, 62, 78, 26, '#e8741c', 12) + r(84, 64, 22, 22, ink, 5) + r(34, 69, 52, 12, steel) + '<path d="M34 69L8 75l26 6z" fill="#8e9895"/>' + c(140, 75, 8, ink) + '</g>'
  }

  const art = (prod) => {
    if (prod.image) return `<img src="${esc(prod.image)}" alt="${esc(prod.name)}" loading="lazy">`
    const draw = Object.hasOwn(ART, prod.art) ? ART[prod.art] : ART.chip
    return `<svg viewBox="0 0 200 150" role="img" aria-label="رسم توضيحي: ${esc(prod.name)}">${draw()}</svg>`
  }

  // معاينة تعديلات لوحة الإدارة قبل نشرها
  if (new URLSearchParams(location.search).has('preview')) {
    try { const d = JSON.parse(localStorage.getItem('store-draft')); if (d) window.STORE = d } catch { /* لا توجد مسودة */ }
  }

  const s = window.STORE.settings
  const fmt = (n) => `${Number(n).toLocaleString('en-US')} ${s.currency}`
  const hex = /^#[0-9a-f]{6}$/i.test(s.accent) ? s.accent : '#5b4cf0'
  const lum = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0)
  document.documentElement.style.setProperty('--accent', hex)
  document.documentElement.style.setProperty('--on-accent', lum > 0.18 ? '#16201c' : '#ffffff')

  window.Shop = { esc, art, fmt, ART }
})()
