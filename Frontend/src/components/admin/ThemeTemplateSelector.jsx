import useTheme from '../../hooks/useTheme';

export default function ThemeTemplateSelector() {
  const app = useTheme();

  if (!app.tabAppear) return null;

  return (
    <div>
      <p className="mute" style={{ margin: '0 0 16px' }}>
        {app.ad.x.ap.note}
      </p>
      <div className="tplgrid">
        {app.tplCards.map((t, i) => (
          <button key={i} className={`card tplcard ${t.cls}`} aria-pressed={t.on} onClick={t.pick}>
            <span className="tplsw">
              <span className="tp-pg" />
              <span className="tp-cd">
                <i />
                <i />
                <i className="s" />
              </span>
              <span className="tp-cd b">
                <i />
                <i className="s" />
              </span>
            </span>{' '}
            <span className="tplmeta">
              <span className="tplname">{t.name}</span>
              <span className="badge st-PLACED">{t.mode}</span>
            </span>{' '}
            <span className="mute tpldesc">{t.desc}</span>{' '}
            <span className="tplcta">
              {t.on && <span className="badge st-DELIVERED">{app.ad.x.ap.cur}</span>}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
