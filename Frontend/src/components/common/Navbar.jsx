import logo from '../../assets/images/logo.png';
import { Fragment } from 'react';
import useApp from '../../hooks/useApp';
import CurrencyToggle from '../button/CurrencyToggle';
import MobileDrawer from './MobileDrawer';
import TranslateSwitcher from '../button/TranslateSwitcher';

export default function Navbar() {
  const app = useApp();

  return (
    <>
      {app.hasStrip && <div className="strip">{app.stripText}</div>}
      <header className="nav">
        <div className="navin">
          <button
            className="icon-btn bordered burger"
            aria-label={app.ui.menu}
            aria-expanded={app.menuOpen}
            onClick={app.toggleMenu}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#2D2628"
              strokeWidth="1.9"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>{' '}
          <button className="logo" onClick={app.goHome} aria-label="The Little Closet, back to top">
            <img className="logoimg" src={logo} width="36" height="36" alt="" aria-hidden="true" />{' '}
            <span className="serif logotxt">The Little Closet</span>
          </button>
          <nav className="navlinks" aria-label={app.ui.catNav}>
            {app.navCats.map((c, i) => (
              <button key={i} className={`navlink ${c.cls}`} onClick={c.go}>
                {c.label}
              </button>
            ))}
          </nav>
          <div className="navr">
            <button
              className="icon-btn bordered"
              aria-label={app.ui.searchLabel}
              aria-expanded={app.searchOpen}
              onClick={app.toggleSearch}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#2D2628"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
            </button>{' '}
            <button
              className="icon-btn bordered hide-sm"
              aria-label={app.wishLabel}
              onClick={app.openWishlist}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#2D2628"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />
              </svg>{' '}
              {app.hasWish && <span className="cbadge">{app.wishCount}</span>}
            </button>
            <div className="hctl">
              <TranslateSwitcher />
              <CurrencyToggle />
              <button
                className="themebtn mhide"
                aria-label={app.themeAria}
                title={app.themeAria}
                aria-pressed={app.isDark}
                onClick={app.toggleTheme}
              >
                <svg
                  className="ic-moon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" />
                </svg>
                <svg
                  className="ic-sun"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
                </svg>
              </button>
            </div>
            {app.isCustomer && (
              <span style={{ display: 'contents' }}>
                <button
                  className="icon-btn bordered hide-sm"
                  aria-label={app.notesLabel}
                  aria-expanded={app.notesOpen}
                  onClick={app.toggleNotes}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#2D2628"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4" />
                  </svg>{' '}
                  {app.hasUnread && <span className="cbadge">{app.unreadCount}</span>}
                </button>{' '}
                <button
                  className="acctbtn msh"
                  aria-label={app.ui.account}
                  title={app.ui.account}
                  onClick={app.openAccount}
                >
                  <span className="avatar">{app.initial}</span>
                  <span className="acctname">{app.acctName}</span>
                  <svg
                    className="acctchev"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
              </span>
            )}{' '}
            {app.isGuest && (
              <button className="btn btn-sm signin msh" onClick={app.openLogin}>
                {app.ui.signIn}
              </button>
            )}{' '}
            <button className="icon-btn bordered cartbtn" aria-label={app.cartLabel} onClick={app.openCart}>
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#2D2628"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 8h14l-1 12H6L5 8z" />
                <path d="M9 8a3 3 0 016 0" />
              </svg>{' '}
              {app.hasCount && <span className="cbadge">{app.cartCount}</span>}
            </button>
          </div>
        </div>
        <MobileDrawer />
        {app.searchOpen && (
          <div className="searchrow">
            <div className="sbox">
              <div className="searchwrap sfield">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#636061"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>{' '}
                <input
                  className="searchin"
                  type="search"
                  aria-label={app.ui.searchLabel}
                  placeholder={app.ui.searchPh}
                  value={app.q}
                  onChange={app.onQ}
                />{' '}
                {app.q && (
                  <button className="sclear" aria-label={app.ui.clear} onClick={app.clearQ}>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                )}{' '}
                <button className="sclose" onClick={app.toggleSearch}>
                  {app.ui.close}
                </button>
              </div>
              <div className="schips">
                {app.navCats.map((c, i) => (
                  <button key={i} className={`schip ${c.cls}`} onClick={c.go}>
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>
      <div className="marquee" aria-label={app.ad.x.cr.mqAria}>
        <div className="mqtrack">
          {app.mqItems.map((m, i) => (
            <Fragment key={i}>
              <span className="mqit">{m.t}</span>
              <span className="mqsep" aria-hidden="true">
                ✦
              </span>
            </Fragment>
          ))}
        </div>
      </div>
    </>
  );
}

export function PreviewBar() {
  const app = useApp();

  return (
    <div className="rolebar">
      <span className="rolelabel" aria-hidden="true">
        {app.ui.previewAs}
      </span>
      <div
        className={`seg ${app.segPos}`}
        role="group"
        aria-label="Switch between guest, customer and admin view"
      >
        <button className={`segbtn ${app.guestCls}`} aria-pressed={app.isGuest} onClick={app.toGuest}>
          <svg className="segico" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
            <circle cx="12" cy="12" r="2.8" />
          </svg>
          <span>Guest</span>
        </button>{' '}
        <button className={`segbtn ${app.custCls}`} aria-pressed={app.isCustomer} onClick={app.toCustomer}>
          <svg className="segico" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8" r="3.6" />
            <path d="M4.8 20c.9-3.9 3.6-5.8 7.2-5.8s6.3 1.9 7.2 5.8" />
          </svg>
          <span>Customer</span>
        </button>{' '}
        <button className={`segbtn ${app.adminCls}`} aria-pressed={app.isAdmin} onClick={app.toAdmin}>
          <svg className="segico" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3l7.5 3v5.6c0 4.5-3.1 8-7.5 9.4-4.4-1.4-7.5-4.9-7.5-9.4V6z" />
            <path d="M8.8 12.1l2.3 2.3 4.1-4.5" />
          </svg>
          <span>Admin</span>
        </button>
      </div>
    </div>
  );
}
