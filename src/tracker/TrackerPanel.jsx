import { useEffect, useLayoutEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import UITracker, { pageIdFromPath } from './tracker'
import styles from './TrackerPanel.module.css'

// Week 10｜測試工具列（投影片 19–23、77）：開始、停止、查看、清除、匯出
// 放在 App 最外層，所有頁面都看得到；跨頁（React Router 換頁）時負責通知追蹤器「進入新頁面」
export default function TrackerPanel() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [, force] = useState(0)

  // 用 layout effect：比各頁面自己的 useEffect 更早執行，
  // 讓 page_view 排在該頁其他事件（例如 search）之前，且 page_id 已更新
  useLayoutEffect(() => {
    UITracker.pageChanged(pageIdFromPath(pathname))
  }, [pathname])

  // 追蹤器狀態改變時重畫面板
  useEffect(() => {
    const onChange = () => force((n) => n + 1)
    window.addEventListener('ui-tracker-change', onChange)
    return () => window.removeEventListener('ui-tracker-change', onChange)
  }, [])

  const enabled = UITracker.isEnabled()
  const events = UITracker.read()
  const last = events[events.length - 1]

  const exportJson = () => {
    // 投影片 77：先記下「按了匯出」，再匯出，這樣下載檔會包含這一筆
    UITracker.track('button_click', 'export_json')
    UITracker.exportJSON()
  }

  const view = () => {
    console.table(UITracker.read())
  }

  if (!open) {
    return (
      <button
        type="button"
        data-tracker-ui
        className={`${styles.pill} ${enabled ? styles.pillOn : ''}`}
        onClick={() => setOpen(true)}
        aria-label="開啟操作紀錄工具列"
      >
        <span className={styles.dot} aria-hidden="true" />
        {enabled ? `記錄中 ${events.length}` : '操作紀錄'}
      </button>
    )
  }

  return (
    <aside data-tracker-ui className={styles.panel} aria-label="操作紀錄測試工具列">
      <div className={styles.head}>
        <strong>Week 10 操作紀錄</strong>
        <button type="button" className={styles.close} onClick={() => setOpen(false)} aria-label="收合">
          ✕
        </button>
      </div>
      <p className={styles.note}>
        教學用：紀錄只暫存在這個分頁的 sessionStorage，不會上傳。不記錄搜尋原文、Email、密碼。
      </p>
      <div className={styles.status}>
        <span className={`${styles.dot} ${enabled ? styles.on : ''}`} aria-hidden="true" />
        {enabled ? '已啟用' : '已停用'}・共 {events.length} 筆
        {last && <span className={styles.last}>最新：{last.event_type} / {last.target_id}</span>}
      </div>
      <div className={styles.row}>
        <button type="button" onClick={() => UITracker.start()} disabled={enabled}>開始測試</button>
        <button type="button" onClick={() => UITracker.stop()} disabled={!enabled}>停止紀錄</button>
      </div>
      <div className={styles.row}>
        <button type="button" onClick={view}>查看紀錄</button>
        <button type="button" onClick={() => UITracker.reset()}>清除紀錄</button>
      </div>
      <button type="button" className={styles.export} onClick={exportJson}>匯出操作紀錄 JSON</button>
    </aside>
  )
}
