/* إعدادات الزائر: المظهر وحجم الخط والحركة.
   يُحمَّل في <head> قبل الرسم حتى لا تومض الصفحة باللون الأبيض في الوضع الداكن. */
(function () {
  const KEY = 'store-prefs'
  const ALLOWED = { theme: ['auto', 'light', 'dark'], size: ['md', 'lg', 'xl'], motion: ['auto', 'full', 'reduce'] }
  const DEFAULTS = { theme: 'auto', size: 'md', motion: 'auto' }
  const root = document.documentElement
  const darkQ = matchMedia('(prefers-color-scheme: dark)')
  const calmQ = matchMedia('(prefers-reduced-motion: reduce)')
  const listeners = []

  function read() {
    let saved = {}
    try { saved = JSON.parse(localStorage.getItem(KEY)) || {} } catch { /* تخزين غير متاح */ }
    const out = { ...DEFAULTS }
    for (const k of Object.keys(ALLOWED)) if (ALLOWED[k].includes(saved[k])) out[k] = saved[k]
    return out
  }
  let prefs = read()

  function apply() {
    const theme = prefs.theme === 'auto' ? (darkQ.matches ? 'dark' : 'light') : prefs.theme
    root.dataset.theme = theme
    root.dataset.motion = prefs.motion === 'auto' ? (calmQ.matches ? 'reduce' : 'full') : prefs.motion
    root.dataset.size = prefs.size
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.content = theme === 'dark' ? '#0e1013' : '#f4f2ec'
    listeners.forEach((f) => f(root.dataset))
  }

  function set(k, v) {
    if (!ALLOWED[k] || !ALLOWED[k].includes(v)) return
    prefs = { ...prefs, [k]: v }
    try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* تخزين غير متاح */ }
    // انتقال لوني قصير عند تبديل المظهر فقط
    if (k === 'theme' && root.dataset.motion !== 'reduce') {
      root.classList.add('theming')
      setTimeout(() => root.classList.remove('theming'), 260)
    }
    apply()
  }

  function reset() {
    prefs = { ...DEFAULTS }
    try { localStorage.removeItem(KEY) } catch { /* تخزين غير متاح */ }
    apply()
  }

  // «حسب الجهاز» يتبع تغيير إعدادات النظام دون إعادة تحميل
  darkQ.addEventListener('change', () => { if (prefs.theme === 'auto') apply() })
  calmQ.addEventListener('change', () => { if (prefs.motion === 'auto') apply() })

  apply()
  window.Prefs = { get: () => ({ ...prefs }), set, reset, onChange: (f) => listeners.push(f) }
})()
