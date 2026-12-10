import useApp from '../../hooks/useApp';
import ProductCard from './ProductCard';

export default function ShopGrid() {
  const app = useApp();

  return (
    <section id="shop" className="shop">
      <div className="wrap">
        <div className="shophead" data-rv="">
          <div>
            <h2 className="serif h2">{app.ui.collection}</h2>
            <p className="mute" style={{ margin: '6px 0 0' }} aria-live="polite">
              {app.countText}
            </p>
          </div>
        </div>
        <div className="ctiles" role="group" aria-label={app.ui.fCat}>
          {app.tiles.map((t, i) => (
            <button key={i} className={`ctile ${t.cls}`} data-rv="sc" aria-pressed={t.on} onClick={t.go}>
              <span className="ctimg">
                <svg viewBox="0 0 200 240" aria-hidden="true">
                  <path
                    d={t.path}
                    fill={t.hex}
                    stroke="#2D2628"
                    strokeOpacity=".35"
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>{' '}
              <span>
                <span className="ctname">{t.name}</span>
                <span className="ctcount">{t.count}</span>
              </span>{' '}
              {t.trend && <span className="trendtag">🔥 {app.ad.x.cr.trend}</span>}
            </button>
          ))}
        </div>
        <div className="filters" data-rv="">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '16px',
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <div className="chiprow" role="group" aria-label={app.ui.fSize}>
              <span className="mute" style={{ fontWeight: '600', fontSize: '13px', marginRight: '4px' }}>
                {app.ui.size}
              </span>{' '}
              {app.sizeChips.map((z, i) => (
                <button key={i} className={`chip ${z.cls}`} aria-pressed={z.on} onClick={z.go}>
                  {z.label}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <label className="mute" htmlFor="sort" style={{ fontWeight: '600', fontSize: '13px' }}>
                {app.ui.sortBy}
              </label>{' '}
              <select
                id="sort"
                className="input"
                style={{ width: '200px' }}
                value={app.sort}
                onChange={app.onSort}
              >
                <option value="featured">{app.ui.sort1}</option>
                <option value="low">{app.ui.sort2}</option>
                <option value="high">{app.ui.sort3}</option>
                <option value="az">{app.ui.sort4}</option>
              </select>
            </div>
          </div>
        </div>
        {app.hasResults && (
          <div className="pgrid">
            {app.shown.map((p, i) => (
              <ProductCard key={i} p={p} />
            ))}
          </div>
        )}{' '}
        {app.hasRecent && (
          <div className="recentsec" data-rv="">
            <div className="rshead">
              <h3 className="serif">{app.ad.x.cr.recent}</h3>
              <span className="mute">{app.ad.x.cr.recentSub}</span>
            </div>
            <div className="rsrow">
              {app.recentItems.map((r, i) => (
                <button key={i} className="rsitem" onClick={r.open}>
                  <span className="rsimg">
                    <svg viewBox="0 0 200 240" aria-hidden="true">
                      <path d={r.path} fill={r.hex} stroke="#2D2628" strokeOpacity=".35" strokeWidth="2" />
                    </svg>
                    {r.hasImg && <img src={r.img} alt="" />}
                  </span>
                  <span className="rsname">{r.name}</span>
                  <span className="rsprice">{r.price}</span>
                </button>
              ))}
            </div>
          </div>
        )}{' '}
        {app.noResults && (
          <div className="empty">
            <h3 className="serif" style={{ margin: '0 0 8px', fontSize: '22px', fontWeight: '500' }}>
              {app.ui.noTitle}
            </h3>
            <p className="mute" style={{ margin: '0 0 20px' }}>
              {app.ui.noText}
            </p>
            <button className="btn" onClick={app.clearFilters}>
              {app.ui.clear}
            </button>
          </div>
        )}
      </div>
      <button
        className="geo s-a"
        data-tip={app.ui.wayInfo}
        aria-label={app.ui.goInfo}
        onClick={app.goInfoSec}
      >
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <path className="gb" d="M22 12H58L42 52H6Z" />
          <path className="gl" d="M22 12H58" />
          <path className="gd" d="M22 12L6 52H42" />
        </svg>
      </button>{' '}
      <button className="geo s-b" data-tip={app.ui.wayTop} aria-label={app.ui.goTop} onClick={app.goTopSec}>
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <path className="gb" d="M32 8L58 54H6Z" />
          <path className="gl" d="M32 8L58 54" />
          <path className="gd" d="M32 8L6 54H58" />
        </svg>
      </button>
    </section>
  );
}
