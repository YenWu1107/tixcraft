import { useState } from 'react'
import { ensureCSRFToken } from '../tracker/tracker'
import styles from './FeedbackForm.module.css'

// Week 11：使用者意見回饋（按讚／倒讚＋意見）→ POST /api/feedback/ → Neon 的 research_feedback
// 成功才清空表單；失敗保留輸入；送出中停用按鈕避免重複送出
export default function FeedbackForm({ pageId = 'home' }) {
  const [rating, setRating] = useState('')
  const [comment, setComment] = useState('')
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')
  const [ok, setOk] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (sending) return
    const text = comment.trim()
    if (!rating || !text) {
      setOk(false)
      setMessage('請選擇評價並填寫意見。')
      return
    }
    setSending(true)
    setMessage('')
    try {
      const token = await ensureCSRFToken()
      const response = await fetch('/api/feedback/', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': token },
        body: JSON.stringify({ page_id: pageId, rating, comment: text }),
      })
      if (response.status === 403) throw new Error('驗證失敗，請重新整理頁面再試。')
      const result = await response.json().catch(() => ({}))
      if (!response.ok || !result.success) throw new Error(result.message || '送出失敗，請稍後再試。')
      setOk(true)
      setMessage(`${result.message} 回饋編號：${result.id}`)
      setRating('')
      setComment('')
    } catch (error) {
      setOk(false)
      setMessage('未能確認送出成功：' + error.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <section aria-labelledby="feedback-title" className={styles.wrap}>
      <h2 id="feedback-title" className={styles.title}>網站意見回饋</h2>
      <p className={styles.desc}>這個頁面對你有幫助嗎？歡迎留下評價與建議。</p>
      <form id="feedback-form" data-page-id={pageId} onSubmit={submit} noValidate={false}>
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>頁面評價（必填）</legend>
          <label className={`${styles.choice} ${rating === 'like' ? styles.picked : ''}`}>
            <input type="radio" name="rating" value="like" checked={rating === 'like'} onChange={() => setRating('like')} required />
            👍 按讚
          </label>
          <label className={`${styles.choice} ${rating === 'dislike' ? styles.picked : ''}`}>
            <input type="radio" name="rating" value="dislike" checked={rating === 'dislike'} onChange={() => setRating('dislike')} required />
            👎 倒讚
          </label>
        </fieldset>
        <label htmlFor="feedback-comment" className={styles.legend}>你的意見（必填）</label>
        <textarea
          id="feedback-comment"
          name="comment"
          rows={4}
          maxLength={2000}
          required
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="請輸入意見，最多 2000 字。"
          className={styles.textarea}
        />
        <p className={styles.hint}>請勿填寫密碼、電話等敏感個人資訊。</p>
        <button id="feedback-submit" type="submit" disabled={sending} className={styles.submit}>
          {sending ? '送出中…' : '送出回饋'}
        </button>
        <p id="feedback-message" role="status" aria-live="polite" className={`${styles.message} ${ok ? styles.ok : styles.err}`}>
          {message}
        </p>
      </form>
    </section>
  )
}
