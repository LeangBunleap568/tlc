import useApp from '../../hooks/useApp';

// "Sewing thread" shortcut rail on the left edge (wide screens only).
// A dashed gold thread runs down the side, and each shortcut is a round
// "sewn-on button". Replaces the old floating .geo shapes.
export default function SewingRail() {
  const app = useApp();

  return (
    <nav className="sewrail" aria-label={app.ui.wayAria}>
      <svg className="sewthread" viewBox="0 0 40 400" preserveAspectRatio="none" aria-hidden="true">
        <path d="M20 0C6 50 34 90 20 140S6 230 20 270 34 350 20 400" />
      </svg>

      {app.hasReels && (
        <button className="sewbtn" data-tip={app.ui.wayReels} aria-label={app.ui.goReels} onClick={app.goReelsSec}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5.5v13l10.5-6.5z" />
          </svg>
        </button>
      )}
      <button className="sewbtn" data-tip={app.ui.wayShop} aria-label={app.ui.goShop} onClick={app.goShopSec}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10 6.5a2 2 0 114 0c0 1.2-2 1.6-2 3V10" />
          <path d="M12 10l-9 6.5h18z" />
        </svg>
      </button>
      <button className="sewbtn" data-tip={app.ui.wayInfo} aria-label={app.ui.goInfo} onClick={app.goInfoSec}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" />
          <path d="M7 19.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 19.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
        </svg>
      </button>
      <button className="sewbtn" data-tip={app.ui.wayTop} aria-label={app.ui.goTop} onClick={app.goTopSec}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 19V7M6 13l6-6 6 6" />
        </svg>
      </button>
    </nav>
  );
}
