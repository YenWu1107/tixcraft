// Week 10＋11｜UITracker：網頁操作行為偵測，Week 11 起同步上傳到 Django → Neon
//
// 一次操作 → 事件監聽器 → UITracker.track() → sessionStorage
// - 預設停用，按「開始測試」才記錄（控制面板在 TrackerPanel.jsx）
// - 事件先存在同一分頁的 sessionStorage，再由 sendEvent() 上傳到 Django API（/api/ui-events/）→ Neon
// - data 只保留白名單欄位；不存搜尋原文、Email、密碼、信用卡
// - 儲存失敗（無痕模式、容量滿）不可影響原網站

const KEY_ENABLED = 'week10_tracker_enabled'
const KEY_EVENTS = 'week10_tracker_events'
const KEY_SESSION = 'week10_tracker_session'
const KEY_SEQ = 'week10_tracker_seq'
const UI_VERSION = 'tixcraft-w11-v1'
const TEST_PHASE = 'week11'

// 投影片 24：只保留白名單中的欄位（本站新增了購票流程用到的欄位）
const ALLOWED_FIELDS = [
  'result_count', 'keyword_length',
  'selected_category', 'selected_date', 'selected_region', 'selected_sort', 'buyable_only',
  'selected_chart', // 3D 視角（本站沒有統計圖表，視角切換是「同一份資料換呈現方式」）
  'selected_zone', 'qty', 'selected_seat_mode', 'available_only',
  'visible_ms', 'reason',
]

// ---- Week 11：把事件傳到 Django API ----
// 注意：/api/events/ 在本站已是「活動列表」，所以操作紀錄用 /api/ui-events/
const API_URL = '/api/ui-events/'
const CSRF_URL = '/api/csrf/'

const getCSRFToken = () => {
  for (const cookie of document.cookie.split(';')) {
    const value = cookie.trim()
    if (value.startsWith('csrftoken=')) return decodeURIComponent(value.substring('csrftoken='.length))
  }
  return ''
}

// npm run dev（5173）的頁面不是 Django 送的，不會有 csrftoken；缺的時候向 Django 要一次
export const ensureCSRFToken = async () => {
  let token = getCSRFToken()
  if (token) return token
  try {
    await fetch(CSRF_URL, { credentials: 'same-origin' })
  } catch {
    /* 連不上時下面會回傳空字串 */
  }
  return getCSRFToken()
}

// 上傳失敗只在 Console 警告，不影響網站操作
async function sendEvent(event) {
  try {
    const token = await ensureCSRFToken()
    if (!token) {
      console.warn('找不到 CSRF Token，暫不傳送')
      return false
    }
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': token },
      body: JSON.stringify(event),
      credentials: 'same-origin',
      keepalive: true, // 離頁（pagehide）時的 page_duration 也盡量送得出去
    })
    if (!response.ok) {
      console.warn('操作紀錄上傳失敗：', response.status)
      return false
    }
    console.log('操作紀錄已上傳 Neon')
    return true
  } catch (error) {
    console.warn('API 連線失敗：', error)
    return false
  }
}

