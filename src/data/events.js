// 活動、場次、票價資料已搬到 Django 後台（backend/events），由 /api/events/ 提供。
// 這個檔案只保留「前端固定的常數」：售票狀態樣式、搜尋選項、最新消息。

export const STATUS = {
  hot: { label: '熱賣中', color: 'var(--green)' },
  soon: { label: '即將開賣', color: 'var(--blue)' },
  few: { label: '少量餘票', color: 'var(--orange)' },
  soldout: { label: '已售完', color: 'var(--text-3)' },
}

export const posterSrc = (id) => `/images/poster-${id}.webp`


// 首頁「快速分類」與搜尋列的選項
export const CATEGORIES = ['演唱會', '音樂劇', '古典與爵士', '音樂節', '脫口秀', '展覽', '體育']

// 日期篩選選項：依「今天」自動產生（本月、下個月、兩個月合併、再下個月），不需要手動改年份
const monthKey = (offset) => {
  const d = new Date()
  d.setDate(1)
  d.setMonth(d.getMonth() + offset)
  return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, y: d.getFullYear(), m: d.getMonth() + 1 }
}
const [M0, M1, M2] = [monthKey(0), monthKey(1), monthKey(2)]

export const DATE_OPTIONS = [
  { value: M0.key, label: `${M0.y} 年 ${M0.m} 月`, chip: `${M0.m} 月`, test: (d) => d.startsWith(M0.key) },
  { value: M1.key, label: `${M1.y} 年 ${M1.m} 月`, chip: `${M1.m} 月`, test: (d) => d.startsWith(M1.key) },
  {
    value: `${M0.key}_${M1.key}`,
    label: `${M0.m} – ${M1.m} 月`,
    chip: `${M0.m} – ${M1.m} 月`,
    test: (d) => d.startsWith(M0.key) || d.startsWith(M1.key),
  },
  { value: M2.key, label: `${M2.y} 年 ${M2.m} 月`, chip: `${M2.m} 月`, test: (d) => d.startsWith(M2.key) },
]

export const REGION_OPTIONS = [
  { value: 'north', label: '臺北・新北', regions: ['臺北', '新北'] },
  { value: 'taichung', label: '臺中', regions: ['臺中'] },
  { value: 'kaohsiung', label: '高雄', regions: ['高雄'] },
]

export const NEWS = [
  { tag: 'important', title: 'LUMEN 臺北站 12/14 加場售票時間公告', date: '10.16' },
  { tag: 'change', title: '《霧之城》12/05 場次開演時間調整說明', date: '10.12' },
  { tag: 'system', title: '10/21（三）凌晨 2:00–5:00 系統維護', date: '10.09' },
  { tag: 'system', title: '會員手機驗證流程更新，購票前請先完成驗證', date: '10.02' },
]
