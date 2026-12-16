/* سلوك المتجر وصفحة المشاريع الجاهزة. الملف نفسه يعمل في الصفحتين:
   كل جزء يعمل فقط إذا وجد عناصره في الصفحة. */
(function () {
  const { settings: S, categories: CATS, products: PRODUCTS } = window.STORE
  const PROJECTS = Array.isArray(window.STORE.projects) ? window.STORE.projects : (Array.isArray(window.PROJECTS) ? window.PROJECTS : [])
  const { esc, art, fmt } = window.Shop
  const $ = (q) => document.querySelector(q)
  const byId = (id) => PRODUCTS.find((x) => x.id === id)
  const catOf = (x) => CATS.find((k) => k.id === x.cat) || { name: '', color: '#5f6b70' }
  const PAGE = ['projects', 'orders'].includes(document.body.dataset.page) ? document.body.dataset.page : 'store'
  // «المشاريع الجاهزة» تُطفأ بالكامل من الإدارة: تختفي روابطها، وصفحتها تعيد الزائر إلى المتجر
  const SHOW_PROJECTS = S.showProjects !== false
  if (!SHOW_PROJECTS) {
    if (PAGE === 'projects') { location.replace('index.html' + location.search); return }
    document.querySelectorAll('a[href^="projects.html"]').forEach((a) => {
      const wrap = a.parentElement && a.parentElement.tagName === 'P' && a.parentElement.children.length === 1 ? a.parentElement : a
      wrap.hidden = true
    })
  }
  const HOME = PAGE === 'store' ? 'hero' : PAGE

  document.title = PAGE === 'projects' ? `المشاريع الجاهزة | ${S.name}` : PAGE === 'orders' ? `طلباتي | ${S.name}` : `${S.name} | قطع إلكترونية`
  document.querySelectorAll('[data-name]').forEach((el) => { el.textContent = S.name })

  /* ---------- التمرير السلس: Lenis هو المحرك الوحيد (autoRaf)، ويُوقف من الإعدادات ---------- */
  const root = document.documentElement
  const calm = () => root.dataset.motion === 'reduce'
  let lenis = null
  function syncLenis() {
    if (!window.Lenis) return
    if (!calm() && !lenis) {
      lenis = new window.Lenis({ autoRaf: true, anchors: true })
      if (document.querySelector('dialog[open]')) lenis.stop()
    } else if (calm() && lenis) { lenis.destroy(); lenis = null }
  }
  const scrollToEl = (el, offset = 0) => {
    // بعد تغيّر طول الصفحة (تصفية المنتجات) يجب أن يعيد Lenis القياس قبل الانتقال
    if (lenis) { lenis.resize(); lenis.scrollTo(el, { offset }) }
    else scrollTo({ top: el.getBoundingClientRect().top + scrollY + offset })
  }
  const check = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  syncLenis()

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
  P.onChange(() => { syncLenis(); promo.sync(); circuit.sync(); fillPrefs() })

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
    toastTimer = setTimeout(() => el.classList.remove('on'), Math.max(2200, msg.length * 60))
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
    const fee = Number(S.deliveryFee) || 0
    return { sub, fee, total: sub + fee }
  }

  const CO = Object.assign({
    nameLabel: 'الاسم', phoneLabel: 'رقم الهاتف', addressLabel: 'المحافظة والعنوان', notesLabel: 'ملاحظات (اختياري)',
    trust: 'الدفع عند الاستلام، ونؤكد طلبك معك عبر واتساب قبل التجهيز.',
    sendButton: 'أرسل الطلب عبر واتساب', copyButton: 'أتمم الطلب',
    sentMessage: 'فُتح واتساب ومعه رسالة طلبك. اضغط «إرسال» هناك، وتجد طلبك دائمًا في صفحة «طلباتي».'
  }, Object.fromEntries(Object.entries(window.STORE.checkout || {}).filter(([, v]) => typeof v === 'string' && v.trim())))
  // بيانات الزبون تُحفظ على جهازه، فلا يكتبها كل مرة
  const form = { name: '', phone: '', address: '', notes: '' }
  try { const saved = JSON.parse(localStorage.getItem('customer')) || {}; for (const k of ['name', 'phone', 'address']) if (typeof saved[k] === 'string') form[k] = saved[k] } catch { /* تخزين غير متاح */ }
  const rememberCustomer = () => { try { localStorage.setItem('customer', JSON.stringify({ name: form.name.trim(), phone: form.phone.trim(), address: form.address.trim() })) } catch { /* تخزين غير متاح */ } }
  const FIELDS = [
    ['name', CO.nameLabel, 'input', 'autocomplete="name"', (v) => v.trim().length >= 2 || 'اكتب اسمك'],
    ['phone', CO.phoneLabel, 'input', 'type="tel" inputmode="tel" autocomplete="tel" dir="ltr"', (v) => (/^\+?[\d\s-]+$/.test(v.trim()) && v.replace(/\D/g, '').length >= 7 && v.replace(/\D/g, '').length <= 15) || 'اكتب رقم هاتف صحيحًا'],
    ['address', CO.addressLabel, 'textarea', 'rows="2" autocomplete="street-address"', (v) => v.trim().length >= 4 || 'اكتب المحافظة والمنطقة'],
    ['notes', CO.notesLabel, 'input', '', () => true]
  ]
  const errs = {}
  let sent = false
  const fieldHtml = ([k, label, tag, attrs]) => {
    const e = errs[k], aria = e ? `aria-invalid="true" aria-describedby="e-${k}"` : ''
    const control = tag === 'textarea' ? `<textarea id="f-${k}" name="${k}" ${attrs} ${aria}></textarea>` : `<input id="f-${k}" name="${k}" ${attrs} ${aria}>`
    return `<div class="field" data-field="${k}"><label for="f-${k}">${esc(label)}</label>${control}${e ? `<p class="err" id="e-${k}" role="alert">${esc(e)}</p>` : ''}</div>`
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
  function renderCart() {
    const L = lines(), body = $('#cart-body')
    if (!L.length) {
      body.innerHTML = sent
        ? `<div class="ok" role="status" tabindex="-1"><p><b>${check}تم إتمام الطلب</b></p><p>${esc(waNumber() ? CO.sentMessage : 'نُسخ نص طلبك. تجده دائمًا في صفحة «طلباتي».')}</p>
            <div><a class="link" href="orders.html">طلباتي</a><button class="link" type="button" data-close>متابعة التسوّق</button></div></div>`
        : '<p class="empty">سلتك فارغة.</p><button class="btn wide" type="button" data-close>تصفّح المنتجات</button><p class="hint" style="text-align:center;margin-top:10px"><a href="orders.html">طلباتي السابقة</a></p>'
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
        <div class="total"><span>الإجمالي</span><span>${esc(fmt(t.total))}</span></div>
      </div>
      <form class="form" id="order" novalidate>
        ${FIELDS.map(fieldHtml).join('')}
        ${CO.trust ? `<p class="trust">${esc(CO.trust)}</p>` : ''}
        <button class="btn wide" type="submit">${esc(num ? CO.sendButton : CO.copyButton)}</button>
      </form>`
    const f = $('#order')
    for (const k of Object.keys(form)) f.elements[k].value = form[k]
  }
  function waNumber() { return String(S.whatsapp || '').replace(/\D/g, '').replace(/^00/, '') }
  // الطلب الحالي كسجل يُحفظ في «طلباتي»
  function currentOrder() {
    const t = totals()
    return { id: Date.now().toString(36), date: new Date().toISOString(), items: lines().map(({ prod, n }) => ({ id: prod.id, name: prod.name, price: prod.price, n })), fee: t.fee, total: t.total, name: form.name.trim(), phone: form.phone.trim(), address: form.address.trim(), notes: form.notes.trim() }
  }
  function orderText(o = currentOrder()) {
    return [`طلب جديد من ${S.name}`, '', ...o.items.map((x) => `• ${x.name} × ${x.n} = ${fmt(x.price * x.n)}`), '',
      `التوصيل: ${o.fee ? fmt(o.fee) : 'مجاني'}`, `الإجمالي: ${fmt(o.total)}`, '',
      `الاسم: ${o.name}`, `الهاتف: ${o.phone}`, `العنوان: ${o.address}`, ...(o.notes ? [`ملاحظات: ${o.notes}`] : []), '',
      'السعر النهائي يؤكده المتجر قبل التجهيز.']
      .join('\n')
  }
  const readOrders = () => { try { const a = JSON.parse(localStorage.getItem('orders')); return Array.isArray(a) ? a : [] } catch { return [] } }
  const writeOrders = (a) => { try { localStorage.setItem('orders', JSON.stringify(a.slice(0, 50))) } catch { /* تخزين غير متاح */ } }
  async function copyOrder(o) {
    try { await navigator.clipboard.writeText(orderText(o)); toast('نُسخ نص الطلب'); return true } catch { toast('تعذّر النسخ في هذا المتصفح'); return false }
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
    rememberCustomer()
    const num = waNumber(), order = currentOrder()
    writeOrders([order, ...readOrders()])
    if (num) window.open(`https://wa.me/${num}?text=${encodeURIComponent(orderText(order))}`, '_blank', 'noopener')
    else navigator.clipboard?.writeText(orderText(order)).catch(() => {})
    cart = {}; saveCart()
    sent = true
    renderCart()
    toast('تم إتمام الطلب')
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
          ${usedIn(x)}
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

  /* ---------- المشاريع الجاهزة: البيانات المشتركة ---------- */
  const LEVELS = { 1: 'مبتدئ', 2: 'متوسط', 3: 'متقدم' }
  const lvl = (p) => (LEVELS[p.level] ? p.level : 1)
  const projHref = (p) => `projects.html#p-${encodeURIComponent(p.id)}`
  const kitLines = (p) => (p.materials || []).map((m) => ({ m, prod: byId(m.id), qty: Math.max(1, Math.floor(Number(m.qty)) || 1) }))
  const kitTotal = (p) => kitLines(p).filter(({ prod }) => prod && prod.stock > 0).reduce((a, { prod, qty }) => a + prod.price * qty, 0)
  // القطع التي يملكها الزائر في كل مشروع، محفوظة على جهازه
  let have = {}
  try { have = JSON.parse(localStorage.getItem('have-parts')) || {} } catch { /* تخزين غير متاح */ }
  const hasPart = (pid, id) => (have[pid] || []).includes(id)
  function toggleHave(pid, id) {
    const list = new Set(have[pid] || [])
    if (list.has(id)) list.delete(id); else list.add(id)
    have[pid] = [...list]
    if (!have[pid].length) delete have[pid]
    try { localStorage.setItem('have-parts', JSON.stringify(have)) } catch { /* تخزين غير متاح */ }
  }
  const needTotal = (p) => kitLines(p).filter(({ prod }) => prod && prod.stock > 0 && !hasPart(p.id, prod.id)).reduce((a, { prod, qty }) => a + prod.price * qty, 0)
  const kitMissing = (p) => kitLines(p).some(({ prod }) => !prod || prod.stock <= 0)
  // «٣ مواد»، «١١ مادة»: صيغة العدد بالعربية
  const partsLabel = (n) => n === 1 ? 'مادة واحدة' : n === 2 ? 'مادتان' : n <= 10 ? `${n} مواد` : `${n} مادة`
  const mainArt = (p) => { const x = byId((p.show && p.show[0]) || (p.materials && p.materials[0] && p.materials[0].id)); return x ? art(x) : '' }

  // في نافذة المنتج: المشاريع التي تستخدم هذه القطعة
  function usedIn(x) {
    const list = SHOW_PROJECTS ? PROJECTS.filter((p) => (p.materials || []).some((m) => m.id === x.id)) : []
    if (!list.length) return ''
    return `<div class="used-in"><p>يُستخدم في المشاريع الجاهزة:</p><ul>${list.map((p) => `<li><a href="${PAGE === 'projects' ? `#p-${encodeURIComponent(p.id)}` : projHref(p)}" data-proj-link>${esc(p.title)}</a></li>`).join('')}</ul></div>`
  }

  function addKit(id, btn) {
    const p = PROJECTS.find((x) => x.id === id)
    if (!p) return
    let added = 0
    const missing = []
    const lines = kitLines(p).filter(({ prod }) => !prod || !hasPart(p.id, prod.id))
    if (!lines.length) return toast('عندك كل مواد هذا المشروع')
    for (const { m, prod, qty } of lines) {
      if (!prod || prod.stock <= 0) { missing.push(prod ? prod.name : (m.use || m.id)); continue }
      let k = 0
      while (k < qty && add(prod.id, true)) k++
      added += k
      if (k < qty) missing.push(prod.name)
    }
    if (added) flash(btn)
    if (added && !missing.length) toast(`أُضيفت مواد «${p.title}» إلى السلة`)
    else if (added) toast(`أُضيفت المواد المتوفرة. لم تُضف: ${missing.join('، ')}`)
    else toast('هذه المواد غير متوفرة الآن أو في سلتك بكل الكمية المتوفرة')
  }

  /* ---------- عرض المنتجات (صفحة المتجر) ---------- */
  const view = { cat: '', q: '', sort: '' }
  const norm = (t) => String(t).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْ]/g, '')
  const stock = (x) => x.stock <= 0 ? '<p class="stock out">نفدت الكمية</p>' : x.stock <= 5 ? `<p class="stock low">بقي ${x.stock} فقط</p>` : '<p class="stock">متوفر</p>'
  const addBtn = (x) => `<button class="btn" type="button" data-add="${esc(x.id)}" ${x.stock <= 0 ? 'disabled' : ''} aria-label="أضف ${esc(x.name)} إلى السلة">${x.stock <= 0 ? 'غير متوفر' : 'أضف للسلة'}</button>`
  function render() {
    if (!$('#grid')) return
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
    // رابط مشروع من داخل نافذة المنتج: أغلق النافذة أولًا
    const link = e.target.closest('a[data-proj-link]')
    if (link) { link.closest('dialog')?.close(); return }
    const t = e.target.closest('button')
    if (!t) return
    const d = t.dataset
    if ('add' in d) { if (add(d.add, true)) flash(t); else toast('هذه كل الكمية المتوفرة') }
    else if ('kit' in d) addKit(d.kit, t)
    else if ('have' in d) {
      const p = PROJECTS.find((x) => x.id === d.have); if (!p) return
      toggleHave(p.id, d.part)
      const box = $(`#p-${CSS.escape(p.id)}`)
      box.querySelector('.mats').outerHTML = matsHtml(p)
      box.querySelector('.p-buy').outerHTML = buyHtml(p)
      box.querySelector(`[data-have][data-part="${CSS.escape(d.part)}"]`)?.focus()
      box.querySelector('.p-buy .price')?.classList.add('tick')
    }
    else if ('replay' in d) circuit.play()
    else if ('item' in d) openItem(d.item)
    else if ('go' in d) { view.cat = d.go; view.q = $('#q2').value = ''; render(); scrollToEl($('#catalog')) }
    else if ('cat' in d) {
      view.cat = d.cat
      render()
      $(`#chips [data-cat="${CSS.escape(d.cat)}"]`).focus({ preventScroll: true })
      // عند التصفية من أسفل القائمة، ارجع إلى أول النتائج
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
      const row = t.closest('.line')
      const removing = d.q === '0' || (d.q === '-1' && (cart[d.id] || 0) <= 1)
      if (removing && row && !calm() && !row.classList.contains('leaving')) {
        row.classList.add('leaving')
        setTimeout(() => t.click(), 180)
        return
      }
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

  if ($('#grid')) {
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
    $('#popular').innerHTML = CATS.slice(0, 4).map((k) => `<button type="button" data-go="${esc(k.id)}" style="--c:${esc(k.color)}"><i class="dot"></i>${esc(k.name)}</button>`).join('')
  }

  /* ---------- بطاقة «المشاريع الجاهزة» في واجهة المتجر ---------- */
  if ($('#teaser') && PROJECTS.length && SHOW_PROJECTS) {
    $('#teaser-list').innerHTML = PROJECTS.slice(0, 3).map((p) => `
      <li><a href="${projHref(p)}">
        <span class="pic">${mainArt(p)}</span>
        <span class="t-text"><b>${esc(p.title)}</b><small>${LEVELS[lvl(p)]} · ${partsLabel(kitLines(p).length)}</small></span>
        <span class="price">${esc(fmt(kitTotal(p)))}</span>
      </a></li>`).join('')
    $('#teaser-all').textContent = `كل المشاريع الجاهزة (${PROJECTS.length})`
    $('#teaser').hidden = false
  }

  /* ---------- صفحة المشاريع الجاهزة ---------- */
  function matsHtml(p) {
    return `<ul class="mats">${kitLines(p).map(({ m, prod, qty }) => {
      if (!prod) return `<li class="mat is-gone"><span class="pic"></span><span class="mat-text"><b>${esc(m.use || m.id)}</b><small class="out">لم تعد في المتجر</small></span><span class="mat-end"><span class="mat-qty" dir="ltr">×${qty}</span></span></li>`
      const out = prod.stock <= 0, mine = hasPart(p.id, prod.id)
      return `<li class="mat${out ? ' is-out' : ''}${mine ? ' is-have' : ''}" style="--c:${esc(catOf(prod).color)}">
        <span class="pic">${art(prod)}</span>
        <span class="mat-text"><button type="button" data-item="${esc(prod.id)}">${esc(prod.name)}</button>${m.use ? `<small>${esc(m.use)}</small>` : ''}${out ? '<small class="out">نفدت الكمية حاليًا</small>' : ''}</span>
        <span class="mat-end"><span class="mat-qty" dir="ltr" aria-label="الكمية ${qty}">×${qty}</span><span class="price">${esc(fmt(prod.price * qty))}</span>
          <button type="button" class="have" data-have="${esc(p.id)}" data-part="${esc(prod.id)}" aria-pressed="${mine}" aria-label="عندي ${esc(prod.name)}">${check}عندي</button></span>
      </li>`
    }).join('')}</ul>`
  }
  function buyHtml(p) {
    const owned = kitLines(p).filter(({ prod }) => prod && hasPart(p.id, prod.id)).length, n = kitLines(p).length
    const total = needTotal(p), short = kitMissing(p)
    const label = owned ? 'تحتاج تشتري' : short ? 'مجموع المواد المتوفرة' : 'مجموع المواد'
    return `<div class="p-buy" data-buy="${esc(p.id)}">
            <p><span>${label}${owned ? ` <small>(عندك ${owned} من ${n})</small>` : ''}</span><span class="price">${esc(fmt(total))}</span></p>
            <button class="btn" type="button" data-kit="${esc(p.id)}" ${total ? '' : 'disabled'}>${owned ? 'أضف ما ينقصك للسلة' : 'أضف كل المواد للسلة'}</button>
          </div>`
  }
  function projectHtml(p) {
    const n = kitLines(p).length
    const visual = p.featured
      ? '<div class="p-visual board" data-circuit><button class="link replay" type="button" data-replay>شغّل الدائرة من جديد</button></div>'
      : `<div class="p-visual collage" aria-hidden="true">${(p.show || kitLines(p).map(({ m }) => m.id)).map(byId).filter(Boolean).slice(0, 3).map((x) => `<span class="tile" style="--c:${esc(catOf(x).color)}">${art(x)}</span>`).join('')}</div>`
    return `
      <article class="project${p.featured ? ' is-featured' : ''}" id="p-${esc(p.id)}" aria-labelledby="t-${esc(p.id)}">
        ${visual}
        <div class="p-body">
          <p class="p-meta"><span class="lvl lvl-${lvl(p)}">${LEVELS[lvl(p)]}</span><span>${esc(p.time || '')}</span><span>${partsLabel(n)}</span></p>
          <h2 id="t-${esc(p.id)}">${esc(p.title)}</h2>
          <p class="p-desc">${esc(p.desc || '')}</p>
          <h3 class="mats-title">المواد المستخدمة</h3>
          ${matsHtml(p)}
          ${(p.extras || []).length ? `<div class="extras"><p>تحتاج أيضًا (غير متوفرة في المتجر):</p><ul>${p.extras.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
          ${buyHtml(p)}
        </div>
      </article>`
  }
  if ($('#p-list')) {
    $('#p-list').innerHTML = PROJECTS.map(projectHtml).join('') || '<p class="empty">لا توجد مشاريع بعد.</p>'
    $('#p-jump').innerHTML = PROJECTS.map((p) => `<a href="#p-${esc(p.id)}"><b>${esc(p.title)}</b><small>${LEVELS[lvl(p)]} · <span class="price">${esc(fmt(kitTotal(p)))}</span></small></a>`).join('')
    const slot = $('[data-circuit]'), tpl = $('#circuit-tpl')
    if (slot && tpl) slot.prepend(tpl.content.cloneNode(true))

    // شريط المشاريع يبرز المشروع الذي تقرؤه الآن
    const jump = $('#p-jump')
    const spy = new IntersectionObserver((es) => {
      const hit = es.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (!hit) return
      jump.querySelectorAll('a').forEach((a) => {
        const on = a.getAttribute('href') === `#${hit.target.id}`
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current')
        if (on) {
          // حرّك الشريط وحده، لا الصفحة
          const left = a.offsetLeft - (jump.clientWidth - a.offsetWidth) / 2
          jump.scrollTo({ left, behavior: calm() ? 'auto' : 'smooth' })
        }
      })
    }, { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.25, 0.5] })
    document.querySelectorAll('#p-list .project').forEach((el) => spy.observe(el))
  }

  /* ---------- صورة الدائرة: تكتمل حين تظهر (الأسلاك تُرسم، المقاومة والليد ينزلان، الليد يضيء) ---------- */
  const circuit = (function () {
    const svg = $('[data-circuit] svg')
    const api = { play() {}, sync() {} }
    if (!svg) return api
    const q = (id) => svg.querySelector(`#${id}`)
    const parts = { res: q('h-res'), led: q('h-led'), lit: q('h-lit'), halo: q('h-halo'), w1: q('h-w1'), w2: q('h-w2'), w3: q('h-w3') }
    const step = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return 1 - (1 - t) ** 3 }
    function draw(v) {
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
    let raf = 0, seen = false
    function play() {
      cancelAnimationFrame(raf)
      if (calm()) { draw(1); return }
      const t0 = performance.now(), dur = 2400
      const tick = (now) => { const v = Math.min(1, (now - t0) / dur); draw(v); if (v < 1) raf = requestAnimationFrame(tick) }
      draw(0)
      raf = requestAnimationFrame(tick)
    }
    draw(calm() ? 1 : 0)
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { seen = true; io.disconnect(); play() }
    }, { threshold: 0.35 })
    io.observe(svg)
    api.play = play
    // إيقاف الحركة من الإعدادات يُظهر الدائرة مكتملة فورًا
    api.sync = () => { if (calm()) { cancelAnimationFrame(raf); draw(1) } else if (!seen) draw(0) }
    return api
  })()

  /* ---------- معلومات التواصل ---------- */
  const info = []
  if (waNumber()) info.push(`<li>واتساب: <a href="https://wa.me/${waNumber()}" target="_blank" rel="noopener"><bdi dir="ltr">+${waNumber()}</bdi></a></li>`)
  if (S.phone) info.push(`<li>هاتف: <a href="tel:${esc(S.phone.replace(/[^\d+]/g, ''))}"><bdi dir="ltr">${esc(S.phone)}</bdi></a></li>`)
  if (S.address) info.push(`<li>${esc(S.address)}</li>`)
  $('#contact-info').innerHTML = `<ul>${info.join('') || '<li>أضف معلومات التواصل من صفحة الإدارة.</li>'}</ul>`

  /* ---------- لوحة الإعلانات أعلى صفحة المتجر ---------- */
  const promo = (function () {
    const B = (window.STORE.banners || []).filter((b) => b && (b.title || b.image))
    const box = $('#promo'), track = $('#promo-track')
    const api = { index: 0, go() {}, sync() {} }
    if (!box || !B.length) return api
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

  /* ---------- صفحة «طلباتي»: الطلبات السابقة المحفوظة على جهاز الزبون ---------- */
  function drawOrders() {
    const box = $('#o-list'); if (!box) return
    const list = readOrders(), num = waNumber()
    const when = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('ar-IQ-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) }
    box.innerHTML = list.length ? list.map((o) => `
      <article class="order" data-order="${esc(o.id)}">
        <header class="o-head"><div><b>${esc(when(o.date))}</b><small>${o.items.reduce((a, x) => a + x.n, 0)} قطعة</small></div><span class="price">${esc(fmt(o.total))}</span></header>
        <ul class="o-items">${o.items.map((x) => { const prod = byId(x.id); return `<li><span class="pic">${prod ? art(prod) : ''}</span><span>${esc(x.name)} <small dir="ltr">×${x.n}</small></span><span class="price">${esc(fmt(x.price * x.n))}</span></li>` }).join('')}</ul>
        <p class="o-meta">التوصيل: ${o.fee ? esc(fmt(o.fee)) : 'مجاني'} · ${esc(o.name)} · ${esc(o.address)}</p>
        <div class="o-actions">
          <button class="btn" type="button" data-reorder="${esc(o.id)}">اطلبه مرة ثانية</button>
          ${num ? `<button class="btn ghost" type="button" data-resend="${esc(o.id)}">أعد إرساله عبر واتساب</button>` : ''}
          <button class="link" type="button" data-ocopy="${esc(o.id)}">انسخ النص</button>
          <button class="link del" type="button" data-odel="${esc(o.id)}">احذف</button>
        </div>
      </article>`).join('')
      : '<div class="o-empty"><p>لا توجد طلبات بعد.</p><a class="btn" href="index.html#catalog">تصفّح المنتجات</a></div>'
  }
  if ($('#o-list')) {
    drawOrders()
    $('#o-list').addEventListener('click', (e) => {
      const t = e.target.closest('button'); if (!t) return
      const d = t.dataset, id = d.reorder || d.resend || d.ocopy || d.odel
      const o = readOrders().find((x) => x.id === id); if (!o) return
      if (d.reorder) {
        let added = 0; const missing = []
        for (const x of o.items) { let k = 0; while (k < x.n && add(x.id, true)) k++; added += k; if (k < x.n) missing.push(x.name) }
        if (!added) return toast('هذه القطع غير متوفرة الآن')
        renderCart(); open($('#cart'))
        if (missing.length) toast(`لم تُضف كل الكمية من: ${missing.join('، ')}`)
      } else if (d.resend) window.open(`https://wa.me/${waNumber()}?text=${encodeURIComponent(orderText(o))}`, '_blank', 'noopener')
      else if (d.ocopy) copyOrder(o)
      else if (d.odel && confirm('حذف هذا الطلب من جهازك؟')) { writeOrders(readOrders().filter((x) => x.id !== id)); drawOrders(); toast('حُذف الطلب') }
    })
  }

  /* ---------- شريط التنقل: كبسولة تنزلق إلى الرابط الذي تشير إليه أو القسم الذي تقرؤه ---------- */
  ;(() => {
    const top = $('#topbar'), links = $('.links'), pill = links.querySelector('.pill')
    const items = [...links.querySelectorAll('a')], menuLinks = [...document.querySelectorAll('#menu-panel a')]
    const menuBtn = $('#menu-btn'), panel = $('#menu-panel')
    let active = HOME, hovered = null, lock = 0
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
        if (a.dataset.sec === active) a.setAttribute('aria-current', PAGE !== 'store' && active === PAGE ? 'page' : 'true'); else a.removeAttribute('aria-current')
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
    const secs = ['hero', 'catalog', 'how', 'projects', 'orders', 'contact'].map((id) => document.getElementById(id)).filter(Boolean)
    function track() {
      top.classList.toggle('scrolled', scrollY > 8)
      if (Date.now() < lock) return
      const mid = innerHeight * 0.4
      let cur = scrollY < 40 ? HOME : active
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
  })()

  /* ---------- طريقة الطلب: البطاقات تدخل واحدة بعد الأخرى عند ظهور القسم ---------- */
  /* ---------- قسم «طريقة الطلب»: محتواه من store.js ويُعدَّل من admin.html ---------- */
  const HOW = window.STORE.how
  if ($('#how') && HOW) {
    const safeHref = (h) => (/^(#[\w-]*|projects\.html(#[\w-]*)?)$/.test(h || '') && (SHOW_PROJECTS || !/^projects/.test(h)) ? h : '#catalog')
    const steps = (HOW.steps || []).filter((x) => x && (x.title || x.text))
    let d = 0.65
    const badge = (b) => { const html = `<span class="badge${b.green ? ' ok-b' : ''}" data-pop style="--d:${d.toFixed(2)}s">${esc(b.text)}</span>`; d += 0.3; return html }
    $('#how .how-inner').innerHTML = `
        <div class="how-intro">
          ${HOW.kicker ? `<p class="kicker on-bench">${esc(HOW.kicker)}</p>` : ''}
          <h2 id="how-title">${esc(HOW.title || 'طريقة الطلب')}</h2>
          ${HOW.lead ? `<p class="how-lead">${esc(HOW.lead)}</p>` : ''}
          ${HOW.button || HOW.note ? `<div class="how-cta">
            ${HOW.button ? `<a class="btn" href="${esc(safeHref(HOW.target))}">${esc(HOW.button)}</a>` : ''}
            ${HOW.note ? `<p>${esc(HOW.note)}</p>` : ''}
          </div>` : ''}
        </div>
        <ol class="how-steps">${steps.map((x, i) => {
          const bs = (x.badges || []).filter((b) => b && b.text)
          const tags = bs.length > 1
            ? `<span class="trail">${bs.map((b, j) => (j ? `<span class="arr" data-pop style="--d:${(d - 0.05).toFixed(2)}s" aria-hidden="true">←</span>` : '') + badge(b)).join('')}</span>`
            : bs.map(badge).join('')
          return `
          <li class="step" style="--i:${i}">
            <span class="num">${String(i + 1).padStart(2, '0')}</span>
            <div class="step-body">
              <div class="step-head"><h3>${esc(x.title || '')}</h3>${tags}</div>
              ${x.text ? `<p>${esc(x.text)}</p>` : ''}
            </div>
          </li>`
        }).join('')}</ol>`
  }

  if ($('#how')) {
    const how = $('#how')
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting || e.boundingClientRect.top < 0)) { how.dataset.steps = '1'; io.disconnect() }
    }, { threshold: 0.3 })
    io.observe(how)
  }

  /* ---------- وضع المعاينة: الروابط بين الصفحتين تحتفظ بـ ?preview ---------- */
  if (new URLSearchParams(location.search).has('preview')) {
    document.querySelectorAll('a[href^="index.html"], a[href^="projects.html"], a[href^="orders.html"]').forEach((a) => {
      const [path, hash] = a.getAttribute('href').split('#')
      a.setAttribute('href', `${path}?preview${hash ? `#${hash}` : ''}`)
    })
  }

  /* ---------- السلة على الجوال: اسحبها بإصبعك لتُغلق ---------- */
  ;(function () {
    const c = $('#cart'); if (!c) return
    let x0 = 0, y0 = 0, t0 = 0, dx = 0, axis = null, down = false
    c.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' || e.target.closest('input, textarea, select, button, a')) return
      x0 = e.clientX; y0 = e.clientY; t0 = performance.now(); dx = 0; axis = null; down = true
    })
    c.addEventListener('pointermove', (e) => {
      if (!down) return
      const mx = e.clientX - x0, my = e.clientY - y0
      if (!axis) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return
        axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y'
        if (axis === 'x') { try { c.setPointerCapture(e.pointerId) } catch { /* لمسة غير حقيقية */ } c.style.transition = 'none' }
      }
      if (axis !== 'x') return
      // السلة تنفتح من اليسار، فالسحب لليسار يغلقها. لليمين مقاومة خفيفة فقط
      dx = mx < 0 ? mx : mx * 0.15
      c.style.transform = `translateX(${dx}px)`
    })
    function end() {
      if (!down) return
      down = false
      if (axis !== 'x') return
      const speed = Math.abs(dx) / Math.max(1, performance.now() - t0)
      c.style.transition = ''
      if (dx < -c.offsetWidth * 0.3 || (dx < -20 && speed > 0.11)) {
        c.style.transition = 'transform 200ms var(--ease-out), opacity 200ms var(--ease-out)'
        c.style.transform = 'translateX(-100%)'
        c.close()
      } else c.style.transform = ''
    }
    c.addEventListener('pointerup', end)
    c.addEventListener('pointercancel', end)
    c.addEventListener('close', () => setTimeout(() => { c.style.transform = ''; c.style.transition = '' }, 220))
  })()

  saveCart()
  saveCart.ready = true
  render()
  if (location.hash.startsWith('#item/')) openItem(decodeURIComponent(location.hash.slice(6)))
  // رابط مشروع من صفحة المتجر: الانتقال إليه بعد رسم المشاريع
  else if (location.hash.startsWith('#p-')) { const el = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el) requestAnimationFrame(() => scrollToEl(el, -($('.top').offsetHeight + 12))) }
})()
