import useApp from '../../hooks/useApp';

export default function RightStickyControls() {
  const app = useApp();
  // Nothing to show until the admin adds at least one social link
  if (!app.hasSocial) return null;

  return (
    <div className="sidectl" role="toolbar" aria-label={app.ad.x.rc.bar}>
      <div className={`rcgrp rcsocgrp ${app.socCls}`} role="group" aria-label={app.ad.x.rc.social}>
        {app.soc.instagram && (
<button className="rcbtn rcsoc" aria-label="Instagram" title="Instagram" onClick={app.soc.instagram}>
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
        </button>
)}{' '}
        {app.soc.facebook && (
<button className="rcbtn rcsoc" aria-label="Facebook" title="Facebook" onClick={app.soc.facebook}>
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
        </button>
)}{' '}
        {app.soc.tiktok && (
<button className="rcbtn rcsoc" aria-label="TikTok" title="TikTok" onClick={app.soc.tiktok}>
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
        </button>
)}{' '}
        {app.soc.telegram && (
<button className="rcbtn rcsoc" aria-label="Telegram" title="Telegram" onClick={app.soc.telegram}>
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
        </button>
)}{' '}
        {app.soc.youtube && (
<button className="rcbtn rcsoc" aria-label="YouTube" title="YouTube" onClick={app.soc.youtube}>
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
        </button>
)}{' '}
        {app.soc.x && (
<button className="rcbtn rcsoc" aria-label="X" title="X" onClick={app.soc.x}>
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
)}
      </div>
      <button
        className="rcbtn rcone rcsoctog"
        aria-expanded={app.socOpen}
        aria-label={app.ad.x.rc.social}
        title={app.ad.x.rc.social}
        onClick={app.toggleSoc}
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="18" cy="5" r="2.5" />
          <circle cx="6" cy="12" r="2.5" />
          <circle cx="18" cy="19" r="2.5" />
          <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
        </svg>
      </button>
    </div>
  );
}

export function SocialRail() {
  const app = useApp();
  // Nothing to show until the admin adds at least one social link
  if (!app.hasSocial) return null;

  return (
    <nav className="srail" aria-label={app.ad.x.followT}>
      {app.soc.instagram && (
<button className="srbtn" aria-label="Instagram" data-tip="Instagram" onClick={app.soc.instagram}>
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
          <rect x="3" y="3" width="20" height="20" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <path d="M17.5 6.5h.01" />
        </svg>
      </button>
)}{' '}
      {app.soc.facebook && (
<button className="srbtn" aria-label="Facebook" data-tip="Facebook" onClick={app.soc.facebook}>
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
          <path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" />
        </svg>
      </button>
)}{' '}
      {app.soc.tiktok && (
<button className="srbtn" aria-label="TikTok" data-tip="TikTok" onClick={app.soc.tiktok}>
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
          <path d="M14 3v11.5a3.5 3.5 0 11-3.5-3.5" />
          <path d="M14 3c.4 2.6 2.2 4.4 5 4.6" />
        </svg>
      </button>
)}{' '}
      {app.soc.telegram && (
<button className="srbtn" aria-label="Telegram" data-tip="Telegram" onClick={app.soc.telegram}>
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
          <path d="M21 4L3 11.2l6.2 2.1L11.5 20l3.3-4.1 4.4 3.3z" />
          <path d="M9.2 13.3L21 4" />
        </svg>
      </button>
)}{' '}
      {app.soc.youtube && (
<button className="srbtn" aria-label="YouTube" data-tip="YouTube" onClick={app.soc.youtube}>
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
          <path d="M3 8a3 3 0 013-3h12a3 3 0 013 3v8a3 3 0 01-3 3H6a3 3 0 01-3-3z" />
          <path d="M10 9l5 3-5 3z" />
        </svg>
      </button>
)}{' '}
      {app.soc.x && (
<button className="srbtn" aria-label="X" data-tip="X" onClick={app.soc.x}>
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
          <path d="M4 4l16 16M20 4L4 20" />
        </svg>
      </button>
)}
    </nav>
  );
}
