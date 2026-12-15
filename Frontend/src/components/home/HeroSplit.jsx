import useApp from '../../hooks/useApp';

export default function HeroSplit() {
  const app = useApp();

  return (
    <section className="herobg" id="top-hero">
      <div className="wrap">
        <div className="herogrid">
          <div className="herotext htx" key={app.heroKey}>
            <span className={`eyebrow ${app.kmc}`} lang={app.lang}>
              <span className="eyeline" />
              <span className="sr">{app.heroSr.e}</span>
              <span aria-hidden="true">
                {app.t0}
                <span className={`cursor ${app.k0}`} />
                <span className="ghost">{app.r0}</span>
              </span>
            </span>
            <h1 className={`herotitle ${app.kmc}`} lang={app.lang}>
              <span className="sr">{app.heroSr.h}</span>
              <span className={`just ${app.kmc}`} aria-hidden="true">
                {app.t1}
                <span className={`cursor ${app.k1}`} />
                <span className="ghost">{app.r1}</span>
              </span>
              <span className={`script ${app.kmc}`} aria-hidden="true">
                {app.t2}
                <span className={`cursor ${app.k2}`} />
                <span className="ghost">{app.r2}</span>
              </span>
            </h1>
            <p className={`herosub ${app.kmc}`} lang={app.lang}>
              <span className="sr">{app.heroSr.s}</span>
              <span aria-hidden="true">
                {app.t3}
                <span className={`cursor ${app.k3}`} />
                <span className="ghost">{app.r3}</span>
              </span>
            </p>
            <div className={`splitbadge ${app.kmc}`} lang={app.lang}>
              <span className={`sb-l ${app.kmc}`}>{app.ui.badgeL}</span>
              <span className={`sb-r ${app.kmc}`}>{app.ui.badgeR}</span>
            </div>
            <div
              className="herobtns"
              style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '32px' }}
            >
              <button className="btn" onClick={app.shopNow}>
                <span>{app.heroBtn}</span>{' '}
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
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>{' '}
              <button className="btn btn-ghost" onClick={app.shopDresses}>
                {app.ui.browse}
              </button>
            </div>
          </div>
          <div
            className="heroart"
            onMouseEnter={app.pauseCar}
            onMouseLeave={app.resumeCar}
            onFocus={app.pauseCar}
            onBlur={app.resumeCar}
          >
            <div
              className="carousel"
              role="region"
              aria-roledescription="carousel"
              aria-label={app.ui.lookbook}
            >
              <div className="cstage">
                {app.heroSlides.map((hs, i) => (
                  <div key={i} className={`slide ${hs.cls}`} aria-hidden="true">
                    <div className="phalo" />
                    <div className={`pframe ${hs.frame} ${hs.bg}`}>
                      <div className="pk">
                        <img
                          className={`pho ${hs.pc}`}
                          src={hs.src}
                          alt=""
                          decoding="async"
                          style={app.toStyle(hs.ps)}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <button className="cbtn prev" aria-label={app.ui.prevLook} onClick={app.prevLook}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#2D2628"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>{' '}
                <button className="cbtn next" aria-label={app.ui.nextLook} onClick={app.nextLook}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#2D2628"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>{' '}
                <span className="ccap" aria-live="polite">
                  {app.caption}
                </span>
              </div>
              <div className="cdots" role="group" aria-label={app.ui.chooseLook}>
                {app.dots.map((d, i) => (
                  <button
                    key={i}
                    className="cdotbtn"
                    aria-label={d.label}
                    aria-current={d.cur}
                    onClick={d.go}
                  >
                    <span className={`cdot ${d.cls}`} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="herofoot">
          <span className="mute" style={{ fontSize: '13px' }}>
            {app.ui.heroCopy}
          </span>
          <div className="msocrow" role="group" aria-label={app.ad.x.rc.social}>
            <button className="msoc" aria-label="Instagram" title="Instagram" onClick={app.social}>
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="17" height="17" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <path d="M17.5 6.5h.01" />
              </svg>
            </button>{' '}
            <button className="msoc" aria-label="Facebook" title="Facebook" onClick={app.social}>
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" />
              </svg>
            </button>{' '}
            <button className="msoc" aria-label="TikTok" title="TikTok" onClick={app.social}>
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14 3v11.5a3.5 3.5 0 11-3.5-3.5" />
                <path d="M14 3c.4 2.6 2.2 4.4 5 4.6" />
              </svg>
            </button>{' '}
            <button className="msoc" aria-label="Telegram" title="Telegram" onClick={app.social}>
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 4L3 11.2l6.2 2.1L11.5 20l3.3-4.1 4.4 3.3z" />
                <path d="M9.2 13.3L21 4" />
              </svg>
            </button>{' '}
            <button className="msoc" aria-label="YouTube" title="YouTube" onClick={app.social}>
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 8a3 3 0 013-3h12a3 3 0 013 3v8a3 3 0 01-3 3H6a3 3 0 01-3-3z" />
                <path d="M10 9l5 3-5 3z" />
              </svg>
            </button>{' '}
            <button className="msoc" aria-label="X" title="X" onClick={app.social}>
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 4l16 16M20 4L4 20" />
              </svg>
            </button>
          </div>
        </div>
      </div>
      <button
        className="geo h-a"
        data-tip={app.ui.wayShop}
        aria-label={app.ui.goShop}
        onClick={app.goShopSec}
      >
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <path className="gb" d="M10 10H54V54H10Z" />
          <path className="gl" d="M10 10H54" />
          <path className="gd" d="M10 10V54H54" />
        </svg>
      </button>{' '}
      <button
        className="geo h-b"
        data-tip={app.ui.wayReels}
        aria-label={app.ui.goReels}
        onClick={app.goReelsSec}
      >
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <path className="gb" d="M18 8L58 32L18 56Z" />
          <path className="gl" d="M18 56L58 32" />
          <path className="gd" d="M18 8V56" />
        </svg>
      </button>
    </section>
  );
}
