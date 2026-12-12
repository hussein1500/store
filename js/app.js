(function () {
  const { settings: S, categories: CATS, products: PRODUCTS } = window.STORE
  const { esc, art, fmt } = window.Shop
  const $ = (q) => document.querySelector(q)
  const byId = (id) => PRODUCTS.find((x) => x.id === id)
  const catOf = (x) => CATS.find((k) => k.id === x.cat) || { name: '', color: '#5f6b70' }

  document.title = `${S.name} | قطع إلكترونية`
  document.querySelectorAll('[data-name]').forEach((el) => { el.textContent = S.name })

  /* ---------- التمرير السلس: Lenis هو المحرك الوحيد (autoRaf)، ويُوقف من الإعدادات ---------- */
  const root = document.documentElement
  const calm = () => root.dataset.motion === 'reduce'
  let lenis = null
  function syncLenis() {
    if (!window.Lenis) return
    if (!calm() && !lenis) {
      lenis = new window.Lenis({ autoRaf: true, anchors: true })
      lenis.on('scroll', (l) => drawHero(l.scroll))
      if (document.querySelector('dialog[open]')) lenis.stop()
    } else if (calm() && lenis) { lenis.destroy(); lenis = null }
  }
  const scrollToEl = (el, offset = 0) => {
    // بعد تغيّر طول الصفحة (تصفية المنتجات) يجب أن يعيد Lenis القياس قبل الانتقال
    if (lenis) { lenis.resize(); lenis.scrollTo(el, { offset }) }
    else scrollTo({ top: el.getBoundingClientRect().top + scrollY + offset })
  }
  const check = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'

  /* ---------- دائرة الواجهة ---------- */
  const parts = { res: $('#h-res'), led: $('#h-led'), lit: $('#h-lit'), halo: $('#h-halo'), w1: $('#h-w1'), w2: $('#h-w2'), w3: $('#h-w3') }
  const short = matchMedia('(max-height: 560px)')
  let start = 0, range = 1, last = -1
  const step = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return 1 - (1 - t) ** 3 }
  function drawHero(y) {
    const v = calm() || short.matches ? 1 : Math.min(1, Math.max(0, (y - start) / range))
    if (v === last) return
    last = v
    const res = step(v, 0, 0.25), led = step(v, 0.12, 0.4), on = step(v, 0.8, 0.88)
    parts.res.setAttribute('transform', `translate(${-60 * (1 - res)} ${-105 * (1 - res)}) rotate(${-24 * (1 - res)} 260 250)`)
    parts.led.setAttribute('transform', `translate(${70 * (1 - led)} ${-45 * (1 - led)}) rotate(${16 * (1 - led)} 340 190)`)
    ;[['w1', 0.35, 0.55], ['w2', 0.5, 0.76], ['w3', 0.42, 0.66]].forEach(([k, a, b]) => {
      const t = step(v, a, b)
      parts[k].style.strokeDashoffset = 1.1 * (1 - t)
      parts[k].style.opacity = t > 0 ? 1 : 0
    })
    parts.lit.style.opacity = on
    parts.halo.style.opacity = on
  }
  // القياس عند تغيّر الحجم فقط، لا أثناء التمرير. الدائرة تبدأ حين يلتصق قسمها تحت الرأس.
  function measure() {
    const hero = $('#hero')
    start = Math.max(0, hero.offsetTop - $('.top').offsetHeight)
    range = Math.max(1, (hero.offsetHeight - $('.hero-pin').offsetHeight) * 0.85)
    last = -1
    drawHero(window.scrollY)
  }
  const ro = new ResizeObserver(measure)
  ro.observe($('#hero')); ro.observe($('#promo'))
  addEventListener('resize', measure)
  addEventListener('scroll', () => { if (!lenis) drawHero(window.scrollY) }, { passive: true })
  syncLenis()
  measure()

  /* ---------- الإعدادات ---------- */
  const P = window.Prefs
  function fillPrefs() {
    const f = $('#prefs-form'), cur = P.get()
    for (const k of ['theme', 'size', 'motion']) f.elements[k].value = cur[k]
  }
  $('#prefs-form').addEventListener('change', (e) => P.set(e.target.name, e.target.value))
  $('#theme-toggle').addEventListener('click', () => {
    P.set('theme', root.dataset.theme === 'dark' ? 'light' : 'dark')
    toast(root.dataset.theme === 'dark' ? 'الوضع الداكن' : 'الوضع الفاتح')
  })
  P.onChange(() => { syncLenis(); measure(); promo.sync(); fillPrefs() })

  /* ---------- السلة ---------- */
  let cart = {}
  try { cart = JSON.parse(localStorage.getItem('store-cart')) || {} } catch { /* تخزين غير متاح */ }
  for (const id of Object.keys(cart)) {
    const prod = byId(id), n = Math.min(Math.floor(Number(cart[id])) || 0, prod ? prod.stock : 0)
    if (n > 0) cart[id] = n; else delete cart[id]
  }
  const lines = () => Object.entries(cart).map(([id, n]) => ({ prod: byId(id), n }))
  function saveCart() {
    try { localStorage.setItem('store-cart', JSON.stringify(cart)) } catch { /* تخزين غير متاح */ }
    const el = $('[data-count]'), n = String(Object.values(cart).reduce((a, b) => a + b, 0))
    if (saveCart.ready && el.textContent !== n) {
      el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump')
    }
    el.textContent = n
  }
  // تأكيد مرئي على الزر نفسه بعد الإضافة
  function flash(btn) {
    if (!btn || btn.classList.contains('done')) return
    const html = btn.innerHTML
    btn.classList.add('done')
    btn.innerHTML = `${check}أُضيفت`
    setTimeout(() => { if (btn.isConnected) { btn.innerHTML = html; btn.classList.remove('done') } }, 1400)
  }
  let toastTimer
  function toast(msg) {
    const el = $('#toast')
    // النافذة المفتوحة تعلو الصفحة، فتُعرض الرسالة داخلها
    ;(document.querySelector('dialog[open]') || document.body).append(el)
    el.textContent = msg
    el.classList.add('on')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.remove('on'), 2200)
  }
  function add(id, quiet) {
    const prod = byId(id)
    if (!prod) return false
    if ((cart[id] || 0) >= prod.stock) { if (!quiet) toast('هذه كل الكمية المتوفرة'); return false }
    cart[id] = (cart[id] || 0) + 1
    sent = false
    saveCart()
    if (!quiet) toast('أُضيفت إلى السلة')
    return true
  }
  function totals() {
    const sub = lines().reduce((a, { prod, n }) => a + prod.price * n, 0)
    const free = S.freeDeliveryFrom > 0 && sub >= S.freeDeliveryFrom
    const fee = free ? 0 : Number(S.deliveryFee) || 0
    return { sub, fee, total: sub + fee }
  }

  const form = { name: '', phone: '', address: '', notes: '' }
  const FIELDS = [
    ['name', 'الاسم', 'input', 'autocomplete="name"', (v) => v.trim().length >= 2 || 'اكتب اسمك'],
    ['phone', 'رقم الهاتف', 'input', 'type="tel" inputmode="tel" autocomplete="tel" dir="ltr"', (v) => (/^\+?[\d\s-]+$/.test(v.trim()) && v.replace(/\D/g, '').length >= 7 && v.replace(/\D/g, '').length <= 15) || 'اكتب رقم هاتف صحيحًا'],
    ['address', 'المحافظة والعنوان', 'textarea', 'rows="2" autocomplete="street-address"', (v) => v.trim().length >= 4 || 'اكتب المحافظة والمنطقة'],
    ['notes', 'ملاحظات (اختياري)', 'input', '', () => true]
  ]
  const errs = {}
  let sent = false
  const fieldHtml = ([k, label, tag, attrs]) => {
    const e = errs[k], aria = e ? `aria-invalid="true" aria-describedby="e-${k}"` : ''
    const control = tag === 'textarea' ? `<textarea id="f-${k}" name="${k}" ${attrs} ${aria}></textarea>` : `<input id="f-${k}" name="${k}" ${attrs} ${aria}>`
    return `<div class="field" data-field="${k}"><label for="f-${k}">${label}</label>${control}${e ? `<p class="err" id="e-${k}" role="alert">${esc(e)}</p>` : ''}</div>`
  }
  function validate(k) {
    const rule = FIELDS.find((f) => f[0] === k)[4], r = rule(form[k])
    errs[k] = r === true ? '' : r
  }
  // تحديث حقل واحد دون إعادة رسم النموذج، حتى لا يضيع مكان الكتابة
  function showField(k) {
    const box = document.querySelector(`#order [data-field="${k}"]`)
    if (!box) return
    const input = box.querySelector('input, textarea'), old = box.querySelector('.err')
    if (old) old.remove()
    if (errs[k]) {
      input.setAttribute('aria-invalid', 'true')
      input.setAttribute('aria-describedby', `e-${k}`)
      input.insertAdjacentHTML('afterend', `<p class="err" id="e-${k}" role="alert">${esc(errs[k])}</p>`)
    } else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby') }
  }
  function freeHtml(sub) {
    const from = Number(S.freeDeliveryFrom) || 0
    if (from <= 0) return ''
    if (sub >= from) return `<p class="free ok-text">${check}توصيلك مجاني</p>`
    return `<div class="free"><p>أضف ${esc(fmt(from - sub))} لتحصل على توصيل مجاني.</p><i aria-hidden="true"><b style="transform:scaleX(${(sub / from).toFixed(3)})"></b></i></div>`
  }
  function renderCart() {
    const L = lines(), body = $('#cart-body')
    if (!L.length) {
      body.innerHTML = '<p class="empty">سلتك فارغة.</p><button class="btn wide" type="button" data-close>تصفّح المنتجات</button>'
      return
    }
    const t = totals(), num = waNumber()
    body.innerHTML = L.map(({ prod, n }) => `
      <div class="line" style="--c:${esc(catOf(prod).color)}">
        <div class="pic">${art(prod)}</div>
        <div><b>${esc(prod.name)}</b>
          <div class="qty">
            <button type="button" data-q="-1" data-id="${esc(prod.id)}" aria-label="إنقاص الكمية">−</button><span>${n}</span>
            <button type="button" data-q="1" data-id="${esc(prod.id)}" aria-label="زيادة الكمية" ${n >= prod.stock ? 'disabled' : ''}>+</button>
            <button type="button" class="rm" data-q="0" data-id="${esc(prod.id)}">حذف</button>
          </div></div>
        <span class="price">${esc(fmt(prod.price * n))}</span>
      </div>`).join('') + `
      <div class="sums">
        <div><span>المجموع</span><span>${esc(fmt(t.sub))}</span></div>
        <div><span>التوصيل</span><span>${t.fee ? esc(fmt(t.fee)) : 'مجاني'}</span></div>
        ${freeHtml(t.sub)}
        <div class="total"><span>الإجمالي</span><span>${esc(fmt(t.total))}</span></div>
      </div>
      <form class="form" id="order" novalidate>
        ${FIELDS.map(fieldHtml).join('')}
        ${num ? '<p class="trust">الدفع عند الاستلام، ونؤكد طلبك معك عبر واتساب قبل التجهيز.</p>' : ''}
        <button class="btn wide" type="submit">${num ? 'أرسل الطلب عبر واتساب' : 'انسخ نص الطلب'}</button>
        ${num ? '' : '<p class="note">رقم واتساب المتجر غير مضاف بعد. أضفه من صفحة admin.html ليُرسل الطلب مباشرة.</p>'}
        ${sent ? `<div class="ok" role="status" tabindex="-1"><p><b>فُتح واتساب ومعه رسالة طلبك.</b> اضغط «إرسال» هناك لإتمام الطلب.</p>
          <div><button class="link" type="button" data-copy>انسخ نص الطلب</button><button class="link" type="button" data-clear>أفرغ السلة</button></div></div>` : ''}
      </form>`
    const f = $('#order')
    for (const k of Object.keys(form)) f.elements[k].value = form[k]
  }
  function waNumber() { return String(S.whatsapp || '').replace(/\D/g, '').replace(/^00/, '') }
  function orderText() {
    const t = totals()
    return [`طلب جديد من ${S.name}`, '', ...lines().map(({ prod, n }) => `• ${prod.name} × ${n} = ${fmt(prod.price * n)}`), '',
      `التوصيل: ${t.fee ? fmt(t.fee) : 'مجاني'}`, `الإجمالي: ${fmt(t.total)}`, '',
      `الاسم: ${form.name}`, `الهاتف: ${form.phone}`, `العنوان: ${form.address}`, ...(form.notes ? [`ملاحظات: ${form.notes}`] : []), '',
      'السعر النهائي يؤكده المتجر قبل التجهيز.']
      .join('\n')
  }
  async function copyOrder() {
    try { await navigator.clipboard.writeText(orderText()); toast('نُسخ نص الطلب') } catch { toast('تعذّر النسخ في هذا المتصفح') }
  }
  $('#cart').addEventListener('input', (e) => {
    const k = e.target.name
    if (!(k in form)) return
    form[k] = e.target.value
    if (errs[k]) { validate(k); showField(k) } // يختفي الخطأ فور تصحيحه
  })
  $('#cart').addEventListener('focusout', (e) => {
    const k = e.target.name
    if (k in form && form[k]) { validate(k); showField(k) }
  })
  $('#cart').addEventListener('submit', (e) => {
    e.preventDefault()
    FIELDS.forEach(([k]) => { validate(k); showField(k) })
    const bad = FIELDS.find(([k]) => errs[k])
    if (bad) { $(`#f-${bad[0]}`).focus(); return }
    const num = waNumber()
    if (!num) { copyOrder(); return }
    window.open(`https://wa.me/${num}?text=${encodeURIComponent(orderText())}`, '_blank', 'noopener')
    sent = true
    renderCart()
    $('#cart .ok').focus()
  })

  /* ---------- النوافذ ---------- */
  function open(dlg) { if (dlg.open) return; lenis?.stop(); dlg.showModal(); dlg.scrollTop = 0 }
  document.querySelectorAll('dialog').forEach((d) => {
    d.addEventListener('close', () => {
      document.body.append($('#toast'))
      if (!document.querySelector('dialog[open]')) lenis?.start()
      if (d.id === 'item') history.replaceState(null, '', location.pathname + location.search)
    })
    d.addEventListener('mousedown', (e) => {
      if (e.target !== d) return
      const b = d.getBoundingClientRect()
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) d.close()
    })
  })
  function openItem(id) {
    const x = byId(id)
    if (!x) return
    $('#item').innerHTML = `
      <div class="dlg-head"><span class="stock">${esc(catOf(x).name)}</span><button class="x" type="button" data-close>إغلاق</button></div>
      <div class="item-body" style="--c:${esc(catOf(x).color)}">
        <div class="pic">${art(x)}</div>
        <div class="item-info">
          <h2 id="item-title">${esc(x.name)}</h2>
          <p>${esc(x.desc)}</p>
          <dl class="specs">${Object.entries(x.specs || {}).map(([k, v]) => `<dt>${esc(k)}</dt><dd><bdi>${esc(v)}</bdi></dd>`).join('')}</dl>
          ${stock(x)}
          <div class="buy"><span class="price">${esc(fmt(x.price))}</span>${addBtn(x)}</div>
        </div>
      </div>
      ${related(x)}`
    history.replaceState(null, '', `${location.pathname}${location.search}#item/${encodeURIComponent(id)}`)
    open($('#item'))
    $('#item').scrollTop = 0
  }

  // قطع من القسم نفسه، المتوفرة فقط
  function related(x) {
    const list = PRODUCTS.filter((y) => y.cat === x.cat && y.id !== x.id && y.stock > 0).slice(0, 3)
    if (!list.length) return ''
    return `<section class="related" aria-labelledby="rel-title"><h3 id="rel-title">من القسم نفسه</h3><div>${list.map((y) => `
      <button type="button" class="mini" data-item="${esc(y.id)}" style="--c:${esc(catOf(y).color)}">
        <span class="pic">${art(y)}</span><span class="mini-name">${esc(y.name)}</span><span class="price">${esc(fmt(y.price))}</span>
      </button>`).join('')}</div></section>`
  }

  /* ---------- عرض المنتجات ---------- */
  const view = { cat: '', q: '', sort: '' }
  const norm = (t) => String(t).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْ]/g, '')
  const stock = (x) => x.stock <= 0 ? '<p class="stock out">نفدت الكمية</p>' : x.stock <= 5 ? `<p class="stock low">بقي ${x.stock} فقط</p>` : '<p class="stock">متوفر</p>'
  const addBtn = (x) => `<button class="btn" type="button" data-add="${esc(x.id)}" ${x.stock <= 0 ? 'disabled' : ''} aria-label="أضف ${esc(x.name)} إلى السلة">${x.stock <= 0 ? 'غير متوفر' : 'أضف للسلة'}</button>`
  function render() {
    const words = norm(view.q).split(/\s+/).filter(Boolean)
    let list = PRODUCTS.filter((x) => (!view.cat || x.cat === view.cat) && words.every((w) => norm(`${x.name} ${x.desc} ${catOf(x).name} ${Object.values(x.specs || {}).join(' ')}`).includes(w)))
    if (view.sort) list = [...list].sort((a, b) => (view.sort === 'low' ? a.price - b.price : b.price - a.price))
    $('#chips').innerHTML = [{ id: '', name: 'الكل' }, ...CATS].map((k) => `<button type="button" data-cat="${esc(k.id)}" aria-pressed="${k.id === view.cat}">${k.color ? `<i class="dot" style="--c:${esc(k.color)}"></i>` : ''}${esc(k.name)}</button>`).join('')
    $('#result').textContent = `عدد المنتجات: ${list.length}`
    $('#grid').innerHTML = list.map((x) => `
      <article class="card${x.stock <= 0 ? ' is-out' : ''}" style="--c:${esc(catOf(x).color)}">
        <div class="pic">${art(x)}<span class="tag"><i class="dot"></i>${esc(catOf(x).name)}</span></div>
        <div class="card-body">
          <h3><button type="button" data-item="${esc(x.id)}">${esc(x.name)}</button></h3>
          ${stock(x)}
          <div class="buy"><span class="price">${esc(fmt(x.price))}</span>${addBtn(x)}</div>
        </div>
      </article>`).join('') || '<div class="empty"><p>لا توجد قطعة بهذا الاسم.</p><button class="link" type="button" data-reset>عرض كل المنتجات</button></div>'
  }

  /* ---------- الأحداث ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button')
    if (!t) return
    const d = t.dataset
    if ('add' in d) { if (add(d.add, true)) flash(t); else toast('هذه كل الكمية المتوفرة') }
    else if ('item' in d) openItem(d.item)
    else if ('go' in d) { view.cat = d.go; view.q = $('#q2').value = ''; render(); scrollToEl($('#catalog')) }
    else if ('cat' in d) {
      view.cat = d.cat
      render()
      $(`#chips [data-cat="${CSS.escape(d.cat)}"]`).focus({ preventScroll: true })
      // عند التصفية من الشريط المثبّت، ارجع إلى أول النتائج
      const chips = $('#chips'), top = chips.getBoundingClientRect().top
      if (top < $('.top').offsetHeight + 2) scrollToEl($('#result'), -(chips.offsetHeight + $('.top').offsetHeight + 8))
    }
    else if ('copy' in d) copyOrder()
    else if ('clear' in d) { cart = {}; sent = false; saveCart(); renderCart(); $('#cart [data-close]').focus() }
    else if ('reset' in d) { view.cat = view.q = ''; $('#q1').value = $('#q2').value = ''; render() }
    else if ('openCart' in d) { renderCart(); open($('#cart')) }
    else if ('openPrefs' in d) { fillPrefs(); open($('#prefs')) }
    else if ('prefsReset' in d) { P.reset(); toast('عادت الإعدادات الافتراضية') }
    else if ('slide' in d) promo.go(promo.index + Number(d.slide), true)
    else if ('close' in d) t.closest('dialog').close()
    else if ('q' in d) {
      sent = false
      if (d.q === '0') delete cart[d.id]
      else {
        const n = (cart[d.id] || 0) + Number(d.q)
        if (n <= 0) delete cart[d.id]; else cart[d.id] = Math.min(n, byId(d.id).stock)
      }
      saveCart(); renderCart()
      const again = document.querySelector(`#cart [data-id="${CSS.escape(d.id)}"][data-q="${d.q}"]:not(:disabled)`)
      ;(again || $('#cart [data-close]')).focus()
    }
  })
  $('#q2').addEventListener('input', (e) => { view.q = e.target.value; render() })
  $('#sort').addEventListener('change', (e) => { view.sort = e.target.value; render() })
  $('#hero-search').addEventListener('submit', (e) => {
    e.preventDefault()
    view.q = $('#q2').value = $('#q1').value.trim()
    view.cat = ''
    render()
    $('#q1').blur()
    scrollToEl($('#catalog'))
  })

  // زر يضيف قطع الدائرة المعروضة في الواجهة
  const kit = ['breadboard', 'resistors', 'leds', 'jumpers'].map(byId).filter((x) => x && x.stock > 0)
  if (kit.length) {
    $('#add-kit').textContent = `أضف قطع هذه الدائرة بسعر ${fmt(kit.reduce((a, x) => a + x.price, 0))}`
    $('#add-kit').addEventListener('click', () => {
      const n = kit.filter((x) => add(x.id, true)).length
      toast(n ? 'أُضيفت قطع الدائرة إلى السلة' : 'هذه كل الكمية المتوفرة')
    })
  } else $('#add-kit').hidden = true

  $('#popular').innerHTML = CATS.slice(0, 4).map((k) => `<button type="button" data-go="${esc(k.id)}" style="--c:${esc(k.color)}"><i class="dot"></i>${esc(k.name)}</button>`).join('')

  const info = []
  if (waNumber()) info.push(`<li>واتساب: <a href="https://wa.me/${waNumber()}" target="_blank" rel="noopener"><bdi dir="ltr">+${waNumber()}</bdi></a></li>`)
  if (S.phone) info.push(`<li>هاتف: <a href="tel:${esc(S.phone.replace(/[^\d+]/g, ''))}"><bdi dir="ltr">${esc(S.phone)}</bdi></a></li>`)
  if (S.address) info.push(`<li>${esc(S.address)}</li>`)
  $('#contact-info').innerHTML = `<ul>${info.join('') || '<li>أضف معلومات التواصل من صفحة الإدارة.</li>'}</ul>`

  /* ---------- لوحة الإعلانات أعلى الصفحة ---------- */
  const promo = (function () {
    const B = (window.STORE.banners || []).filter((b) => b && (b.title || b.image))
    const box = $('#promo'), track = $('#promo-track')
    const api = { index: 0, go() {}, sync() {} }
    if (!B.length) return api
    const target = (b) => {
      const [kind, id] = String(b.target || '').split(':')
      if (kind === 'item' && byId(id)) return { kind, id, items: [byId(id)] }
      const cat = CATS.find((k) => k.id === id) ? id : ''
      return { kind: 'cat', id: cat, items: PRODUCTS.filter((x) => (!cat || x.cat === cat) && x.stock > 0).slice(0, 3) }
    }
    const T = B.map(target)
    track.innerHTML = B.map((b, i) => {
      const t = T[i], color = /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : (CATS.find((k) => k.id === t.id) || {}).color || '#0a6b4a'
      const from = t.items.length ? Math.min(...t.items.map((x) => x.price)) : 0
      const eyebrow = t.kind === 'cat' && t.id ? `${CATS.find((k) => k.id === t.id).name}${from ? ` · تبدأ من ${fmt(from)}` : ''}` : (from ? fmt(from) : '')
      const text = b.title ? `<div class="slide-text"><span class="folio" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}<h2>${esc(b.title)}</h2>${b.text ? `<p>${esc(b.text)}</p>` : ''}</div>` : ''
      const visual = b.image
        ? `<img class="slide-img" src="${esc(b.image)}" alt="${esc(b.title || b.button || 'عرض')}" ${i ? 'loading="lazy"' : ''}>`
        : `<div class="slide-art" aria-hidden="true">${t.items.map((x, j) => `<div class="pod pod-${j}">${art(x)}</div>`).join('')}</div>`
      return `<article class="slide${b.image ? ' has-img' : ''}${b.image && !b.title ? ' img-only' : ''}" role="group" aria-roledescription="شريحة" aria-label="${i + 1} من ${B.length}" style="--c:${esc(color)}">${visual}${text}</article>`
    }).join('')
    const slides = [...track.children]
    box.hidden = false
    if (B.length < 2) box.querySelector('.promo-nav').hidden = true

    let timer = null, stopped = false, hold = 0
    function go(i, manual) {
      api.index = (i + B.length) % B.length
      track.style.transform = `translateX(${api.index * 100}%)`
      slides.forEach((el, j) => { el.inert = j !== api.index; el.setAttribute('aria-hidden', String(j !== api.index)) })
      $('#promo-count').innerHTML = `<b>${api.index + 1}</b> / ${B.length}`
      const b = B[api.index]
      $('#promo-cta').innerHTML = `${esc(b.button || 'استعرض العرض')}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>`
      if (manual) { stopped = true; schedule(); $('#promo-status').textContent = `العرض ${api.index + 1} من ${B.length}: ${b.title || b.button || ''}` }
    }
    // تشغيل تلقائي كل 6 ثوانٍ: يتوقف عند التمرير فوقه أو التركيز داخله أو التنقل اليدوي أو إيقاف الحركة
    function schedule() {
      clearTimeout(timer)
      if (stopped || hold || calm() || document.hidden || B.length < 2) return
      timer = setTimeout(() => { go(api.index + 1); schedule() }, 6000)
    }
    api.go = go
    api.sync = schedule
    box.addEventListener('pointerenter', () => { hold++; schedule() })
    box.addEventListener('pointerleave', () => { hold = Math.max(0, hold - 1); schedule() })
    box.addEventListener('focusin', () => { hold = 1; schedule() })
    box.addEventListener('focusout', (e) => { if (!box.contains(e.relatedTarget)) { hold = 0; schedule() } })
    document.addEventListener('visibilitychange', schedule)
    // السحب يتبع الإصبع أو الماوس 1:1، ثم يقرر بالمسافة أو بالسرعة.
    // في الواجهة العربية يأتي العرض التالي من اليسار، فالسحب نحو اليمين = التالي.
    let drag = null
    const endDrag = (e) => {
      if (!drag) return
      const d = drag
      drag = null
      track.classList.remove('dragging')
      if (!d.active) return
      const dx = e.clientX - d.x, speed = Math.abs(dx) / Math.max(1, performance.now() - d.t)
      if (Math.abs(dx) > d.w * 0.2 || speed > 0.11) go(api.index + (dx > 0 ? 1 : -1), true)
      else go(api.index, true)
    }
    track.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || B.length < 2) return
      drag = { x: e.clientX, y: e.clientY, t: performance.now(), w: track.clientWidth, active: false, id: e.pointerId }
    })
    track.addEventListener('pointermove', (e) => {
      if (!drag) return
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y
      if (!drag.active) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return } // تمرير عمودي: اتركه للصفحة
        drag.active = true
        track.setPointerCapture(drag.id)
        track.classList.add('dragging')
      }
      track.style.transform = `translateX(calc(${api.index * 100}% + ${dx}px))`
    })
    track.addEventListener('pointerup', endDrag)
    track.addEventListener('pointercancel', () => { if (drag?.active) { drag = null; track.classList.remove('dragging'); go(api.index) } else drag = null })
    track.addEventListener('dragstart', (e) => e.preventDefault())
    box.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') go(api.index + 1, true)
      else if (e.key === 'ArrowRight') go(api.index - 1, true)
    })
    $('#promo-cta').addEventListener('click', () => {
      const t = T[api.index]
      if (t.kind === 'item') return openItem(t.id)
      view.cat = t.id; view.q = $('#q2').value = ''
      render()
      scrollToEl($('#catalog'))
    })
    go(0)
    schedule()
    return api
  })()

  /* ---------- شريط التنقل: كبسولة تنزلق إلى الرابط الذي تشير إليه أو القسم الذي تقرؤه ---------- */
  const navbar = (() => {
    const top = $('#topbar'), links = $('.links'), pill = links.querySelector('.pill')
    const items = [...links.querySelectorAll('a')], menuLinks = [...document.querySelectorAll('#menu-panel a')]
    const menuBtn = $('#menu-btn'), panel = $('#menu-panel')
    let active = 'hero', hovered = null
    function place(a, instant) {
      if (!a) { pill.style.opacity = 0; return }
      if (instant) pill.style.transition = 'none'
      pill.style.opacity = 1
      pill.style.width = `${a.offsetWidth}px`
      pill.style.transform = `translateX(${a.offsetLeft}px)`
      if (instant) { void pill.offsetWidth; pill.style.transition = '' }
    }
    function paint(instant) {
      const show = hovered || active
      items.forEach((a) => {
        a.classList.toggle('on', a.dataset.sec === show)
        if (a.dataset.sec === active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current')
      })
      menuLinks.forEach((a) => a.classList.toggle('on', a.dataset.sec === active))
      place(items.find((a) => a.dataset.sec === show), instant)
    }
    items.forEach((a) => {
      a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = a.dataset.sec; paint() } })
      a.addEventListener('focus', () => { hovered = a.dataset.sec; paint() })
      a.addEventListener('blur', () => { hovered = null; paint() })
      a.addEventListener('click', () => { active = a.dataset.sec; lock = Date.now() + 900; paint() })
    })
    links.addEventListener('pointerleave', () => { hovered = null; paint() })

    // القسم الظاهر في منتصف الشاشة هو الحالي، وأسفل الصفحة يعني «تواصل معنا»
    let lock = 0
    const secs = ['hero', 'catalog', 'how', 'contact'].map((id) => document.getElementById(id)).filter(Boolean)
    function track() {
      top.classList.toggle('scrolled', scrollY > 8)
      if (Date.now() < lock) return
      const mid = innerHeight * 0.4
      let cur = scrollY < 40 ? 'hero' : active
      for (const el of secs) { const r = el.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) cur = el.id }
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = 'contact'
      if (cur !== active) { active = cur; paint() }
    }
    let ticking = false
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; track() }) } }, { passive: true })

    // قائمة الجوال
    function setMenu(open) {
      top.classList.toggle('menu-open', open)
      menuBtn.setAttribute('aria-expanded', String(open))
      menuBtn.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة')
      panel.inert = !open
    }
    menuBtn.addEventListener('click', () => setMenu(!top.classList.contains('menu-open')))
    menuLinks.forEach((a) => a.addEventListener('click', () => { active = a.dataset.sec; lock = Date.now() + 900; paint(); setMenu(false) }))
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && top.classList.contains('menu-open')) { setMenu(false); menuBtn.focus() } })
    document.addEventListener('pointerdown', (e) => { if (top.classList.contains('menu-open') && !top.contains(e.target)) setMenu(false) })
    matchMedia('(min-width: 861px)').addEventListener('change', (e) => { if (e.matches) setMenu(false) })

    addEventListener('resize', () => paint(true))
    document.fonts?.ready.then(() => paint(true))
    paint(true); track()
    return { paint }
  })()

  /* ---------- طريقة الطلب: البطاقات تدخل واحدة بعد الأخرى عند ظهور القسم ---------- */
  {
    const how = $('#how')
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting || e.boundingClientRect.top < 0)) { how.dataset.steps = '1'; io.disconnect() }
    }, { threshold: 0.3 })
    io.observe(how)
  }

  saveCart()
  saveCart.ready = true
  render()
  if (location.hash.startsWith('#item/')) openItem(decodeURIComponent(location.hash.slice(6)))
})()
