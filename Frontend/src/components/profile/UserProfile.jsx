import useApp from '../../hooks/useApp';
import FieldError from '../common/FieldError';
import PhnomPenhMapPin from '../checkout/PhnomPenhMapPin';
import MyOrders from './MyOrders';
import AutoLocate from '../common/AutoLocate';
import TelegramConnect from './TelegramConnect';

export default function UserProfile() {
  const app = useApp();

  if (!app.pageProfile) return null;

  return (
    <section className="shop prof2" style={{ minHeight: '70vh' }}>
      <div className="wrap profwrap">
        <div className={`pcover pcrail ${app.avCls}`}>
          <span className="pcrod" aria-hidden="true" />
          <div className="pcbg" aria-hidden="true">
            <span className="pcb1" />
            <span className="pcb2" />
          </div>
          <div className="pcmain">
            <span className={`profav big ${app.avCls}`} aria-hidden="true">
              {app.initial}
            </span>
            <div className="profid">
              <span className="pchip">
                <span className="dot" />
                {app.ad.x.pf.member}
              </span>
              <h2 className="serif">{app.prof.name}</h2>
              <p>{app.prof.email}</p>
              <p className="pcpieces">{app.profPiecesText}</p>
            </div>
            {app.profPieces.length > 0 && (
              <div className="pchang" aria-hidden="true">
                {app.profPieces.map((pc) => (
                  <span key={pc.key} className="pchangit" title={pc.label}>
                    <img src={pc.img} alt="" loading="lazy" draggable={false} />
                  </span>
                ))}
              </div>
            )}
            <button className="btn pcedit" onClick={app.openEp}>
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
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" />
              </svg>
              <span>{app.ad.x.pf.edit}</span>
            </button>
          </div>
        </div>
        <div className="pstats2">
          {app.profStats2.map((x, i) => (
            <button key={i} className={`pstat2 ${x.tone}`} onClick={x.go}>
              <span className="psic">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={x.icon} />
                </svg>
              </span>
              <span className="psn">{x.n}</span>
              <span className="psl">{x.l}</span>
            </button>
          ))}
        </div>
        <div className="prof2grid">
          <div className="pcard">
            <h3>{app.ad.x.profSub}</h3>
            <div className="prow">
              <span className="pri">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6" />
                </svg>
              </span>
              <div>
                <span className="prl">{app.ui.fullName}</span>
                <span className="prv">{app.prof.name}</span>
              </div>
            </div>
            <div className="prow">
              <span className="pri">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 6h16v12H4zM4 7l8 6 8-6" />
                </svg>
              </span>
              <div>
                <span className="prl">{app.ad.x.email}</span>
                <span className="prv">{app.prof.email}</span>
              </div>
              <span className="pverif">{app.ad.x.pf.verified}</span>
            </div>
            <div className="prow">
              <span className="pri">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 5h9M8.5 3v2M6 5c.5 3 2.5 5.5 5 6.5M11 5c-.6 3.4-3 6.3-6 7.5M13 21l4-9 4 9M14.5 18h5" />
                </svg>
              </span>
              <div>
                <span className="prl">{app.ad.x.pf.langT}</span>
                <span className="prv">{app.langName}</span>
              </div>
              <div className="plangseg" role="group" aria-label={app.ad.x.pf.langT}>
                <button className={app.langEnCls} aria-pressed={app.langEnCls === 'on'} onClick={app.setLangEn}>
                  EN
                </button>
                <button className={app.langKmCls} aria-pressed={app.langKmCls === 'on'} onClick={app.setLangKm}>
                  ខ្មែរ
                </button>
              </div>
            </div>
            {!app.apiMode && (
              <div className="prow">
                <span className="pri">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" />
                  </svg>
                </span>
                <div>
                  <span className="prl">{app.ui.defLoc}</span>
                  <span className="prv">{app.profLocText}</span>
                </div>
                {app.hasProfMap && (
                  <a className="pmap" href={app.profMapUrl} target="_blank" rel="noopener noreferrer">
                    {app.ad.x.mMap}
                  </a>
                )}
              </div>
            )}
            {app.apiMode && <TelegramConnect />}
          </div>
          <div className="pcard">
            <h3>{app.ad.x.pf.shortcuts}</h3>
            <button className="plink" onClick={app.goOrdersP}>
              <span className="pri">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 8h14l-1 12H6L5 8zM9 8a3 3 0 016 0" />
                </svg>
              </span>
              <span className="plt">
                <strong>{app.ad.x.toOrders}</strong>
                <small>{app.ad.x.pf.ordersSub}</small>
              </span>
              <svg
                className="chev"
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
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>{' '}
            <button className="plink" onClick={app.goWishP}>
              <span className="pri">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />
                </svg>
              </span>
              <span className="plt">
                <strong>{app.ad.x.toWish}</strong>
                <small>{app.ad.x.pf.wishSub}</small>
              </span>
              <svg
                className="chev"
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
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>{' '}
            {!app.apiMode && (
              <button className="plink" onClick={app.goAddrP}>
                <span className="pri">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6" />
                  </svg>
                </span>
                <span className="plt">
                  <strong>{app.ad.x.toAddr}</strong>
                  <small>{app.ad.x.pf.addrSub}</small>
                </span>
                <svg
                  className="chev"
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
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            )}
            <button className="plink" onClick={app.openEp}>
              <span className="pri">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="5" y="11" width="14" height="10" rx="2.5" />
                  <path d="M8 11V8a4 4 0 018 0v3" />
                </svg>
              </span>
              <span className="plt">
                <strong>{app.ad.x.pf.pwT}</strong>
                <small>{app.ad.x.pf.pwSub}</small>
              </span>
              <svg
                className="chev"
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
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>
        <div className="psignout">
          <div>
            <span className="psoshort">{app.ad.x.pf.soShort}</span>
          </div>
          <button className={`btn sobtn ${app.soCls}`} aria-busy={app.soBusy} onClick={app.signOutP}>
            <span className="spin" aria-hidden="true" />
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
              <path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l-5-5 5-5M5 12h11" />
            </svg>
            <span>{app.soTxt}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

export function AccountPage() {
  const app = useApp();

  if (!app.pageAccount) return null;

  return (
    <section className="shop" style={{ minHeight: '70vh' }}>
      <div className="wrap">
        <div className="shophead" data-rv="">
          <div>
            <h2 className="serif h2">{app.ui.myAccount}</h2>
            <p className="mute" style={{ margin: '6px 0 0' }}>
              {app.acctHello}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button className="btn btn-ghost" onClick={app.openEp}>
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
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" />
              </svg>
              <span>{app.ui.editProfile}</span>
            </button>
            <button className="btn btn-ghost" onClick={app.backToShop}>
              {app.ui.continueShop}
            </button>
          </div>
        </div>
        <div className="acct">
          <nav className="acctnav" aria-label={app.ui.myAccount}>
            {app.acctNav.map((n, i) => (
              <button key={i} className={`anavbtn ${n.cls}`} aria-current={n.cur} onClick={n.go}>
                <span style={{ flex: '1' }}>{n.label}</span>
                {n.hasCount && <span className="badge st-PLACED">{n.count}</span>}
              </button>
            ))}{' '}
            <button className="signout" onClick={app.signOut}>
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
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                <path d="M16 17l5-5-5-5" />
                <path d="M21 12H9" />
              </svg>
              <span>{app.ui.signOut}</span>
            </button>
          </nav>
          <div>
            {app.tabProfile && (
              <div className="card panel" style={{ maxWidth: '640px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    flexWrap: 'wrap',
                    marginBottom: '16px',
                  }}
                >
                  <h3 className="serif" style={{ margin: '0', fontSize: '22px', fontWeight: '500' }}>
                    {app.ui.profile}
                  </h3>
                  <button className="btn btn-sm" onClick={app.openEp}>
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
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" />
                    </svg>
                    <span>{app.ui.editProfile}</span>
                  </button>
                </div>
                <div className="psum">
                  <div>
                    <span className="lbl">{app.ui.fullName}</span>
                    <div className="pval">{app.prof.name}</div>
                  </div>
                  <div>
                    <span className="lbl">{app.ui.phone}</span>
                    <div className="pval">{app.prof.phone}</div>
                  </div>
                  <div className="full">
                    <span className="lbl">{app.ui.email}</span>
                    <div className="pval">{app.prof.email}</div>
                    <span className="badge st-DELIVERED" style={{ marginTop: '6px' }}>
                      {app.ui.verified}
                    </span>
                  </div>
                  {!app.apiMode && (
                    <div className="full">
                      <span className="lbl">{app.ui.defLoc}</span>
                      <div className="pval">{app.profLocText}</div>
                      {app.hasProfMap && (
                        <a className="linkbtn" href={app.profMapUrl} target="_blank" rel="noopener noreferrer">
                          {app.ui.locOpen}
                        </a>
                      )}
                    </div>
                  )}
                  <div className="full">
                    <span className="lbl">{app.ui.noteLbl}</span>
                    <div className="pval">{app.profNote}</div>
                  </div>
                </div>
              </div>
            )}

            {app.tabAddr && (
              <div className="ad2">
                <div className="ad2head">
                  <h3 className="ad2t">{app.ad.x.adx.title}</h3>
                  <p className="mute">{app.ad.x.adx.sub}</p>
                </div>
                <div className="ad2grid">
                  <div className="ad2list">
                    {app.addrs.map((a, i) => (
                      <div key={i} className={`card ad2card env ${a.defCls}`}>
                        {a.isDef && (
                          <span className="envpost" aria-hidden="true">
                            TLC
                            <small>{app.ui.defaultTag}</small>
                          </span>
                        )}
                        <span className={`ad2ico ${a.defCls}`}>
                          {a.isHome && (
                            <svg
                              width="18"
                              height="18"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.9"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6" />
                            </svg>
                          )}

                          {a.notHome && (
                            <svg
                              width="18"
                              height="18"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.9"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M5 21V4h10v17M15 9h4v12M9 8h2M9 12h2M9 16h2M3 21h18" />
                            </svg>
                          )}
                          <span className="envcity">{app.ui.envCity}</span>
                        </span>
                        <div className="ad2info">
                          <div className="envto">{app.ui.envTo}</div>
                          <div className="ad2lbl">
                            {a.label}
                            {a.isDef && <span className="ad2def">{app.ui.defaultTag}</span>}
                          </div>
                          <div className="ad2line">{a.line}</div>
                          <div className="ad2coord">{a.locText}</div>
                        </div>
                        <div className="ad2acts">
                          {a.notDef && (
                            <button className="btn btn-ghost btn-sm" onClick={a.makeDef}>
                              {app.ui.setDefault}
                            </button>
                          )}{' '}
                          <button className="btn btn-ghost btn-sm" onClick={a.remove}>
                            {app.ui.remove}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="card ad2form">
                    <h3 className="ad2ft">{app.ui.addAddress}</h3>
                    <p className="ad2fs">{app.ad.x.adx.addSub}</p>
                    <div className="fld">
                      <label className="lbl" htmlFor={app.addrF.label.id}>
                        {app.ui.addrLabel}
                      </label>
                      <input
                        id={app.addrF.label.id}
                        className={app.addrF.label.cls}
                        placeholder={app.ad.x.adx.labelPh}
                        aria-invalid={app.addrF.label.invalid}
                        aria-describedby={app.addrF.label.describedBy}
                        value={app.newAddr.label}
                        onChange={app.onAddrLabel}
                        onBlur={app.onAddrLabelBlur}
                      />
                      <FieldError f={app.addrF.label} />
                    </div>
                    <div className="fld">
                      <label className="lbl" htmlFor={app.addrF.line.id}>
                        {app.ui.address}
                      </label>
                      <input
                        id={app.addrF.line.id}
                        className={app.addrF.line.cls}
                        placeholder={app.ad.x.adx.linePh}
                        autoComplete="street-address"
                        aria-invalid={app.addrF.line.invalid}
                        aria-describedby={app.addrF.line.describedBy}
                        value={app.newAddr.line}
                        onChange={app.onAddrLine}
                        onBlur={app.onAddrLineBlur}
                      />
                      <FieldError f={app.addrF.line} />
                    </div>
                    <div className="fld">
                      <label className="lbl" htmlFor={app.addrF.link.id}>
                        {app.ui.locPaste}
                      </label>
                      <div className="ep2ic">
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
                          <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />
                        </svg>
                        <input
                          id={app.addrF.link.id}
                          className={app.addrF.link.cls}
                          placeholder={app.ui.locPastePh}
                          aria-invalid={app.addrF.link.invalid}
                          aria-describedby={app.addrF.link.describedBy}
                          value={app.newAddr.link}
                          onChange={app.onAddrLink}
                          onBlur={app.onAddrLinkBlur}
                        />
                      </div>
                      <FieldError f={app.addrF.link} />
                    </div>
                    {app.addrErr && (
                      <p className="err" role="alert" style={{ margin: '0' }}>
                        {app.addrErrText}
                      </p>
                    )}{' '}
                    <button className="btn ad2save" onClick={app.saveAddr}>
                      {app.ui.saveAddress}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {app.tabWish && (
              <div>
                {app.noWish && (
                  <div className="empty">
                    <h3 className="serif" style={{ margin: '0 0 8px', fontSize: '22px', fontWeight: '500' }}>
                      {app.ui.wishEmptyTitle}
                    </h3>
                    <p className="mute" style={{ margin: '0 0 20px' }}>
                      {app.ui.wishEmptyText}
                    </p>
                    <button className="btn" onClick={app.backToShop}>
                      {app.ui.startShop}
                    </button>
                  </div>
                )}

                <div className="pgrid wgrid">
                  {app.wishItems.map((p, i) => (
                    <article key={i} className="pcard xcard" data-rv="sc">
                      <button className="xbtn" aria-label={p.remLabel} title={p.remLabel} onClick={p.remove}>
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
                      </button>{' '}
                      <button className="pimg" aria-label={p.viewLabel} onClick={p.open}>
                        <svg viewBox="0 0 200 240" aria-hidden="true">
                          <path
                            d={p.path}
                            fill={p.hex}
                            stroke="#2D2628"
                            strokeOpacity=".35"
                            strokeWidth="1.5"
                            strokeLinejoin="round"
                          />
                          <path
                            d={p.detail}
                            fill="none"
                            stroke="#2D2628"
                            strokeOpacity=".3"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                        </svg>
                        {p.hasImg && <img className="pxi" src={p.img} alt="" loading="lazy" />}
                      </button>
                      <div className="pinfo">
                        <div>
                          <div className="pcat">{p.cat}</div>
                          <button className="pname" onClick={p.open}>
                            {p.name}
                          </button>
                        </div>
                        <div className="pprice">{p.price}</div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            <MyOrders />
          </div>
        </div>
      </div>
    </section>
  );
}

export function EditProfilePage() {
  const app = useApp();

  if (!app.pageEdit) return null;

  return (
    <section className="shop" style={{ minHeight: '70vh' }}>
      <div className="wrap epage">
        <div className="epnav">
          <button className="btn btn-ghost btn-sm" onClick={app.epBackProfile}>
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
              <path d="M15 5l-7 7 7 7" />
            </svg>
            <span>{app.ui.backProfile}</span>
          </button>{' '}
          <button className="linkbtn" onClick={app.epBackShop}>
            {app.ui.backShop}
          </button>
        </div>
        <div className="shophead">
          <div>
            <h2 className="serif h2">{app.ui.editProfile}</h2>
            <p className="mute" style={{ margin: '6px 0 0' }}>
              {app.ui.epPageSub}
            </p>
          </div>
        </div>
        <div className={app.apiMode ? 'ep2 ep2one' : 'ep2'}>
          <div className="card ep2card ep2me">
            <div className="ep2who">
              <span className={`ep2av ${app.epAvCls}`} aria-hidden="true">
                {app.epInit}
              </span>
              <div style={{ minWidth: '0' }}>
                <div className="ep2nm">{app.ep.name}</div>
                <div className="ep2sub">
                  {app.ad.x.pf.member} · {app.ad.x.epx.city}
                </div>
              </div>
            </div>
            <div className="fld">
              <span className="lbl" id="ep-av-lbl">
                {app.ui.avColor}
              </span>
              <div className="avpick" role="group" aria-labelledby="ep-av-lbl">
                {app.avatarPicks.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    className={`avdot ${c.cls} ${c.on ? 'on' : ''}`}
                    aria-pressed={c.on}
                    aria-label={c.label}
                    title={c.label}
                    onClick={c.pick}
                  >
                    <span className="avdoti" aria-hidden="true" />
                  </button>
                ))}
              </div>
              <p className="ep2hint">{app.ad.x.epx.avHint}</p>
            </div>
            <div className="fld">
              <label className="lbl" htmlFor={app.epF.name.id}>
                {app.ui.fullName}
              </label>
              <input
                id={app.epF.name.id}
                className={app.epF.name.cls}
                autoComplete="name"
                aria-invalid={app.epF.name.invalid}
                aria-describedby={app.epF.name.describedBy}
                value={app.ep.name}
                onChange={app.onEpName}
                onBlur={app.onEpNameBlur}
              />
              <FieldError f={app.epF.name} />
              <p className="ep2hint">{app.ad.x.epx.nameHint}</p>
            </div>
            <div className="fld">
              <label className="lbl" htmlFor={app.epF.phone.id}>
                {app.ui.phone}
              </label>
              <div className="ep2ic">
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
                  <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2" />
                </svg>
                <input
                  id={app.epF.phone.id}
                  className={app.epF.phone.cls}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  aria-invalid={app.epF.phone.invalid}
                  aria-describedby={app.epF.phone.describedBy}
                  value={app.ep.phone}
                  onChange={app.onEpPhone}
                  onBlur={app.onEpPhoneBlur}
                />
              </div>
              <FieldError f={app.epF.phone} />
              <p className="ep2hint">{app.ad.x.epx.phoneHint}</p>
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="el-note">
                {app.ui.locLandmark}
              </label>
              <textarea
                id="el-note"
                className="input"
                rows="3"
                placeholder={app.ui.locLandmarkPh}
                value={app.el.note}
                onChange={app.el.onNote}
              />
              <p className="ep2hint">{app.ad.x.epx.noteHint}</p>
            </div>
          </div>
          {!app.apiMode && (
            <div className="card ep2card ep2loc locw">
              <h3 className="ep2h">{app.ui.savedLocTitle}</h3>
              <p className="ep2hint" style={{ margin: '2px 0 0' }}>
                {app.ad.x.epx.locSub}
              </p>
              {app.el.hasMsg && (
                <p className={`locmsg ep2msg ${app.el.cls}`} role="status">
                  {app.el.msg}
                </p>
              )}{' '}
              {app.el.has && (
                <div className="ep2map">
                  <div className="ep2stage">
                    <PhnomPenhMapPin pinTransform={app.el.pinT} label={app.ui.locPin} />
                    <span className="ep2city">
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3 11l18-8-8 18-2-8z" />
                      </svg>
                      {app.ad.x.epx.city}
                    </span>
                  </div>
                  <div className="ep2bar">
                    <div style={{ minWidth: '0' }}>
                      <div className="ep2cap">{app.el.srcText}</div>
                      <div className="ep2coord">{app.el.pinText}</div>
                    </div>
                    <div className="ep2acts">
                      <a className="ep2a" href={app.el.mapUrl} target="_blank" rel="noopener noreferrer">
                        {app.ui.locOpen}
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
                          <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" />
                        </svg>
                      </a>
                      <button className="ep2a mute" onClick={app.el.clear}>
                        <svg
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          aria-hidden="true"
                        >
                          <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                        {app.ui.locClear}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="ep2row">
                <span className="lbl" style={{ margin: '0' }}>
                  {app.ui.locTitle}
                </span>
                <AutoLocate loc={app.el} />
                <button
                  className="btn btn-ghost btn-sm locbtn ep2share"
                  aria-busy={app.el.busy}
                  onClick={app.el.detect}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="7" />
                    <circle cx="12" cy="12" r="2.5" />
                    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
                  </svg>
                  <span>{app.ui.locShare}</span>
                </button>
              </div>
              <div className="fld">
                <label className="lbl" htmlFor="el-link">
                  {app.ui.locPaste}
                </label>
                <div className="linkrow">
                  <div className="ep2ic" style={{ flex: '1', minWidth: '0' }}>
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
                      <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />
                    </svg>
                    <input
                      id="el-link"
                      className="input"
                      placeholder={app.ui.locPastePh}
                      value={app.el.linkVal}
                      onChange={app.el.onLink}
                    />
                  </div>
                  <button className="btn btn-ghost" onClick={app.el.applyLink}>
                    {app.ui.locUse}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        {app.epErr && (
          <p className="err locerr" role="alert" style={{ margin: '16px 0 0' }}>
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
              <path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            <span>{app.epErrText}</span>
          </p>
        )}

        <div className="ep2foot">
          <p className="mute">{app.ad.x.epx.foot}</p>
          <div className="epactions">
            <button className="btn btn-ghost" onClick={app.epBackProfile}>
              {app.ui.cancel}
            </button>
            <button className="btn" onClick={app.saveEp}>
              {app.ui.saveChanges}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
