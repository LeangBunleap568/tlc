import useApp from '../../hooks/useApp';

export default function StyleReelsSection() {
  const app = useApp();

  return (
    <>
      <nav className="wayband" aria-label={app.ui.wayAria}>
        <div className="wrap">
          <div className="wayrow">
            {app.way.map((w, i) => (
              <button key={i} className="wtile" data-rv="sc" aria-label={w.aria} onClick={w.go}>
                <span className="wshape">
                  <svg
                    className="wico"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d={w.icon} />
                  </svg>
                </span>{' '}
                <span className="wtext">
                  <span className="wlabel">{w.label}</span>
                  <span className="wsub">{w.sub}</span>
                </span>{' '}
                <svg
                  className="warrow"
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
                  <path d="M12 5v14M6 13l6 6 6-6" />
                </svg>
              </button>
            ))}
          </div>
        </div>
      </nav>
      {app.hasReels && (
        <section className="reels" id="reels" aria-labelledby="reels-h">
          <div className="wrap">
            <div className="reelhead" data-rv="">
              <div>
                <span className="reyebrow">{app.rl.eyebrow}</span>
                <h2 id="reels-h" className="serif h2" style={{ margin: '6px 0 0' }}>
                  {app.rl.title}
                </h2>
                <p className="mute" style={{ margin: '8px 0 0', maxWidth: '520px' }}>
                  {app.rl.sub}
                </p>
              </div>
              <div className="reelnav">
                <button className="rnavbtn" aria-label={app.rl.stripPrev} onClick={app.reelStripPrev}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#2D2628"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>{' '}
                <button className="rnavbtn" aria-label={app.rl.stripNext} onClick={app.reelStripNext}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#2D2628"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
            <div id="reelstrip" className="rstrip" role="list" aria-label={app.rl.region}>
              {app.reelCards.map((r, i) => (
                <div key={i} className="rcard" role="listitem" data-rv="sc">
                  <button className="rbtn" aria-label={r.label} onClick={r.open}>
                    <span className={`rposter ${r.bg}`}>
                      <span className="pk">
                        <img
                          className="pho"
                          src={app.heroImg}
                          alt=""
                          decoding="async"
                          loading="lazy"
                          style={app.toStyle(r.ps)}
                        />
                      </span>
                      {r.hasCover && <img className="rcover" src={r.cover} alt="" loading="lazy" />}
                      {r.hasVideo && (
                        <video
                          className="rcover"
                          src={r.video}
                          autoPlay
                          muted
                          loop
                          playsInline
                          preload="metadata"
                        />
                      )}
                    </span>{' '}
                    <span className="rdur">
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="M8 5.5v13l10.5-6.5z" />
                      </svg>
                      {r.dur}
                    </span>{' '}
                    <span className="rplay" aria-hidden="true">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="M8 5.5v13l10.5-6.5z" />
                      </svg>
                    </span>{' '}
                    <span className="rcap">
                      <span className="rname">{r.name}</span>
                      <span className="rprod">{r.prod}</span>
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
          <button
            className="geo r-a"
            data-tip={app.ui.wayShop}
            aria-label={app.ui.goShop}
            onClick={app.goShopSec}
          >
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <path className="gb" d="M10 10H54V54H10Z" />
              <path className="gl" d="M10 10H54" />
              <path className="gd" d="M10 10V54H54" />
            </svg>
          </button>
        </section>
      )}
    </>
  );
}
