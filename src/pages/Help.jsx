import { Link } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import styles from './Help.module.css'

const QUESTIONS = [
  ['如何找到想看的活動？', '可在「節目」頁輸入關鍵字，再用類別、日期、地點或排序縮小結果。若沒有結果，請清除部分篩選條件後再搜尋。'],
  ['如何選擇票區？', '可點選 3D 場館區塊，也可直接按右側票區清單。清單會列出區域、票價與票況；選好後，頁面下方會再次顯示選取內容。'],
  ['「有票」代表一定買得到嗎？', '不代表保證成功。票況可能變動；此展示網站只對少量票區顯示剩餘席數，其他區域會在下一步再次確認。'],
  ['登入或註冊後回到哪裡？', '購票流程會保留目前選擇並返回原流程。若註冊失敗，請查看表單上方錯誤訊息並確認 Email 格式。'],
  ['訂單在哪裡查詢？', '本專題目前提供此瀏覽器中的示範訂單查詢，尚未連接正式會員訂單資料。完成展示購票後，可從「訂單查詢」查看該筆資料。'],
]

export default function Help() {
  return (
    <div className={styles.page}>
      <SiteHeader active="faq" />
      <main className={styles.main}>
        <p className={styles.eyebrow}>使用說明</p>
        <h1 className={styles.title}>常見問題</h1>
        <p className={styles.lead}>搜尋活動、選擇票區與查詢示範訂單的操作說明。</p>
        <div className={styles.list}>
          {QUESTIONS.map(([question, answer], index) => (
            <details key={question} className={styles.item} open={index === 0}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
        <p className={styles.more}>仍有問題？請先查看 <Link to="/orders">訂單查詢</Link> 或回到 <Link to="/search">節目搜尋</Link>。</p>
      </main>
      <SiteFooter />
    </div>
  )
}
