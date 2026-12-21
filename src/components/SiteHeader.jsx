import { Link, NavLink, useLocation } from 'react-router-dom'
import { useState } from 'react'
import Icon from './Icon'
import { useAuth } from '../context/AuthContext'
import styles from './SiteHeader.module.css'
import UITracker, { navClick } from '../tracker/tracker'

// 精簡導覽：只保留四個入口，語言與地區合併成一顆按鈕
export default function SiteHeader({ active = 'programs', showSearch = true }) {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const [languageOpen, setLanguageOpen] = useState(false)
  const navClass = (key) => `${styles.navLink} ${active === key ? styles.navActive : ''}`

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to="/" aria-label="tixcraft 首頁" className={styles.logo} {...navClick('nav_home')}>
          <span className={styles.logoMark}>tixcraft</span>
          <span className={styles.logoSub}>拓元售票</span>
        </Link>

        <nav aria-label="主要導覽" className={styles.nav}>
          <NavLink to="/search" className={navClass('programs')} aria-current={active === 'programs' ? 'page' : undefined} {...navClick('nav_programs')}>
            節目
          </NavLink>
          <Link to="/#news" className={navClass('news')} {...navClick('nav_news')}>最新消息</Link>
          <Link to="/help" className={navClass('faq')} {...navClick('nav_faq')}>常見問題</Link>
          <Link to="/orders" className={navClass('orders')} aria-current={active === 'orders' ? 'page' : undefined} {...navClick('nav_orders')}>
            訂單查詢
          </Link>
        </nav>

        <div className={styles.actions}>
          {showSearch && (
            <Link to="/search" aria-label="搜尋節目" className={styles.iconBtn} {...navClick('nav_search_icon')}>
              <Icon name="search" size={18} />
            </Link>
          )}
          <button type="button" aria-label="語言與地區" aria-expanded={languageOpen} className={styles.langBtn} onClick={() => setLanguageOpen((open) => !open)}>
            <Icon name="globe" size={15} />
            繁中 · TW
          </button>
          {languageOpen && (
            <div className={styles.langMenu} role="status">
              <strong>語言與地區</strong>
              <span aria-current="true">✓ 繁體中文・台灣（目前使用）</span>
              <small>目前專題僅提供繁體中文。</small>
            </div>
          )}
          {user ? (
            <button type="button" aria-label={`登出：${user.nickname}`} className={styles.userBtn} onClick={() => { UITracker.track('button_click', 'logout'); logout() }}>
              <span aria-hidden="true" className={styles.avatar}>{user.nickname.slice(0, 1)}</span>
              {user.nickname}・登出
            </button>
          ) : (
            <Link to="/login" state={{ from: pathname }} className={styles.loginBtn} {...navClick('nav_login')}>
              <Icon name="user" size={15} />
              登入
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
