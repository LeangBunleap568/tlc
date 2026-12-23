import { Fragment, useRef } from 'react';
import useApp from '../../hooks/useApp';

export default function ProductDetailModal() {
  const app = useApp();
  const sizeErrRef = useRef(null);

  // On a phone the size buttons can be below the screen: show the "choose a size" message
  const addToCart = () => {
    app.addToCart();
    setTimeout(() => sizeErrRef.current && sizeErrRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
  };

  if (!app.pmOpen) return null;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={app.pm.name}>
      <button className="scrim" aria-label={app.ui.closeProduct} onClick={app.closePm} />
      <div className="modal pm" style={{ width: 'min(1000px,100%)' }}>
        <div className="pml">
          <div className={`pmstage ${app.pmDirCls}`}>
            <svg viewBox={app.gal.vb} aria-hidden="true">
              <g transform={app.gal.tf}>
                <path
                  d={app.gal.path}
                  fill={app.gal.hex}
                  stroke="#2D2628"
                  strokeOpacity=".4"
                  strokeWidth={app.gal.sw}
                  strokeLinejoin="round"
                />
                <path
                  d={app.gal.detail}
                  fill="none"
                  stroke="#2D2628"
                  strokeOpacity=".4"
                  strokeWidth={app.gal.sw}
                  strokeLinecap="round"
                />
              </g>
            </svg>
            {app.gal.hasImg && <img key={app.pmKey} className="pxi pmslide" src={app.gal.img} alt="" />}
          </div>
          <div className="gthumbs" role="group" aria-label={app.ui.gallery}>
            {app.gthumbs.map((g, i) => (
              <button
                key={i}
                className={`gthumb ${g.cls}`}
                aria-label={g.label}
                aria-pressed={g.on}
                onClick={g.pick}
              >
                <svg viewBox={g.vb} aria-hidden="true">
                  <g transform={g.tf}>
                    <path
                      d={g.path}
                      fill={g.hex}
                      stroke="#2D2628"
                      strokeOpacity=".4"
                      strokeWidth={g.sw}
                      strokeLinejoin="round"
                    />
                    <path
                      d={g.detail}
                      fill="none"
                      stroke="#2D2628"
                      strokeOpacity=".4"
                      strokeWidth={g.sw}
                      strokeLinecap="round"
                    />
                  </g>
                </svg>
                {g.hasImg && <img className="pxi" src={g.img} alt="" />}
              </button>
            ))}
          </div>
        </div>
        <div className="pmbody">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '12px',
              alignItems: 'flex-start',
            }}
          >
            <div>
              <div className="pcat">{app.pm.cat}</div>
              <h2
                className="serif"
                style={{ margin: '2px 0 0', fontSize: '28px', fontWeight: '500', lineHeight: '1.15' }}
              >
                {app.pm.nameWords.map((w) => (
                  <Fragment key={w.key}>
                    <span className="pmword" style={app.toStyle(w.st)}>
                      {w.t}
                    </span>{' '}
                  </Fragment>
                ))}
              </h2>
              {/* Demo ratings only: the live shop has no reviews (MVP), so no made-up stars */}
              {!app.apiMode && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                  <span className="stars" aria-hidden="true">
                    {app.pm.stars}
                  </span>
                  <span className="mute" style={{ fontSize: '13px' }}>
                    {app.pm.ratingText}
                  </span>
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                className={`heart ${app.pm.heartCls}`}
                style={{ position: 'static' }}
                aria-pressed={app.pm.wished}
                aria-label={app.pm.wishLabel}
                onClick={app.pm.toggleWish}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />
                </svg>
              </button>{' '}
              <button className="icon-btn" aria-label={app.ui.closeProduct} onClick={app.closePm}>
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
          <div className="pmprice" style={{ fontSize: '24px', fontWeight: '700' }}>
            <span className="sr">{app.pm.price}</span>
            <span className="odo" aria-hidden="true">
              {app.pm.priceChars.map((c) =>
                c.isNum ? (
                  <span key={c.key} className="odod">
                    <span className="odocol" style={app.toStyle(c.st)}>
                      0<br />1<br />2<br />3<br />4<br />5<br />6<br />7<br />8<br />9
                    </span>
                  </span>
                ) : (
                  <span key={c.key} className="odoch">
                    {c.ch === ' ' ? '\u00a0' : c.ch}
                  </span>
                )
              )}
            </span>
            {app.pm.wasPrice && (
              <s style={{ marginLeft: '10px', fontSize: '16px', fontWeight: '500', color: '#9A8F93' }}>
                {app.pm.wasPrice}
              </s>
            )}
          </div>
          <p style={{ margin: '0', color: '#5E5357', lineHeight: '1.6' }}>{app.pm.desc}</p>
          <div>
            <span className="lbl">
              {app.ui.color} {app.selColorName}
            </span>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {app.pmColors.map((c, i) => (
                <button
                  key={i}
                  className="swatch"
                  aria-label={c.label}
                  aria-pressed={c.on}
                  style={app.toStyle(`background:${c.hex};${c.ring}`)}
                  onClick={c.pick}
                />
              ))}
            </div>
          </div>
          <div>
            <span className="lbl">{app.ui.chooseSize}</span>
            <div className="chiprow" role="group" aria-label={app.ui.chooseSize}>
              {app.pmSizes.map((z, i) => (
                <button
                  key={i}
                  className={`chip ${z.cls}`}
                  aria-pressed={z.on}
                  aria-disabled={z.off}
                  onClick={z.pick}
                >
                  {z.label}
                </button>
              ))}
            </div>
            {app.sizeErr && (
              <p className="err" role="alert" ref={sizeErrRef}>
                {app.ui.sizeErr}
              </p>
            )}

            <p className="mute" style={{ margin: '8px 0 0', fontSize: '13px' }}>
              {app.pm.variantLine}
            </p>
          </div>
          <div className="pmbuy" style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <div className="qty" role="group" aria-label={app.ui.qty}>
              <button aria-label={app.ui.dec} onClick={app.pmDec}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#2D2628"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14" />
                </svg>
              </button>{' '}
              <span aria-live="polite">{app.qty}</span>{' '}
              <button aria-label={app.ui.inc} onClick={app.pmInc}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#2D2628"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
            </div>
            <button
              className="btn"
              style={{ flex: '1', minWidth: '160px' }}
              disabled={app.pm.soldOut}
              onClick={addToCart}
            >
              {app.pm.cta}
            </button>
          </div>
          {app.pmNav.has && (
            <div className="pmnav" role="group" aria-label={app.ui.gallery}>
              <button className="pmnavbtn" aria-label={app.ui.prevProduct} onClick={app.pmNav.prev}>
                <svg
                  width="20"
                  height="20"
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
              </button>
              <div className="pmthumbs">
                {app.pmNav.thumbs.map((t) => (
                  <button
                    key={t.key}
                    className={`pmthumb ${t.cls}`}
                    style={app.toStyle(t.st)}
                    aria-label={t.label}
                    aria-current={t.on ? 'true' : undefined}
                    onClick={t.go}
                  >
                    {t.hasImg && <img src={t.img} alt="" loading="lazy" draggable={false} />}
                  </button>
                ))}
              </div>
              <button className="pmnavbtn" aria-label={app.ui.nextProduct} onClick={app.pmNav.next}>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
              <span className="pmcount" aria-live="polite">
                {app.pmNav.count}
              </span>
            </div>
          )}
          <div>
            <button className="sgbtn" aria-expanded={app.sgOpen} onClick={app.toggleSg}>
              <span>{app.ui.sizeGuide}</span>
              <span aria-hidden="true">{app.sgMark}</span>
            </button>{' '}
            {app.sgOpen && (
              <div>
                <div className="sgtable" role="table" aria-label={app.ui.sizeGuide}>
                  {app.sgCells.map((x, i) => (
                    <span key={i} className={x.cls}>
                      {x.t}
                    </span>
                  ))}
                </div>
                <p className="mute" style={{ margin: '8px 0 0', fontSize: '13px' }}>
                  {app.ui.sgNote}
                </p>
              </div>
            )}
          </div>
          {app.hasContact && (
            <div>
              <span className="lbl">{app.ui.askSeller}</span>
              <div className="contactrow">
                {app.hasTelegram && (
                  <>
                    <button className="cbtn2" onClick={app.contactTg}>
                      <span>Telegram</span>
                    </button>{' '}
                  </>
                )}
                {app.hasMessenger && (
                  <>
                    <button className="cbtn2" onClick={app.contactMs}>
                      <span>Messenger</span>
                    </button>{' '}
                  </>
                )}
                {app.hasPhone && (
                  <button className="cbtn2" onClick={app.contactPh}>
                    <span>{app.shopPhone}</span>
                  </button>
                )}
              </div>
            </div>
          )}
          {!app.apiMode && (
            <div>
              <span className="lbl">
                {app.ui.reviews} ({app.pm.reviewCount})
              </span>{' '}
              {app.pm.noReviews && (
                <p className="mute" style={{ margin: '0', fontSize: '13px' }}>
                  {app.ui.noReviews}
                </p>
              )}{' '}
              {app.pmReviews.map((r, i) => (
                <div key={i} className="rev">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '8px',
                      alignItems: 'center',
                    }}
                  >
                    <strong style={{ fontSize: '14px' }}>{r.name}</strong>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <span className="stars" aria-label={r.label}>
                        {r.stars}
                      </span>
                      {r.mine && (
                        <button
                          className="xbtn xstatic"
                          aria-label={app.ad.x.us.delMine}
                          title={app.ad.x.us.delMine}
                          onClick={r.del}
                        >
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
                        </button>
                      )}
                    </span>
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#5E5357' }}>{r.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
