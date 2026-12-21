import useApp from '../../hooks/useApp';

export default function MobileDrawer() {
  const app = useApp();

  if (!app.menuOpen) return null;

  return (
    <div className="mmenu" role="navigation" aria-label={app.ui.catNav}>
      {app.navCats.map((c, i) => (
        <button key={i} className={`mlink ${c.cls}`} onClick={c.go}>
          {c.label}
        </button>
      ))}

      <div className="mrow">
        <button className="mlink" onClick={app.mWish}>
          {app.ui.tabWishlist}
        </button>{' '}
        {app.isCustomer && (
          <div style={{ display: 'contents' }}>
            <button className="mlink macct" onClick={app.mAcct}>
              <span className={`avatar ${app.avCls}`}>{app.initial}</span>
              <span>{app.ui.account}</span>
            </button>
            <button className="mlink" onClick={app.mNotes}>
              {app.ui.notifications}
            </button>
          </div>
        )}{' '}
        {app.isGuest && (
          <button className="mlink" onClick={app.mLogin}>
            {app.ui.signIn}
          </button>
        )}
      </div>
      {app.hasSocial && (
      <div className="msocsec">
        <div className="lbl" style={{ margin: '0 0 8px' }}>
          {app.ad.x.rc.socTitle}
        </div>
        <div className="msocgrid">
          {app.soc.instagram && (
<button className="msocl" aria-label="Instagram" title="Instagram" onClick={app.soc.instagram}>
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
            <span>Instagram</span>
          </button>
)}{' '}
          {app.soc.facebook && (
<button className="msocl" aria-label="Facebook" title="Facebook" onClick={app.soc.facebook}>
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
            <span>Facebook</span>
          </button>
)}{' '}
          {app.soc.tiktok && (
<button className="msocl" aria-label="TikTok" title="TikTok" onClick={app.soc.tiktok}>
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
            <span>TikTok</span>
          </button>
)}{' '}
          {app.soc.telegram && (
<button className="msocl" aria-label="Telegram" title="Telegram" onClick={app.soc.telegram}>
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
            <span>Telegram</span>
          </button>
)}{' '}
          {app.soc.youtube && (
<button className="msocl" aria-label="YouTube" title="YouTube" onClick={app.soc.youtube}>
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
            <span>YouTube</span>
          </button>
)}{' '}
          {app.soc.x && (
<button className="msocl" aria-label="X" title="X" onClick={app.soc.x}>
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
            <span>X</span>
          </button>
)}
        </div>
      </div>
      )}
      <div className="mprefs">
        <div className="curpill" role="group" aria-label={app.ui.currency}>
          <button
            className={`curbtn ${app.usdCls}`}
            aria-pressed={app.isUsd}
            aria-label={app.ui.usdAria}
            onClick={app.setUsd}
          >
            $ USD
          </button>
          <button
            className={`curbtn ${app.khrCls}`}
            aria-pressed={app.isKhr}
            aria-label={app.ui.khrAria}
            onClick={app.setKhr}
          >
            ៛ KHR
          </button>
        </div>
        <button className="mlink mtheme" aria-pressed={app.isDark} onClick={app.toggleTheme}>
          {app.themeAria}
        </button>
      </div>
    </div>
  );
}
