import useApp from '../../hooks/useApp';

export default function ProductCard({ p }) {
  const app = useApp();

  return (
    <article className="pcard" data-rv="sc">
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
        </svg>{' '}
        {p.hasImg && <img className="pxi" src={p.img} alt="" loading="lazy" />}{' '}
        {p.hasImg2 && <img className="pxi pxi2" src={p.img2} alt="" loading="lazy" />}{' '}
        {p.low && <span className="lowtag">{p.stockLabel}</span>}
      </button>{' '}
      {p.canQuick && (
        <button className="qadd" aria-label={p.quickLabel} onClick={p.quick}>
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
            <path d="M5 8h14l-1 12H6L5 8z" />
            <path d="M9 8a3 3 0 016 0" />
            <path d="M12 12v4M10 14h4" />
          </svg>
          <span className="qtxt">{app.ui.quickAdd}</span>
        </button>
      )}{' '}
      <button
        className={`heart ${p.heartCls}`}
        aria-pressed={p.wished}
        aria-label={p.wishLabel}
        onClick={p.toggleWish}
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
      <div className="swatches" role="group" aria-label={app.ad.x.cr.colors}>
        {p.swatches.map((d, j3) => (
          <button
            key={j3}
            className={`swatch ${d.cls}`}
            style={app.toStyle(`--c: ${d.hex}`)}
            aria-label={d.label}
            title={d.label}
            onClick={d.pick}
          />
        ))}
      </div>
    </article>
  );
}
