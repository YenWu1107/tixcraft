import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import styles from './Orders.module.css'

const STORAGE_KEY = 'tixcraft-last-demo-order'

export default function Orders() {
  const [order, setOrder] = useState(null)
  useEffect(() => {
    try { setOrder(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')) } catch { setOrder(null) }
  }, [])

  return (
    <div className={styles.page}>
      <SiteHeader active="orders" />
      <main className={styles.main}>
        <p className={styles.eyebrow}>會員服務</p>
        <h1 className={styles.title}>訂單查詢</h1>
        <p className={styles.lead}>這是課堂展示用的訂單紀錄，資料只保存在目前瀏覽器。</p>
        {order ? (
          <article className={styles.card}>
            <div className={styles.cardHead}><h2>{order.eventTitle}</h2><span className={styles.badge}>展示訂單</span></div>
            <dl className={styles.details}>
              <div><dt>訂單編號</dt><dd>{order.orderNo}</dd></div>
              <div><dt>場次</dt><dd>{order.session}</dd></div>
              <div><dt>票區</dt><dd>{order.zone}・{order.qty} 張</dd></div>
              <div><dt>金額</dt><dd>NT${Number(order.total).toLocaleString('en-US')}</dd></div>
            </dl>
            <p className={styles.note}>此紀錄不會同步至其他裝置，也不代表真實付款或正式訂票。</p>
          </article>
        ) : (
          <section className={styles.empty}>
            <h2>目前沒有示範訂單</h2>
            <p>完成一次展示購票流程後，訂單會出現在這個瀏覽器。</p>
            <Link className="btn-primary" to="/search">瀏覽節目</Link>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
