import logo from '../../assets/images/logo.png';
import { Fragment } from 'react';
import useApp from '../../hooks/useApp';
import useOrders from '../../hooks/useOrders';
import FieldError from '../common/FieldError';
import ReviewModeration from './ReviewModeration';
import ThemeTemplateSelector from './ThemeTemplateSelector';
import UserManagement from './UserManagement';
import DelivererManagement from './DelivererManagement';
import TranslateSwitcher from '../button/TranslateSwitcher';

export default function AdminDashboard() {
  const app = useApp();

  if (!app.isAdmin) return null;

  return (
    <div className="alayout">
      <aside className={`aside ${app.asideCls}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '4px 6px' }}>
          <img className="logoimg" src={logo} width="36" height="36" alt="" aria-hidden="true" />
          <div>
            <div className="serif" style={{ fontSize: '18px', fontWeight: '600', lineHeight: '1.1' }}>
              The Little Closet
            </div>
            <div className="mute" style={{ fontSize: '12px' }}>
              {app.ad.admin}
            </div>
          </div>
        </div>
        <button
          className="icon-btn bordered aburger"
          aria-label={app.ad.menu}
          aria-expanded={app.asideOpen}
          onClick={app.toggleAside}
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
        </button>
        <nav className="anav" aria-label={app.ad.sections}>
          {app.adminNav.map((n, i) => (
            <Fragment key={i}>
              {n.hasGrp && <div className="anavgrp">{n.grp}</div>}{' '}
              <button className={`anavbtn ${n.cls}`} aria-current={n.current} onClick={n.go} title={n.label}>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#2D2628"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={n.icon} />
                </svg>{' '}
                <span style={{ flex: '1' }}>{n.label}</span>{' '}
                {n.hasCount && <span className="badge st-PLACED">{n.count}</span>}
              </button>
            </Fragment>
          ))}
        </nav>
        <div className="aside-foot" style={{ marginTop: 'auto' }}>
          <button
            className="amini"
            aria-label={app.ad.x.collapse}
            title={app.ad.x.collapse}
            aria-pressed={app.asideMini}
            onClick={app.toggleMini}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>{' '}
          <button className="btn btn-ghost btn-sm" style={{ width: '100%' }} onClick={app.toGuest}>
            {app.ad.viewStore}
          </button>{' '}
          <button className="btn btn-sm asignout" style={{ width: '100%' }} onClick={app.adminSignOut}>
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l-5-5 5-5M5 12h11" />
            </svg>
            <span>{app.ad.x.pf.signOutAdmin}</span>
          </button>
        </div>
      </aside>
      <main className="amain">
        <div className="tools" style={{ marginBottom: '24px' }}>
          <div>
            <h1
              className="serif"
              style={{ margin: '0', fontSize: '32px', fontWeight: '500', letterSpacing: '-.01em' }}
            >
              {app.adminTitle}
            </h1>
            <p className="mute" style={{ margin: '4px 0 0' }}>
              {app.adminSub}
            </p>
          </div>
          <div className="cgroup" style={{ justifyContent: 'flex-end' }}>
            <TranslateSwitcher />{' '}
            <button
              className="themebtn"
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
            </button>{' '}
            {app.tabProducts && (
              <button className="btn" onClick={app.newProduct}>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#2D2628"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>{' '}
                <span>{app.ad.addProduct}</span>
              </button>
            )}
          </div>
        </div>
        {app.tabOverview && (
          <div>
            <div className="kpis">
              {app.kpis.map((k, i) => (
                <div key={i} className="card kpi">
                  <div className="kpiico">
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
                      <path d={k.icon} />
                    </svg>
                  </div>
                  <div>
                    <div className="mute" style={{ fontSize: '13px', fontWeight: '600' }}>
                      {k.label}
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '700', lineHeight: '1.2' }}>{k.value}</div>
                    <div className="mute" style={{ fontSize: '13px' }}>
                      {k.note}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="card" style={{ overflow: 'auto' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '16px 20px',
                  borderBottom: '1px solid #EAE6E7',
                }}
              >
                <h2 className="serif" style={{ margin: '0', fontSize: '22px', fontWeight: '500' }}>
                  {app.ad.recent}
                </h2>
                <button className="btn btn-ghost btn-sm" onClick={app.goOrders}>
                  {app.ad.viewAll}
                </button>
              </div>
              <div role="table" aria-label={app.ad.recentAria} style={{ minWidth: '1120px' }}>
                <div className="r g-ord3 h" role="row">
                  <span role="columnheader">{app.ad.hOrder}</span>
                  <span role="columnheader">{app.ad.hCustomer}</span>
                  <span role="columnheader">{app.ad.hDelivery}</span>
                  <span role="columnheader">{app.ad.hDate}</span>
                  <span role="columnheader">{app.ad.hPayment}</span>
                  <span role="columnheader">{app.ad.hTotal}</span>
                  <span role="columnheader">{app.ad.hStatus}</span>
                  <span role="columnheader">{app.ad.hActions}</span>
                </div>
                {app.recent.map((o, i) => (
                  <div key={i} className="r g-ord3" role="row">
                    <span role="cell" style={{ fontWeight: '700' }}>
                      {o.id}
                    </span>
                    <span role="cell">{o.customer}</span>
                    <span role="cell">
                      <span style={{ display: 'block', fontWeight: '600' }}>{o.distText}</span>
                      <span className={`badge ${o.dlvCls} dlvb`}>{o.dlvLabel}</span>
                    </span>
                    <span role="cell" className="mute">
                      {o.date}
                    </span>
                    <span role="cell" className={`paytone ${o.payTone}`}>
                      {o.payText}
                    </span>
                    <span role="cell" style={{ fontWeight: '600' }}>
                      {o.totalText}
                    </span>{' '}
                    <span role="cell">
                      <span className={`badge ${o.stCls}`}>{o.statusLabel}</span>
                    </span>{' '}
                    <span role="cell" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button className="btn btn-ghost btn-sm" onClick={o.manage}>
                        {app.ad.manage}
                      </button>
                      {o.canAdvance && (
                        <button className="btn btn-sm" aria-label={o.advLabel} onClick={o.advance}>
                          {o.advText}
                        </button>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {app.tabProducts && (
          <div>
            <div className="tools">
              <div className="searchwrap" style={{ width: '320px', maxWidth: '100%' }}>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#6F6468"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
                <input
                  className="searchin"
                  type="search"
                  aria-label={app.ad.searchProducts}
                  placeholder={app.ad.searchPh}
                  value={app.aq}
                  onChange={app.onAq}
                />
              </div>
              <span className="mute">{app.adminCountText}</span>
            </div>
            <div className="card" style={{ overflow: 'auto' }}>
              <div role="table" aria-label={app.ad.productsAria} style={{ minWidth: '760px' }}>
                <div className="r g-prod2 h" role="row">
                  <span />
                  <span role="columnheader">{app.ad.hProduct}</span>
                  <span role="columnheader">{app.ad.hCategory}</span>
                  <span role="columnheader">{app.ad.hPrice}</span>
                  <span role="columnheader">{app.ad.hStock}</span>
                  <span />
                </div>
                {app.adminProducts.map((p, i) => (
                  <div key={i} className="r g-prod2" role="row">
                    <span className="pthumb">
                      <svg viewBox="0 0 200 240" aria-hidden="true">
                        <path
                          d={p.path}
                          fill={p.hex}
                          stroke="#2D2628"
                          strokeOpacity=".35"
                          strokeWidth="4"
                          strokeLinejoin="round"
                        />
                      </svg>
                      {p.hasImg && <img className="pxi" src={p.img} alt="" />}
                    </span>{' '}
                    <span role="cell">
                      <span style={{ fontWeight: '600', display: 'block' }}>{p.name}</span>
                      <span className="mute" style={{ fontSize: '12px' }}>
                        {p.variantText}
                      </span>
                    </span>{' '}
                    <span role="cell">{p.cat}</span>{' '}
                    <span role="cell" style={{ fontWeight: '600' }}>
                      {p.priceText}
                    </span>{' '}
                    <span role="cell">
                      <span className={`badge ${p.stockCls}`}>{p.stockText}</span>
                    </span>{' '}
                    <span role="cell" style={{ display: 'flex', gap: '8px' }}>
                      <button
                        className="icon-btn bordered"
                        style={{ width: '44px' }}
                        aria-label={p.editLabel}
                        onClick={p.edit}
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#2D2628"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
                        </svg>
                      </button>{' '}
                      <button
                        className="icon-btn bordered"
                        style={{ width: '44px' }}
                        aria-label={p.delLabel}
                        onClick={p.remove}
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#A12B3F"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                        </svg>
                      </button>
                    </span>
                  </div>
                ))}
              </div>
              {app.noAdminProducts && (
                <div className="empty" style={{ border: '0' }}>
                  {app.ad.noProducts}
                </div>
              )}
            </div>
          </div>
        )}

        {app.tabOrders2 && (
          <div>
            <div
              className="chiprow"
              role="group"
              aria-label={app.ad.filterAria}
              style={{ marginBottom: '16px' }}
            >
              {app.orderChips.map((c, i) => (
                <button key={i} className={`chip ${c.cls}`} aria-pressed={c.on} onClick={c.go}>
                  {c.label}
                </button>
              ))}
            </div>
            <div className="card" style={{ overflow: 'auto' }}>
              <div role="table" aria-label={app.ad.ordersAria} style={{ minWidth: '1120px' }}>
                <div className="r g-ord3 h" role="row">
                  <span role="columnheader">{app.ad.hOrder}</span>
                  <span role="columnheader">{app.ad.hCustomer}</span>
                  <span role="columnheader">{app.ad.hDelivery}</span>
                  <span role="columnheader">{app.ad.hDate}</span>
                  <span role="columnheader">{app.ad.hPayment}</span>
                  <span role="columnheader">{app.ad.hTotal}</span>
                  <span role="columnheader">{app.ad.hStatus}</span>
                  <span role="columnheader">{app.ad.hActions}</span>
                </div>
                {app.ordersShown.map((o, i) => (
                  <div key={i} className="r g-ord3 rowlink" role="row" onClick={o.manage}>
                    <span role="cell" style={{ fontWeight: '700' }}>
                      <button className="idlink" aria-label={o.openLabel} onClick={o.manage}>
                        {o.id}
                      </button>
                    </span>
                    <span role="cell">{o.customer}</span>{' '}
                    <span role="cell">
                      <span style={{ display: 'block', fontWeight: '600' }}>{o.distText}</span>
                      {o.hasMap && (
                        <a
                          className="maplink"
                          href={o.mapUrl}
                          target="_blank"
                          rel="noopener"
                          onClick={o.stop}
                        >
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z" />
                            <circle cx="12" cy="9.5" r="2.5" />
                          </svg>
                          {app.ad.mapLink}
                        </a>
                      )}
                    </span>{' '}
                    <span role="cell" className="mute">
                      {o.date}
                    </span>
                    <span role="cell" className={`paytone ${o.payTone}`}>
                      {o.payText}
                    </span>
                    <span role="cell" style={{ fontWeight: '600' }}>
                      {o.totalText}
                    </span>{' '}
                    <span role="cell">
                      <span className={`badge ${o.stCls}`}>{o.statusLabel}</span>
                    </span>{' '}
                    <span role="cell">
                      <button className={`btn btn-sm ${o.actCls}`} aria-label={o.actLabel} onClick={o.act}>
                        {o.actText}
                      </button>
                    </span>
                  </div>
                ))}
              </div>
              {app.noOrders && (
                <div className="empty" style={{ border: '0' }}>
                  {app.ad.noOrders}
                </div>
              )}
            </div>
          </div>
        )}{' '}
        {app.tabReels && (
          <div>
            <div className="tools">
              <span className="mute">{app.reelCountText}</span>
              <button className="btn btn-sm" onClick={app.addReel}>
                {app.ad.x.addReel}
              </button>
            </div>
            <p className="mute" style={{ margin: '0 0 14px', fontSize: '13px' }}>
              {app.ad.x.reelNote}
            </p>
            <div className="rrlist">
              {app.reelRows.map((r, i) => (
                <div key={i} className="card panel rrow rrsum">
                  <div className="rrthumb">
                    <span className={`rposter ${r.bg}`}>
                      <span className="pk">
                        <img className="pho" src={app.heroImg} alt="" style={app.toStyle(r.ps)} />
                      </span>
                      {r.hasCover && <img className="rcover" src={r.cover} alt="" />}
                    </span>
                    <span className="rrnum">{r.num}</span>
                  </div>
                  <div className="rrbody">
                    <div className="rrhead">
                      <div>
                        <strong>{r.title}</strong>
                        <div className="mute" style={{ fontSize: '13px', marginTop: '2px' }}>
                          {r.prodName}
                        </div>
                      </div>
                      <span className="badge st-CONFIRMED">{r.mediaTag}</span>
                    </div>
                    <p className="mute rrcap">{r.capShow}</p>
                    <div className="rrctl">
                      <button className="btn btn-ghost btn-sm" aria-label={r.editLabel} onClick={r.edit}>
                        {app.ad.x.edit}
                      </button>{' '}
                      <button className="btn btn-ghost btn-sm" aria-label={r.delLabel} onClick={r.remove}>
                        {app.ad.x.del}
                      </button>{' '}
                      <button
                        className="icon-btn bordered"
                        style={{ width: '40px', height: '40px' }}
                        aria-label={r.upLabel}
                        onClick={r.up}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#2D2628"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M6 15l6-6 6 6" />
                        </svg>
                      </button>{' '}
                      <button
                        className="icon-btn bordered"
                        style={{ width: '40px', height: '40px' }}
                        aria-label={r.downLabel}
                        onClick={r.down}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#2D2628"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                      </button>{' '}
                      <button
                        className={`sw ${r.swCls}`}
                        role="switch"
                        aria-checked={r.vis}
                        aria-label={r.swLabel}
                        onClick={r.toggle}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {app.noReels && <div className="card empty">{app.ad.x.noReels}</div>}
          </div>
        )}{' '}
        {app.tabCats && (
          <div>
            <div className="sect">
              <h2 className="serif" style={{ fontSize: '22px', fontWeight: '500' }}>
                {app.ad.catHead}
              </h2>
              <p className="mute" style={{ margin: '0 0 12px' }}>
                {app.ad.catDesc}
              </p>
              <div className="card" style={{ overflow: 'auto' }}>
                <div role="table" aria-label={app.ad.catAria} style={{ minWidth: '760px' }}>
                  <div className="r g-cat h" role="row">
                    <span />
                    <span role="columnheader">{app.ad.hNameEn}</span>
                    <span role="columnheader">{app.ad.hNameKm}</span>
                    <span role="columnheader">{app.ad.hSort}</span>
                    <span role="columnheader">{app.ad.hCover}</span>
                    <span role="columnheader">{app.ad.hActive}</span>
                  </div>
                  {app.catRows.map((c, i) => (
                    <Fragment key={i}>
                    <div className="r g-cat" role="row">
                      <span className="pthumb">
                        <svg viewBox="0 0 200 240" aria-hidden="true">
                          <path
                            d={c.path}
                            fill={c.hex}
                            stroke="#2D2628"
                            strokeOpacity=".35"
                            strokeWidth="4"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>{' '}
                      <input
                        id={c.enF.id}
                        className={c.enF.cls}
                        aria-label={app.ad.catEnAria}
                        aria-invalid={c.enF.invalid}
                        aria-describedby={c.enF.describedBy}
                        title={c.enF.msg || undefined}
                        value={c.en}
                        onChange={c.onEn}
                      />{' '}
                      <input
                        className="input"
                        lang="km"
                        aria-label={app.ad.catKmAria}
                        value={c.km}
                        onChange={c.onKm}
                      />{' '}
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <button
                          className="icon-btn bordered"
                          style={{ width: '44px' }}
                          aria-label={c.upLabel}
                          onClick={c.up}
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#2D2628"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M6 15l6-6 6 6" />
                          </svg>
                        </button>
                        <button
                          className="icon-btn bordered"
                          style={{ width: '44px' }}
                          aria-label={c.downLabel}
                          onClick={c.down}
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#2D2628"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M6 9l6 6 6-6" />
                          </svg>
                        </button>
                      </span>{' '}
                      <button className="btn btn-ghost btn-sm" onClick={c.changeImg}>
                        {app.ad.changeCover}
                      </button>{' '}
                      <span style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <button
                          className={`sw ${c.swCls}`}
                          role="switch"
                          aria-checked={c.active}
                          aria-label={c.swLabel}
                          onClick={c.toggle}
                        />
                        <button
                          className="icon-btn bordered"
                          style={{ width: '40px', height: '40px' }}
                          aria-label={c.delLabel}
                          onClick={c.remove}
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#A12B3F"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                          </svg>
                        </button>
                      </span>
                    </div>
                    <FieldError f={c.enF} />
                    </Fragment>
                  ))}
                </div>
              </div>
              <div style={{ marginTop: '12px' }}>
                <button className="btn btn-ghost btn-sm" onClick={app.addCat}>
                  {app.ad.x.addCat}
                </button>
              </div>
            </div>
          </div>
        )}{' '}
        {app.tabSite && (
          <div>
            {/* Live shop: hero text, slides and shortcuts use the built-in defaults (database editing after launch) */}
            {app.apiMode && (
              <div className="sect">
                <p className="mute" style={{ margin: '0' }}>{app.ad.x.liveDefaultsNote}</p>
              </div>
            )}
            {!app.apiMode && (
            <>
            <div className="sect">
              <div className="hphead">
                <h2 className="serif" style={{ fontSize: '22px', fontWeight: '500', margin: '0' }}>
                  {app.ad.x.heroHead}
                </h2>
                <div className="hpbtns">
                  {app.heroEdited && (
                    <button className="btn btn-ghost btn-sm" onClick={app.resetHero}>
                      {app.ad.x.resetAll}
                    </button>
                  )}

                  <button className="btn btn-sm" onClick={app.viewHero}>
                    {app.ad.x.viewStore}
                  </button>
                </div>
              </div>
              <p className="mute" style={{ margin: '6px 0 12px' }}>
                {app.ad.x.heroDesc}
              </p>
              <div className="lbl" style={{ margin: '0 0 8px' }}>
                {app.ad.x.prevHead}
              </div>
              <div className="hprev">
                {app.heroPrev.map((h, i) => (
                  <div key={i} className={`card hpcard ${h.kmc}`} lang={h.lang}>
                    <span className="hptag">{h.tag}</span>
                    <div className="hpeye">
                      <span className="eyeline" />
                      {h.eyebrow}
                    </div>
                    <div className="hptitle serif">
                      {h.l1} <span className="hpl2">{h.l2}</span>
                    </div>
                    <p className="hpsub">{h.sub}</p>
                    <div className="hpbadge">
                      <span className="l">{h.badgeL}</span>
                      <span className="r">{h.badgeR}</span>
                    </div>
                    <div className="hpbtnrow">
                      <span className="hpb a">{h.btn1} →</span>
                      <span className="hpb b">{h.btn2}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="card panel siteg">
                <div className="sg h">
                  <span />
                  <span className="lbl" style={{ margin: '0' }}>
                    {app.ad.x.colEn}
                  </span>
                  <span className="lbl" style={{ margin: '0' }}>
                    {app.ad.x.colKm}
                  </span>
                  <span />
                </div>
                {app.siteHero.map((f, i) => (
                  <div key={i} className="sg">
                    <label className="lbl" style={{ margin: '0' }}>
                      {f.label}
                    </label>
                    <input className="input" aria-label={`${f.label} EN`} value={f.enV} onChange={f.onEn} />
                    <input
                      className="input"
                      lang="km"
                      aria-label={`${f.label} KH`}
                      value={f.kmV}
                      onChange={f.onKm}
                    />
                    <span className="sgr">
                      {f.edited && (
                        <button className="btn btn-ghost btn-sm" onClick={f.reset}>
                          {app.ad.x.reset}
                        </button>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="sect">
              <div className="hphead">
                <h2 className="serif" style={{ fontSize: '22px', fontWeight: '500', margin: '0' }}>
                  {app.ad.x.cc.slidesHead}
                </h2>
                <div className="hpbtns">
                  <span className="mute" style={{ fontSize: '13px', alignSelf: 'center' }}>
                    {app.slideCount}
                  </span>
                  <button className="btn btn-sm" onClick={app.addSlide}>
                    {app.ad.x.cc.addSlide}
                  </button>
                </div>
              </div>
              <p className="mute" style={{ margin: '6px 0 12px' }}>
                {app.ad.x.cc.slidesDesc}
              </p>
              <div className="cclist">
                {app.slideRows.map((sr, i) => (
                  <div key={i} className="card ccrow">
                    <div className="ccthumb">
                      <span className="ccmini">
                        <span className={`pframe ${sr.frame} ${sr.bg}`}>
                          <span className="pk">
                            <img className={`pho ${sr.pc}`} src={sr.src} alt="" style={app.toStyle(sr.ps)} />
                          </span>
                        </span>
                      </span>
                    </div>
                    <div className="ccbody">
                      <div className="cctitle">
                        <span className="ccnum">{sr.num}</span>
                        <strong>{sr.title}</strong>
                        {sr.hidden && <span className="badge st-REFUNDED">{app.ad.x.cc.hiddenTag}</span>}
                      </div>
                      <p className="mute ccsub">{sr.sub}</p>
                    </div>
                    <div className="ccctl">
                      <button className="btn btn-ghost btn-sm" onClick={sr.edit}>
                        {app.ad.x.edit}
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={sr.remove}>
                        {app.ad.x.del}
                      </button>
                      <button className="icon-btn bordered ccmv" aria-label={app.ad.x.moveUp} onClick={sr.up}>
                        <svg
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
                          <path d="M6 15l6-6 6 6" />
                        </svg>
                      </button>
                      <button
                        className="icon-btn bordered ccmv"
                        aria-label={app.ad.x.moveDown}
                        onClick={sr.down}
                      >
                        <svg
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
                      <button
                        className={`sw ${sr.swCls}`}
                        role="switch"
                        aria-checked={sr.vis}
                        aria-label={sr.swLabel}
                        onClick={sr.toggle}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="sect">
              <div className="hphead">
                <h2 className="serif" style={{ fontSize: '22px', fontWeight: '500', margin: '0' }}>
                  {app.ad.x.cc.waysHead}
                </h2>
                <div className="hpbtns">
                  <span className="mute" style={{ fontSize: '13px', alignSelf: 'center' }}>
                    {app.wayCount}
                  </span>
                  <button className="btn btn-sm" onClick={app.addWay}>
                    {app.ad.x.cc.addWay}
                  </button>
                </div>
              </div>
              <p className="mute" style={{ margin: '6px 0 12px' }}>
                {app.ad.x.cc.waysDesc}
              </p>
              <div className="cclist">
                {app.wayRows.map((wr, i) => (
                  <div key={i} className="card ccrow">
                    <div className="ccicon">
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d={wr.icon} />
                      </svg>
                    </div>
                    <div className="ccbody">
                      <div className="cctitle">
                        <span className="ccnum">{wr.num}</span>
                        <strong>{wr.title}</strong>
                        {wr.hidden && <span className="badge st-REFUNDED">{app.ad.x.cc.hiddenTag}</span>}
                      </div>
                      <p className="mute ccsub">{wr.sub}</p>
                    </div>
                    <div className="ccctl">
                      <button className="btn btn-ghost btn-sm" onClick={wr.edit}>
                        {app.ad.x.edit}
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={wr.remove}>
                        {app.ad.x.del}
                      </button>
                      <button className="icon-btn bordered ccmv" aria-label={app.ad.x.moveUp} onClick={wr.up}>
                        <svg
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
                          <path d="M6 15l6-6 6 6" />
                        </svg>
                      </button>
                      <button
                        className="icon-btn bordered ccmv"
                        aria-label={app.ad.x.moveDown}
                        onClick={wr.down}
                      >
                        <svg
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
                      <button
                        className={`sw ${wr.swCls}`}
                        role="switch"
                        aria-checked={wr.vis}
                        aria-label={wr.swLabel}
                        onClick={wr.toggle}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            </>
            )}
            <div className="sect">
              <h2 className="serif" style={{ fontSize: '22px', fontWeight: '500' }}>
                {app.ad.banHead}
              </h2>
              <p className="mute" style={{ margin: '0 0 12px' }}>
                {app.ad.banDesc}
              </p>
              <div className="card panel" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {app.bannerRows.map((b, i) => (
                  <div
                    key={i}
                    style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}
                  >
                    <input
                      className="input"
                      style={{ flex: '1 1 220px' }}
                      aria-label={app.ad.banEnAria}
                      value={b.en}
                      onChange={b.onEn}
                      onBlur={b.save}
                    />{' '}
                    <input
                      className="input"
                      lang="km"
                      style={{ flex: '1 1 220px' }}
                      aria-label={app.ad.banKmAria}
                      value={b.km}
                      onChange={b.onKm}
                      onBlur={b.save}
                    />{' '}
                    <button
                      className={`sw ${b.swCls}`}
                      role="switch"
                      aria-checked={b.active}
                      aria-label={b.swLabel}
                      onClick={b.toggle}
                    />{' '}
                    <button className="btn btn-ghost btn-sm" onClick={b.remove}>
                      {app.ad.remove}
                    </button>
                  </div>
                ))}

                <div>
                  <button className="btn btn-ghost btn-sm" onClick={app.addBanner}>
                    {app.ad.addBanner}
                  </button>
                </div>
              </div>
            </div>
            <div className="sect">
              <div className="hphead">
                <h2 className="serif" style={{ fontSize: '22px', fontWeight: '500', margin: '0' }}>
                  {app.ad.x.cc.pagesHead}
                </h2>
                <div className="hpbtns">
                  <span className="mute" style={{ fontSize: '13px', alignSelf: 'center' }}>
                    {app.pageCount}
                  </span>
                  <button className="btn btn-sm" onClick={app.addPage}>
                    {app.ad.x.cc.addPage}
                  </button>
                </div>
              </div>
              <p className="mute" style={{ margin: '6px 0 12px' }}>
                {app.ad.x.cc.pagesDesc}
              </p>
              <div className="cclist">
                {app.pageRows.map((pr, i) => (
                  <div key={i} className="card ccrow">
                    <div className="ccicon">
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7" />
                      </svg>
                    </div>
                    <div className="ccbody">
                      <div className="cctitle">
                        <span className="ccnum">{pr.num}</span>
                        <strong>{pr.title}</strong>
                        {pr.hidden && <span className="badge st-REFUNDED">{app.ad.x.cc.hiddenTag}</span>}
                      </div>
                      <p className="mute ccsub">{pr.sub}</p>
                    </div>
                    <div className="ccctl">
                      <button className="btn btn-ghost btn-sm" onClick={pr.edit}>
                        {app.ad.x.edit}
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={pr.remove}>
                        {app.ad.x.del}
                      </button>
                      <button className="icon-btn bordered ccmv" aria-label={app.ad.x.moveUp} onClick={pr.up}>
                        <svg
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
                          <path d="M6 15l6-6 6 6" />
                        </svg>
                      </button>
                      <button
                        className="icon-btn bordered ccmv"
                        aria-label={app.ad.x.moveDown}
                        onClick={pr.down}
                      >
                        <svg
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
                      <button
                        className={`sw ${pr.swCls}`}
                        role="switch"
                        aria-checked={pr.vis}
                        aria-label={pr.swLabel}
                        onClick={pr.toggle}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <UserManagement />
        <DelivererManagement />
        <ThemeTemplateSelector />
        {/* Review moderation is demo-only: reviews are out of scope for the MVP */}
        {app.tabStore && !app.apiMode && (
          <div>
            <div className="sect">
              <h2 className="serif" style={{ fontSize: '22px', fontWeight: '500' }}>
                {app.ad.revHead}
              </h2>
              <p className="mute" style={{ margin: '0 0 12px' }}>
                {app.ad.revDesc}
              </p>
              <ReviewModeration />
            </div>
          </div>
        )}

        {app.tabSettings && (
          <div className="setgrid">
            <section className="card setcard">
              <header className="sethd">
                <h2 className="serif">{app.ad.shipHead}</h2>
                <p className="mute">{app.ad.shipNote}</p>
              </header>
              <div role="table" aria-label={app.ad.shipAria}>
                <div className="r g-ship h" role="row">
                  <span role="columnheader">{app.ad.hProv}</span>
                  <span role="columnheader">{app.ad.hFee}</span>
                </div>
                {app.rateRows.map((r, i) => (
                  <Fragment key={i}>
                    <div className="r g-ship" role="row">
                      <span role="cell" style={{ fontWeight: '600' }}>
                        {r.name}
                      </span>
                      <input
                        id={r.f.id}
                        className={r.f.cls}
                        aria-label={r.label}
                        aria-invalid={r.f.invalid}
                        aria-describedby={r.f.describedBy}
                        inputMode="decimal"
                        value={r.fee}
                        onChange={r.onFee}
                      />
                    </div>
                    <FieldError f={r.f} />
                  </Fragment>
                ))}
                {app.distRows.length > 0 && (
                  <div className="r g-ship h" role="row" style={{ marginTop: '12px' }}>
                    <span role="columnheader">{app.ad.x.distHead}</span>
                    <span role="columnheader">{app.ad.hFee}</span>
                  </div>
                )}
                {app.distRows.map((r, i) => (
                  <Fragment key={'d' + i}>
                    <div className="r g-ship" role="row">
                      <span role="cell" style={{ fontWeight: '600' }}>
                        {r.name}
                      </span>
                      <input
                        id={r.f.id}
                        className={r.f.cls}
                        aria-label={r.label}
                        aria-invalid={r.f.invalid}
                        aria-describedby={r.f.describedBy}
                        inputMode="decimal"
                        value={r.fee}
                        onChange={r.onFee}
                      />
                    </div>
                    <FieldError f={r.f} />
                  </Fragment>
                ))}
              </div>
              <div className="setbody">
                <div className="fld">
                  <label className="lbl" htmlFor={app.setF.freeThr.id}>
                    {app.ad.freeThr}
                  </label>
                  <input
                    id={app.setF.freeThr.id}
                    className={app.setF.freeThr.cls}
                    inputMode="decimal"
                    aria-invalid={app.setF.freeThr.invalid}
                    aria-describedby={app.setF.freeThr.describedBy}
                    value={app.freeThr}
                    onChange={app.onFree}
                  />
                  <FieldError f={app.setF.freeThr} />
                  <p className="mute sethint">{app.ad.x.thrNote}</p>
                </div>
              </div>
            </section>
            <section className="card setcard">
              <header className="sethd">
                <h2 className="serif">{app.ad.payHead}</h2>
                <p className="mute">{app.ad.x.payNote}</p>
              </header>
              <div className="setbody">
                {app.payRows.map((m, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: '700' }}>{m.label}</div>
                      <div className="mute" style={{ fontSize: '13px' }}>
                        {m.desc}
                      </div>
                    </div>
                    <button
                      className={`sw ${m.swCls}`}
                      role="switch"
                      aria-checked={m.on}
                      aria-label={m.swLabel}
                      onClick={m.toggle}
                    />
                  </div>
                ))}

                <div className="fld">
                  <label className="lbl" htmlFor={app.setF.payTimeout.id}>
                    {app.ad.timeout}
                  </label>
                  <input
                    id={app.setF.payTimeout.id}
                    className={app.setF.payTimeout.cls}
                    inputMode="numeric"
                    aria-invalid={app.setF.payTimeout.invalid}
                    aria-describedby={app.setF.payTimeout.describedBy}
                    value={app.timeoutStr}
                    onChange={app.onTimeout}
                  />
                  <FieldError f={app.setF.payTimeout} />
                </div>
                <p className="mute sethint">{app.ad.timeoutNote}</p>
              </div>
            </section>
            <section className="card setcard">
              <header className="sethd">
                <h2 className="serif">{app.ad.x.curHead}</h2>
                <p className="mute">{app.ad.x.curNote}</p>
              </header>
              <div className="setbody">
                <div className="fld">
                  <label className="lbl" htmlFor={app.setF.khrRate.id}>
                    {app.ad.khrRate}
                  </label>
                  <input
                    id={app.setF.khrRate.id}
                    className={app.setF.khrRate.cls}
                    inputMode="numeric"
                    aria-invalid={app.setF.khrRate.invalid}
                    aria-describedby={app.setF.khrRate.describedBy}
                    value={app.khrRateStr}
                    onChange={app.onKhr}
                  />
                  <FieldError f={app.setF.khrRate} />
                </div>
              </div>
            </section>
            <section className="card setcard">
              <header className="sethd">
                <h2 className="serif">{app.ad.x.socHead}</h2>
                <p className="mute">{app.ad.x.socNote}</p>
              </header>
              <div className="setbody">
                {app.socRows.map((r) => (
                  <div className="fld" key={r.key}>
                    <label className="lbl" htmlFor={r.id}>
                      {r.label}
                    </label>
                    <input
                      id={r.id}
                      className={r.cls}
                      type="url"
                      inputMode="url"
                      placeholder="https://"
                      aria-invalid={r.bad}
                      value={r.value}
                      onChange={r.onChange}
                    />
                    <FieldError f={{ msg: r.bad ? r.err : '', errId: r.id + '-err' }} />
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    className="btn"
                    disabled={!app.socDirty || app.socBad || app.socBusy}
                    onClick={app.saveSocial}
                  >
                    {app.ad.x.socSave}
                  </button>
                </div>
              </div>
            </section>
            <section className="card setcard setsavecard">
              <div className="setsaverow">
                <p className="mute sethint" style={{ margin: '0' }}>
                  {app.setDirty ? app.ad.x.setUnsaved : app.ad.x.setNoChange}
                </p>
                <button className="btn" disabled={!app.setDirty || app.setBad || app.setBusy} onClick={app.saveSettings}>
                  {app.ad.x.setSave}
                </button>
              </div>
            </section>
          </div>
        )}

        {app.tabReports && (
          <div>
            <div className="kpis">
              {app.repKpis.map((k, i) => (
                <div key={i} className="card kpi">
                  <div className="mute" style={{ fontSize: '13px', fontWeight: '600' }}>
                    {k.label}
                  </div>
                  <div style={{ fontSize: '28px', fontWeight: '700', lineHeight: '1.2' }}>{k.value}</div>
                  <div className="mute" style={{ fontSize: '13px' }}>
                    {k.note}
                  </div>
                </div>
              ))}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit,minmax(340px,1fr))',
                gap: '20px',
              }}
            >
              <div className="card panel">
                <h2 className="serif" style={{ margin: '0 0 14px', fontSize: '20px', fontWeight: '500' }}>
                  {app.ad.pByStatus}
                </h2>
                <div className="rep">
                  {app.repStatus.map((b, i) => (
                    <div key={i} className="repr">
                      <span>{b.label}</span>
                      <div className="track">
                        <div className="fill" style={app.toStyle(`width:${b.pct}`)} />
                      </div>
                      <span style={{ textAlign: 'right', fontWeight: '600' }}>{b.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card panel">
                <h2 className="serif" style={{ margin: '0 0 14px', fontSize: '20px', fontWeight: '500' }}>
                  {app.ad.pByPay}
                </h2>
                <div className="rep">
                  {app.repPay.map((b, i) => (
                    <div key={i} className="repr">
                      <span>{b.label}</span>
                      <div className="track">
                        <div className="fill" style={app.toStyle(`width:${b.pct}`)} />
                      </div>
                      <span style={{ textAlign: 'right', fontWeight: '600' }}>{b.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card panel">
                <h2 className="serif" style={{ margin: '0 0 14px', fontSize: '20px', fontWeight: '500' }}>
                  {app.ad.pTop}
                </h2>
                <div className="rep">
                  {app.repTop.map((b, i) => (
                    <div key={i} className="repr">
                      <span>{b.label}</span>
                      <div className="track">
                        <div className="fill" style={app.toStyle(`width:${b.pct}`)} />
                      </div>
                      <span style={{ textAlign: 'right', fontWeight: '600' }}>{b.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card panel">
                <h2 className="serif" style={{ margin: '0 0 14px', fontSize: '20px', fontWeight: '500' }}>
                  {app.ad.pByProv}
                </h2>
                <div className="rep">
                  {app.repProv.map((b, i) => (
                    <div key={i} className="repr">
                      <span>{b.label}</span>
                      <div className="track">
                        <div className="fill" style={app.toStyle(`width:${b.pct}`)} />
                      </div>
                      <span style={{ textAlign: 'right', fontWeight: '600' }}>{b.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export function OrderDetailModal() {
  const app = useOrders();

  if (!app.aoOpen) return null;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={app.ao.id}>
      <button className="scrim" aria-label={app.ad.close} onClick={app.closeAo} />
      <div className="modal dlgwide" style={{ width: 'min(720px,100%)' }}>
        <div
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}
        >
          <div>
            <h2 className="serif" style={{ margin: '0', fontSize: '26px', fontWeight: '500' }}>
              {app.ad.orderNLabel}
            </h2>
            <div className="mute" style={{ marginTop: '4px' }}>
              {app.ao.customer} · {app.ao.date} · {app.ao.phone}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span className={`badge ${app.ao.stCls}`}>{app.ao.statusLabel}</span>
            <button className="icon-btn" aria-label={app.ad.close} onClick={app.closeAo}>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#2D2628"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2,minmax(0,1fr))',
            gap: '16px',
            marginTop: '18px',
          }}
        >
          <div>
            <span className="lbl">{app.ad.shipTo}</span>
            <div style={{ fontWeight: '600' }}>
              {app.ao.distText}, {app.ao.province}
            </div>
            <div>{app.ao.address}</div>
            {app.ao.hasNote && (
              <div className="mute">
                {app.ad.notesLbl}: {app.ao.note}
              </div>
            )}

            {app.ao.hasPin && (
              <div className="mute">
                {app.ad.pinLbl}: {app.ao.pin}
              </div>
            )}

            {app.ao.hasMap && (
              <a className="linkbtn" href={app.ao.mapUrl} target="_blank" rel="noopener noreferrer">
                {app.ad.mapOpen}
              </a>
            )}
          </div>
          <div>
            <span className="lbl">{app.ad.hPayment}</span>
            <div>{app.ao.payText}</div>
            <div className="mute">{app.ao.paidText}</div>
          </div>
        </div>
        <div
          style={{ marginTop: '14px', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}
        >
          <span className="lbl" style={{ margin: '0' }}>
            {app.ui.fulfilLbl}
          </span>
          <span className="badge st-CONFIRMED">{app.ui.fulfilVal}</span>
          <span className={`badge ${app.ao.dlvCls}`}>{app.ao.dlvLabel}</span>
        </div>
        <div style={{ marginTop: '16px' }}>
          <span className="lbl">{app.ad.items}</span>{' '}
          {app.ao.lines.map((l, i) => (
            <div key={i} className="oline" style={{ padding: '6px 0' }}>
              <div className="thumb">
                <svg viewBox="0 0 200 240" aria-hidden="true">
                  <path
                    d={l.path}
                    fill={l.hex}
                    stroke="#2D2628"
                    strokeOpacity=".35"
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                </svg>
                {l.hasImg && <img className="pxi" src={l.img} alt="" />}
              </div>
              <div style={{ flex: '1' }}>
                <div style={{ fontWeight: '600' }}>{l.name}</div>
                <div className="mute" style={{ fontSize: '13px' }}>
                  {l.meta}
                </div>
              </div>
              <div style={{ fontWeight: '600' }}>{l.priceText}</div>
            </div>
          ))}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
            <span className="mute">{app.ad.shipping}</span>
            <span>{app.ao.shipText}</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontWeight: '700',
              fontSize: '18px',
              marginTop: '4px',
            }}
          >
            <span>{app.ad.hTotal}</span>
            <span>{app.ao.totalText}</span>
          </div>
        </div>
        {app.ao.isApi && (
          <div style={{ marginTop: '16px' }}>
            <span className="lbl">{app.apiText.deliverer}</span>{' '}
            {app.ao.canPickDeliverer ? (
              <>
                <select
                  className="input"
                  aria-label={app.apiText.deliverer}
                  value={app.ao.delivererId}
                  onChange={app.aoPickDeliverer}
                >
                  <option value="">{app.apiText.choose}</option>
                  {app.deliverers.map((d) => (
                    <option key={d.id} value={String(d.id)}>
                      {d.full_name} · {d.phone}
                    </option>
                  ))}
                </select>
                <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
                  <input
                    id={app.newDlF.name.id}
                    className={app.newDlF.name.cls}
                    style={{ flex: '1 1 140px' }}
                    aria-label={app.apiText.name}
                    aria-invalid={app.newDlF.name.invalid}
                    aria-describedby={app.newDlF.name.describedBy}
                    placeholder={app.apiText.name}
                    value={app.newDl.name}
                    onChange={app.onNewDlName}
                  />
                  <input
                    id={app.newDlF.phone.id}
                    className={app.newDlF.phone.cls}
                    style={{ flex: '1 1 120px' }}
                    type="tel"
                    inputMode="tel"
                    aria-label={app.apiText.phone}
                    aria-invalid={app.newDlF.phone.invalid}
                    aria-describedby={app.newDlF.phone.describedBy}
                    placeholder={app.apiText.phone}
                    value={app.newDl.phone}
                    onChange={app.onNewDlPhone}
                    onBlur={app.onNewDlPhoneBlur}
                  />
                  <button className="btn btn-ghost btn-sm" onClick={app.aoAddDeliverer}>
                    {app.apiText.addDeliverer}
                  </button>
                </div>
                <FieldError f={app.newDlF.name} />
                <FieldError f={app.newDlF.phone} />
              </>
            ) : (
              <div>{app.ao.delivererName || '—'}</div>
            )}
            {app.aoDlTg && (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginTop: '8px' }}>
                {app.aoDlTg.connected ? (
                  <span className="mute">✅ {app.apiText.tgLinked}</span>
                ) : (
                  <>
                    <span className="mute">📵 {app.apiText.tgNotLinked}</span>
                    <button className="btn btn-ghost btn-sm" onClick={app.aoDlTgLink}>
                      🔗 {app.apiText.tgLink}
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={app.aoDlTgCheck}>
                      ↻ {app.apiText.tgCheck}
                    </button>
                  </>
                )}
                {app.aoDlTg.url && (
                  <div className="mute" style={{ width: '100%', wordBreak: 'break-all' }}>
                    {app.apiText.tgHint}{' '}
                    <a href={app.aoDlTg.url} target="_blank" rel="noreferrer">
                      {app.aoDlTg.url}
                    </a>
                  </div>
                )}
              </div>
            )}
            {app.ao.attemptsText && <div className="mute">{app.ao.attemptsText}</div>}
          </div>
        )}
        <div style={{ marginTop: '16px' }}>
          <div className="aotrack">
            {app.ao.showSteps && (
              <div>
                <span className="lbl">{app.ad.hDelivery}</span>
                <div className="vstep" role="list" aria-label={app.ui.tracking}>
                  {app.ao.steps.map((t, i) => (
                    <div key={i} className={`vs ${t.cls}`} role="listitem" aria-current={t.cur}>
                      <span className="vsn" aria-hidden="true" />
                      <div className="vst">
                        <div className="vsh">{t.title}</div>
                        <div className="vss">{t.sub}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <span className="lbl">{app.ad.history}</span>
              <div className="vstep sm" role="list" aria-label={app.ad.history}>
                {app.ao.history.map((h, i) => (
                  <div key={i} className={`vs ${h.cls}`} role="listitem" aria-current={h.cur}>
                    <span className="vsn" aria-hidden="true" />
                    <div className="vst">
                      <div className="vsh">{h.label}</div>
                      <div className="vss">{h.at}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '20px' }}>
          {app.ao.canAdvance && (
            <button className="btn" onClick={app.aoAdvance}>
              {app.ao.advText}
            </button>
          )}{' '}
          {app.ao.canMarkPaid && (
            <button className="btn btn-ghost" onClick={app.aoMarkPaid}>
              {app.ad.markPaid}
            </button>
          )}{' '}
          {app.ao.isShipped && (
            <button className="btn btn-ghost" onClick={app.aoTg}>
              {app.ad.x.tgMsg}
            </button>
          )}{' '}
          {app.ao.canFail && (
            <button className="btn btn-ghost" onClick={app.aoFailed}>
              {app.apiText.failed}
            </button>
          )}{' '}
          {app.ao.isApi && app.ao.canCancel && (
            <button className="btn btn-ghost" onClick={app.aoCancel}>
              {app.apiText.cancel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function TelegramDispatchModal() {
  const app = useOrders();

  if (!app.tgOpen) return null;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={app.ad.x.tgTitle}>
      <button className="scrim" aria-label={app.ad.x.tgClose} onClick={app.closeTg} />
      <div className="modal tgmodal" style={{ width: 'min(560px,100%)' }}>
        <div
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}
        >
          <div>
            <h2 className="serif" style={{ margin: '0', fontSize: '24px', fontWeight: '500' }}>
              {app.ad.x.tgTitle}
            </h2>
            <p className="mute" style={{ margin: '4px 0 0', fontSize: '13.5px' }}>
              {app.tgSubT}
            </p>
          </div>
          <button className="icon-btn" aria-label={app.ad.x.tgClose} onClick={app.closeTg}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <pre className="tgmsg">{app.tgMsgStr}</pre>
        <div className="tgact">
          <button className="btn btn-ghost" onClick={app.copyTg}>
            <svg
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
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M5 15V5a2 2 0 012-2h10" />
            </svg>
            <span>{app.ad.x.tgCopy}</span>
          </button>{' '}
          <a className="btn tgsend" href={app.tgShare} target="_blank" rel="noopener noreferrer">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M21.5 3.6L2.9 10.8c-1.3.5-1.3 1.2-.2 1.5l4.8 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.4-1.5zM8.6 13.4l9.6-6.1c.5-.3.9-.1.5.2l-8.1 7.3-.3 3.4-1.7-4.8z" />
            </svg>
            <span>{app.ad.x.tgSend}</span>
          </a>
        </div>
        <div className="fld" style={{ marginTop: '16px' }}>
          <label className="lbl" htmlFor="tg-note">
            {app.ad.x.tgConfLbl}
          </label>
          <input
            id="tg-note"
            className="input"
            placeholder={app.ad.x.tgConfPh}
            value={app.tgNote}
            onChange={app.onTgNote}
          />
        </div>
        <div className="tgact" style={{ marginTop: '12px' }}>
          <button className="btn btn-ghost" onClick={app.saveTgNote}>
            {app.ad.x.tgSave}
          </button>{' '}
          {app.tgCanDone && (
            <button className="btn" onClick={app.tgComplete}>
              {app.ad.x.tgDone}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ContentEditorModal() {
  const app = useApp();

  if (!app.edOpen) return null;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={app.edv.title}>
      <button className="scrim" aria-label={app.ad.close} onClick={app.closeEd} />
      <div className="modal dlgwide" style={{ width: 'min(720px,100%)' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <h2 className="serif" style={{ margin: '0', fontSize: '26px', fontWeight: '500' }}>
            {app.edv.title}
          </h2>
          <button className="icon-btn" aria-label={app.ad.close} onClick={app.closeEd}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {app.edv.isSlide && (
            <div className="edslide">
              <div className="edprev">
                <span className="ccmini big">
                  <span className={`pframe ${app.edv.prevFrame} ${app.edv.prevBg}`}>
                    <span className="pk">
                      <img
                        className={`pho ${app.edv.prevPc}`}
                        src={app.edv.prevSrc}
                        alt=""
                        style={app.toStyle(app.edv.prevPs)}
                      />
                    </span>
                  </span>
                </span>
                <div className="edimgbtns">
                  <button className="btn btn-ghost btn-sm" onClick={app.upEdImg}>
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />
                    </svg>
                    <span>{app.ad.x.cc.upImg}</span>
                  </button>
                  <button className="btn btn-ghost btn-sm upbtn" onClick={app.cropSlideImg}>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M6 2v14a2 2 0 002 2h14M18 22V8a2 2 0 00-2-2H2" />
                    </svg>
                    <span>{app.ad.x.mx.crop}</span>
                  </button>
                  {app.edv.hasImg && (
                    <button className="linkbtn" style={{ fontSize: '12.5px' }} onClick={app.clearEdImg}>
                      {app.ad.x.cc.useModel}
                    </button>
                  )}
                </div>
                <p className="mute edimghint">{app.ad.x.cc.imgHint}</p>
              </div>
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: '14px', flex: '1', minWidth: '0' }}
              >
                <div className="formgrid">
                  <div className="fld">
                    <label className="lbl" htmlFor={app.edF.slides.id}>
                      {app.ad.x.cc.capEn}
                    </label>
                    <input
                      id={app.edF.slides.id}
                      className={app.edF.slides.cls}
                      aria-invalid={app.edF.slides.invalid}
                      aria-describedby={app.edF.slides.describedBy}
                      value={app.edv.en}
                      onChange={app.onEdEn}
                    />
                    <FieldError f={app.edF.slides} />
                  </div>{' '}
                  <div className="fld">
                    <label className="lbl" htmlFor="ed-ckm">
                      {app.ad.x.cc.capKm}
                    </label>
                    <input id="ed-ckm" className="input" lang="km" value={app.edv.km} onChange={app.onEdKm} />
                  </div>
                </div>
                <div className="formgrid3">
                  <div className="fld">
                    <label className="lbl" htmlFor="ed-frame">
                      {app.ad.x.cc.frame}
                    </label>
                    <select id="ed-frame" className="input" value={app.edv.frame} onChange={app.onEdFrame}>
                      {app.edv.frameOpts.map((o, i) => (
                        <option key={i} value={o.v}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>{' '}
                  <div className="fld">
                    <label className="lbl" htmlFor="ed-bg">
                      {app.ad.x.cc.bgL}
                    </label>
                    <select id="ed-bg" className="input" value={app.edv.bg} onChange={app.onEdBg}>
                      {app.edv.bgOpts.map((o, i) => (
                        <option key={i} value={o.v}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>{' '}
                  <div className="fld">
                    <label className="lbl" htmlFor="ed-pose">
                      {app.ad.x.cc.pose}
                    </label>
                    <select id="ed-pose" className="input" value={app.edv.poseS} onChange={app.onEdPose}>
                      {app.edv.poseOpts.map((o, i) => (
                        <option key={i} value={o.v}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}{' '}
          {app.edv.isWay && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="formgrid">
                <div className="fld">
                  <label className="lbl" htmlFor={app.edF.ways.id}>
                    {app.ad.x.cc.titleEn}
                  </label>
                  <input
                    id={app.edF.ways.id}
                    className={app.edF.ways.cls}
                    aria-invalid={app.edF.ways.invalid}
                    aria-describedby={app.edF.ways.describedBy}
                    value={app.edv.en}
                    onChange={app.onEdEn}
                  />
                  <FieldError f={app.edF.ways} />
                </div>{' '}
                <div className="fld">
                  <label className="lbl" htmlFor="ed-tkm">
                    {app.ad.x.cc.titleKm}
                  </label>
                  <input id="ed-tkm" className="input" lang="km" value={app.edv.km} onChange={app.onEdKm} />
                </div>
              </div>
              <div className="formgrid">
                <div className="fld">
                  <label className="lbl" htmlFor="ed-sen">
                    {app.ad.x.cc.subEn}
                  </label>
                  <input id="ed-sen" className="input" value={app.edv.sen} onChange={app.onEdSen} />
                </div>{' '}
                <div className="fld">
                  <label className="lbl" htmlFor="ed-skm">
                    {app.ad.x.cc.subKm}
                  </label>
                  <input id="ed-skm" className="input" lang="km" value={app.edv.skm} onChange={app.onEdSkm} />
                </div>
              </div>
              <div className="formgrid">
                <div className="fld">
                  <label className="lbl" htmlFor="ed-target">
                    {app.ad.x.cc.target}
                  </label>
                  <select id="ed-target" className="input" value={app.edv.target} onChange={app.onEdTarget}>
                    {app.edv.targetOpts.map((o, i) => (
                      <option key={i} value={o.v}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>{' '}
                <div className="edicorow">
                  <div className="fld">
                    <label className="lbl" htmlFor="ed-icon">
                      {app.ad.x.cc.icon}
                    </label>
                    <select id="ed-icon" className="input" value={app.edv.icon} onChange={app.onEdIcon}>
                      {app.edv.iconOpts.map((o, i) => (
                        <option key={i} value={o.v}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <span className="ccicon">
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d={app.edv.prevIcon} />
                    </svg>
                  </span>
                </div>
              </div>
            </div>
          )}{' '}
          {app.edv.isPage && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="formgrid">
                <div className="fld">
                  <label className="lbl" htmlFor={app.edF.ten.id}>
                    {app.ad.x.cc.titleEn}
                  </label>
                  <input
                    id={app.edF.ten.id}
                    className={app.edF.ten.cls}
                    aria-invalid={app.edF.ten.invalid}
                    aria-describedby={app.edF.ten.describedBy}
                    value={app.edv.ten}
                    onChange={app.onEdTen}
                  />
                  <FieldError f={app.edF.ten} />
                </div>{' '}
                <div className="fld">
                  <label className="lbl" htmlFor="ed-ptkm">
                    {app.ad.x.cc.titleKm}
                  </label>
                  <input
                    id="ed-ptkm"
                    className="input"
                    lang="km"
                    value={app.edv.tkm}
                    onChange={app.onEdTkm}
                  />
                </div>
              </div>
              <div className="formgrid">
                <div className="fld">
                  <label className="lbl" htmlFor={app.edF.ben.id}>
                    {app.ad.x.cc.bodyEn}
                  </label>
                  <textarea
                    id={app.edF.ben.id}
                    className={app.edF.ben.cls}
                    style={{ minHeight: '150px' }}
                    aria-invalid={app.edF.ben.invalid}
                    aria-describedby={app.edF.ben.describedBy}
                    value={app.edv.ben}
                    onChange={app.onEdBen}
                  />
                  <FieldError f={app.edF.ben} />
                </div>{' '}
                <div className="fld">
                  <label className="lbl" htmlFor="ed-bkm">
                    {app.ad.x.cc.bodyKm}
                  </label>
                  <textarea
                    id="ed-bkm"
                    className="input"
                    lang="km"
                    style={{ minHeight: '150px' }}
                    value={app.edv.bkm}
                    onChange={app.onEdBkm}
                  />
                </div>
              </div>
            </div>
          )}

          <p className="mute" style={{ margin: '0', fontSize: '12.5px' }}>
            {app.ad.x.cc.khOpt}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              className={`sw ${app.edv.swCls}`}
              role="switch"
              aria-checked={app.edv.vis}
              aria-label={app.ad.x.visibleLbl}
              onClick={app.toggleEdVis}
            />
            <span>{app.ad.x.visibleLbl}</span>
          </div>
          {app.edv.hasErr && (
            <p className="err" role="alert" style={{ margin: '0' }}>
              {app.edv.err}
            </p>
          )}

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button className="btn btn-ghost" onClick={app.closeEd}>
              {app.ad.x.cc.cancel}
            </button>
            <button className="btn" onClick={app.saveEd}>
              {app.edv.cta}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