// ---- 儲存層：sessionStorage 失敗時退回記憶體 ----
const memory = {}
const read = (key) => {
  try {
    const v = sessionStorage.getItem(key)
    return v === null ? memory[key] ?? null : v
  } catch {
    return memory[key] ?? null
  }
}
const write = (key, value) => {
  memory[key] = value
  try {
    sessionStorage.setItem(key, value)
  } catch {
    /* 儲存失敗不影響網站 */
  }
}
const remove = (key) => {
  delete memory[key]
  try {
    sessionStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

// ---- 頁面代碼：把網址對應成 page_id（SPA 沒有多個 HTML，所以用路由對應）----
export const pageIdFromPath = (pathname) => {
  if (pathname === '/') return 'home'
  const first = pathname.split('/')[1]
  return first || 'home'
}

let currentPageId = pageIdFromPath(typeof location === 'undefined' ? '/' : location.pathname)
let visibleStartedAt = null // performance.now() 的起點；null 表示目前沒有在計時

const emit = () => {
  try {
    window.dispatchEvent(new CustomEvent('ui-tracker-change'))
  } catch {
    /* ignore */
  }
}

const filterData = (data = {}) => {
  const out = {}
  for (const key of ALLOWED_FIELDS) if (key in data) out[key] = data[key]
  return out
}

const makeId = (prefix) => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`

const getSessionId = () => {
  let id = read(KEY_SESSION)
  if (!id) {
    id = makeId('s')
    write(KEY_SESSION, id)
  }
  return id
}

const readEvents = () => {
  try {
    const list = JSON.parse(read(KEY_EVENTS) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

const UITracker = {
  isEnabled: () => read(KEY_ENABLED) === '1',

  // 投影片 38：只有「停用 → 啟用」才寫入 page_view，重複按開始不會重複記錄
  start() {
    const wasEnabled = UITracker.isEnabled()
    write(KEY_ENABLED, '1')
    if (!wasEnabled) {
      UITracker.track('page_view', 'page')
      UITracker.startVisibleTimer()
    }
    emit()
  },

  // 先結算可見時間，再停用（投影片 20）
  stop() {
    UITracker.flushVisibleTime('stop')
    write(KEY_ENABLED, '0')
    emit()
  },

  // 建立並保存一筆事件。未啟用時不記錄。opts.page_id 可指定來源頁（離頁結算會用到）
  track(eventType, targetId, data = {}, opts = {}) {
    if (!UITracker.isEnabled()) return null
    try {
      const seq = Number(read(KEY_SEQ) || 0) + 1
      const sessionId = getSessionId()
      const event = {
        event_id: `${sessionId}_${seq}`,
        session_id: sessionId,
        seq,
        event_type: eventType,
        page_id: opts.page_id ?? currentPageId,
        target_id: targetId,
        occurred_at: new Date().toISOString(),
        ui_version: UI_VERSION,
        test_phase: TEST_PHASE,
        data: filterData(data),
      }
      const list = readEvents()
      list.push(event)
      write(KEY_EVENTS, JSON.stringify(list))
      write(KEY_SEQ, String(seq))
      emit()
      sendEvent(event) // Week 11：每個事件只送一次
      return event
    } catch (err) {
      console.warn('[UITracker] 記錄失敗（不影響網站）', err)
      return null
    }
  },

  read: () => readEvents(),

  // 清除「本課」追蹤資料；不等於停止（啟用狀態保留）
  reset() {
    remove(KEY_EVENTS)
    remove(KEY_SEQ)
    remove(KEY_SESSION)
    emit()
  },

  // 匯出前先結算；若仍啟用就繼續計時（投影片 64）
  exportJSON(filename = 'week11_events.json') {
    UITracker.flushVisibleTime('export')
    if (UITracker.isEnabled()) UITracker.startVisibleTimer()
    const blob = new Blob([JSON.stringify(readEvents(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  },

  // ---- 頁面可見時間（投影片 63–67）：只累計「頁面看得到」的區段 ----
  startVisibleTimer() {
    if (!UITracker.isEnabled()) return
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
    if (visibleStartedAt === null) visibleStartedAt = performance.now() // 與結算同一種時間基準
  },

  // 結算這一段；先清空起點，避免同一段被重複計算。pageId 用來指定「剛離開的那一頁」
  flushVisibleTime(reason, pageId = currentPageId) {
    if (visibleStartedAt === null) return
    const visibleMs = Math.round(performance.now() - visibleStartedAt)
    visibleStartedAt = null
    if (visibleMs > 0 && UITracker.isEnabled()) {
      UITracker.track('page_duration', 'page', { visible_ms: visibleMs, reason }, { page_id: pageId })
    }
  },

  // 換頁（React Router 路由變化）時由 TrackerPanel 呼叫；同一頁重複呼叫不會重複記錄
  pageChanged(pageId) {
    if (pageId === currentPageId) return
    UITracker.flushVisibleTime('route_change', currentPageId)
    currentPageId = pageId
    if (UITracker.isEnabled()) {
      UITracker.track('page_view', 'page')
      UITracker.startVisibleTimer()
    }
  },

  getPageId: () => currentPageId,
}

// ---- 全站只註冊一次的監聽器 ----
const REGISTERED = '__week10_tracker_listeners__'
const reasonOf = (v) => {
  if (v.valueMissing) return 'value_missing'
  if (v.typeMismatch) return 'type_mismatch'
  if (v.patternMismatch) return 'pattern_mismatch'
  if (v.tooShort) return 'too_short'
  if (v.tooLong) return 'too_long'
  if (v.rangeUnderflow || v.rangeOverflow) return 'out_of_range'
  return 'invalid'
}

if (typeof window !== 'undefined' && !window[REGISTERED]) {
  window[REGISTERED] = true

  // 隱藏 → 結算；恢復可見 → 重新計時
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') UITracker.flushVisibleTime('hidden')
    else UITracker.startVisibleTimer()
  })
  // 離頁 → 結算（強制關閉時最後一段可能存不到）
  window.addEventListener('pagehide', () => UITracker.flushVisibleTime('pagehide'))
  // 從瀏覽器快取返回頁面 → 重新計時
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) UITracker.startVisibleTimer()
  })

  // 投影片 70：以「捕獲階段」監聽 invalid，原生驗證失敗的欄位會留下 form_invalid，只存欄位代碼與原因
  document.addEventListener(
    'invalid',
    (e) => {
      const el = e.target
      UITracker.track('form_invalid', el.id || el.name || 'unknown_field', { reason: reasonOf(el.validity) })
    },
    true,
  )
}

if (typeof window !== 'undefined') {
  window.UITracker = UITracker // 讓 Console 可直接輸入 UITracker.read()
  // 重新整理後若仍啟用，恢復可見計時（停用時不會重啟）
  UITracker.startVisibleTimer()
  console.log('Week 11 tracker.js 已載入')
}

export default UITracker

// 在原本的 onClick 旁補一行：<Link to="/search" {...navClick('nav_programs')}>
export const navClick = (targetId) => ({ onClick: () => UITracker.track('nav_click', targetId) })
