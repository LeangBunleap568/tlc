import logo from '../../assets/images/logo.png';
import useApp from '../../hooks/useApp';

export default function Footer() {
  const app = useApp();

  return (
    <footer className="footer" id="site-footer">
      <div
        className="wrap"
        data-rv=""
        style={{
          paddingTop: '32px',
          paddingBottom: '32px',
          display: 'flex',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img className="logoimg" src={logo} width="36" height="36" alt="" aria-hidden="true" />{' '}
          <span className="serif" style={{ fontSize: '18px', fontWeight: '600' }}>
            The Little Closet
          </span>
        </div>
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          {app.footPages.map((fp, i) => (
            <button key={i} className="policylink" onClick={fp.open}>
              {fp.label}
            </button>
          ))}
        </div>
        <span className="mute" style={{ fontSize: '13px' }}>
          {app.ui.footerCopy}
        </span>
      </div>
    </footer>
  );
}

export function PolicyModal() {
  const app = useApp();

  if (!app.policyOpen) return null;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={app.policyTitle}>
      <button className="scrim" aria-label={app.ui.close} onClick={app.closePolicy} />
      <div className="modal dlgwide">
        <div
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}
        >
          <h2 className="serif" style={{ margin: '0', fontSize: '26px', fontWeight: '500' }}>
            {app.policyTitle}
          </h2>
          <button className="icon-btn" aria-label={app.ui.close} onClick={app.closePolicy}>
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
        <p style={{ margin: '16px 0 0', lineHeight: '1.8', whiteSpace: 'pre-line', color: '#5E5357' }}>
          {app.policyText}
        </p>
      </div>
    </div>
  );
}
