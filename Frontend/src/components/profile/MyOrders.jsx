import useOrders from '../../hooks/useOrders';

export default function MyOrders() {
  const app = useOrders();

  if (!app.tabOrders) return null;

  return (
    <div>
      {app.noMyOrders && (
        <div className="empty">
          <h3 className="serif" style={{ margin: '0 0 8px', fontSize: '22px', fontWeight: '500' }}>
            {app.ui.noOrdersTitle}
          </h3>
          <p className="mute" style={{ margin: '0 0 20px' }}>
            {app.ui.noOrdersText}
          </p>
          <button className="btn" onClick={app.backToShop}>
            {app.ui.startShop}
          </button>
        </div>
      )}{' '}
      {app.hasHidden && (
        <div className="hidrow">
          <button className="linkbtn" onClick={app.toggleHidden}>
            {app.hiddenText}
          </button>
        </div>
      )}{' '}
      {app.myOrders.map((o, i) => (
        <div key={i} className="card ocard tkt" data-rv="">
          <div className="ohead">
            <div>
              <span className="obrand" aria-hidden="true">
                The Little Closet
              </span>
              <span className="oid">{o.id}</span>{' '}
              <span className="mute" style={{ marginLeft: '8px' }}>
                {o.date}
              </span>
            </div>
            <div className="oheadr">
              <span className={`badge ostamp ${o.stCls}`}>{o.statusLabel}</span>
              {o.canHide && (
                <button
                  className="xbtn xstatic"
                  aria-label={o.hideLabel}
                  title={o.hideLabel}
                  onClick={o.hide}
                >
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
              )}
            </div>
          </div>
          <div className="olines">
            {o.lines.map((l, j3) => (
              <div key={j3} className="oline">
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
                <div style={{ flex: '1', minWidth: '0' }}>
                  <div style={{ fontWeight: '600' }}>{l.name}</div>
                  <div className="mute" style={{ fontSize: '13px' }}>
                    {l.meta}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: '600' }}>{l.priceText}</div>
                  {l.canReview && (
                    <button className="linkbtn" onClick={l.review}>
                      {app.ui.writeReview}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {o.note && (
            <div className="gnote">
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
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5M12 8h.01" />
              </svg>
              <span>{o.noteText}</span>
            </div>
          )}{' '}
          {o.showRoad && (
            // "H · Riding through the city": the rider rides while Phnom Penh scrolls behind.
            // r-prep = parked at the shop, r-ship = riding (animated), r-done = parked at home.
            <div className={`ride ${o.roadCls}`} role="img" aria-label={o.roadTxt}>
              <span className="ride-sky ride-far" aria-hidden="true" />
              <span className="ride-sky ride-near" aria-hidden="true" />
              <span className="ride-street" aria-hidden="true" />
              <span className="ride-place ride-shop" aria-hidden="true">
                <svg viewBox="0 0 48 48" width="40" height="40">
                  <path d="M6 20l4-10h28l4 10z" fill="#b93a64" />
                  <path d="M6 20h36v4a5 5 0 01-9 0 5 5 0 01-9 0 5 5 0 01-9 0 5 5 0 01-9 0z" fill="#fbeaf0" />
                  <rect x="9" y="24" width="30" height="20" fill="#fff" />
                  <rect x="14" y="30" width="9" height="14" fill="#1b1819" />
                  <rect x="27" y="29" width="8" height="7" fill="#e7a3b8" />
                </svg>
              </span>
              <span className="ride-place ride-home" aria-hidden="true">
                <svg viewBox="0 0 48 48" width="40" height="40">
                  <path d="M4 24L24 8l20 16" fill="none" stroke="#1b1819" strokeWidth="3" strokeLinejoin="round" />
                  <path d="M9 22v22h30V22L24 10z" fill="#fff" />
                  <rect x="20" y="30" width="8" height="14" fill="#b93a64" />
                  <rect x="12" y="27" width="6" height="6" fill="#e7a3b8" />
                </svg>
              </span>
              <svg className="ride-rider" viewBox="0 0 96 66" width="104" height="72" aria-hidden="true">
                <g className="rr-body">
                  <rect x="58" y="12" width="26" height="22" rx="4" fill="#b93a64" />
                  <path d="M58 18h26" stroke="#fbeaf0" strokeWidth="2" />
                  <text x="71" y="29" fontSize="7" textAnchor="middle" fill="#fff" fontFamily="sans-serif">
                    TLC
                  </text>
                  <path d="M28 44 Q38 26 58 30 L70 46 Z" fill="#1b1819" />
                  <path d="M44 28 L50 12 L58 14 L54 30 Z" fill="#f4c9d5" />
                  <circle cx="50" cy="8" r="8" fill="#1b1819" />
                  <path d="M42 8 a8 8 0 0 1 16 0z" fill="#b93a64" />
                  <path className="rr-scarf" d="M44 14 L30 12 L32 18 Z" fill="#e7a3b8" />
                  <path d="M54 22 L70 26" stroke="#f4c9d5" strokeWidth="4" strokeLinecap="round" />
                  <path d="M66 20 L74 24" stroke="#1b1819" strokeWidth="3" strokeLinecap="round" />
                  <path d="M48 30 L56 44 L52 50" stroke="#2a2829" strokeWidth="5" fill="none" strokeLinecap="round" />
                  <path d="M14 44 H82 Q86 40 82 36 H70" stroke="#2a2829" strokeWidth="3" fill="none" />
                </g>
                <g className="rr-wheel">
                  <circle cx="20" cy="54" r="10" fill="#1b1819" />
                  <circle cx="20" cy="54" r="4" fill="#d6ced2" />
                  <path d="M20 44v20M10 54h20" stroke="#6f696b" strokeWidth="1.5" />
                </g>
                <g className="rr-wheel">
                  <circle cx="76" cy="54" r="10" fill="#1b1819" />
                  <circle cx="76" cy="54" r="4" fill="#d6ced2" />
                  <path d="M76 44v20M66 54h20" stroke="#6f696b" strokeWidth="1.5" />
                </g>
              </svg>
              <span className="ride-txt">{o.roadTxt}</span>
            </div>
          )}

          <div className="trackwrap">
            <div className={`trackgrid ${o.tgCls}`}>
              {o.showTl && (
                <div className="vstep" role="list" aria-label={app.ui.tracking}>
                  {o.steps.map((t, j3) => (
                    <div key={j3} className={`vs ${t.cls}`} role="listitem" aria-current={t.cur}>
                      <span className="vsn" aria-hidden="true" />
                      <div className="vst">
                        <div className="vsh">{t.title}</div>
                        <div className="vss">{t.sub}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="trackside">
                <div className="dlv">
                  <span className="dlvic">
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
                  </span>
                  <div className="dlvtx">
                    <div className="dlvh">{app.ui.deliveryTo}</div>
                    <div style={{ fontWeight: '600' }}>{o.locLine}</div>
                    {o.hasNote && (
                      <div className="mute" style={{ fontSize: '13px' }}>
                        {app.ui.noteShort}: {o.dnote}
                      </div>
                    )}

                    {o.hasMap && (
                      <a className="linkbtn" href={o.mapUrl} target="_blank" rel="noopener noreferrer">
                        {app.ui.locOpen}
                      </a>
                    )}
                  </div>
                  <span className={`badge ${o.dlvCls}`}>{o.dlvLabel}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="operf" aria-hidden="true" />
          <div className="ofoot">
            <div className="mute opay">{o.payText}</div>
            <div className="ototal">
              <span>{app.ui.total}</span> <b>{o.totalText}</b>
            </div>
          </div>
          <div className="oactions">
            <button className="btn btn-ghost btn-sm" onClick={o.saveCart}>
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
                <path d="M5 8h14l-1 12H6L5 8zM9 8a3 3 0 016 0" />
              </svg>
              <span>{app.ad.x.saveCart}</span>
            </button>{' '}
            {o.canPay && (
              <button className="btn btn-sm" onClick={o.payNow}>
                {app.ui.payNow}
              </button>
            )}{' '}
            {o.canCancel && (
              <button className="btn btn-ghost btn-sm" onClick={o.cancel}>
                {app.ui.cancelOrder}
              </button>
            )}{' '}
            {o.canReturn && (
              <button className="btn btn-ghost btn-sm" onClick={o.requestReturn}>
                {app.ui.requestReturn}
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function NotificationsPanel() {
  const app = useOrders();

  if (!app.notesOpenNow) return null;

  return (
    <div>
      <button
        className="scrim"
        style={{ position: 'fixed', background: 'transparent', zIndex: '119' }}
        aria-label={app.ui.close}
        onClick={app.closeNotes}
      />
      <div className="notes" role="region" aria-label={app.ui.notifications}>
        <div style={{ padding: '14px 16px', borderBottom: '1px solid #EAE6E7', fontWeight: '700' }}>
          {app.ui.notifications}
        </div>
        {app.noNotes && (
          <div className="note">
            <span className="mute">{app.ui.noNotes}</span>
          </div>
        )}{' '}
        {app.noteList.map((n, i) => (
          <div key={i} className={`note ${n.cls}`}>
            <span className="nd" aria-hidden="true" />
            <div>
              <div>{n.text}</div>
              <div className="mute" style={{ fontSize: '12px' }}>
                {n.when}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
