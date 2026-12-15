import useApp from '../../hooks/useApp';
import FieldError from '../common/FieldError';

export default function ReviewModal() {
  const app = useApp();

  if (!app.reviewOpen) return null;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={app.ui.writeReview}>
      <button className="scrim" aria-label={app.ui.close} onClick={app.closeReview} />
      <div className="modal dlg">
        <div
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}
        >
          <h2 className="serif" style={{ margin: '0', fontSize: '24px', fontWeight: '500' }}>
            {app.ui.writeReview}
          </h2>
          <button className="icon-btn" aria-label={app.ui.close} onClick={app.closeReview}>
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
        <p style={{ margin: '8px 0 12px', fontWeight: '600' }}>{app.rv.name}</p>
        <div
          className="ratepick"
          role="group"
          id={app.rvF.rating.id}
          aria-label={app.ui.rating}
          aria-invalid={app.rvF.rating.invalid}
          aria-describedby={app.rvF.rating.describedBy}
        >
          {app.rateBtns.map((b, i) => (
            <button
              key={i}
              className={`ratebtn ${b.cls}`}
              aria-label={b.label}
              aria-pressed={b.on}
              onClick={b.pick}
            >
              ★
            </button>
          ))}
        </div>
        <FieldError f={app.rvF.rating} />
        <div className="fld" style={{ marginTop: '12px' }}>
          <label className="lbl" htmlFor={app.rvF.text.id}>
            {app.ui.yourReview}
          </label>
          <textarea
            id={app.rvF.text.id}
            className={app.rvF.text.cls}
            aria-invalid={app.rvF.text.invalid}
            aria-describedby={app.rvF.text.describedBy}
            value={app.rv.text}
            onChange={app.onRvText}
          />
          <FieldError f={app.rvF.text} />
        </div>
        {app.rv.err && (
          <p className="err" role="alert">
            {app.ui.reviewErr}
          </p>
        )}

        <p className="mute" style={{ fontSize: '13px', margin: '8px 0 16px' }}>
          {app.ui.reviewNote}
        </p>
        <button className="btn" style={{ width: '100%' }} onClick={app.submitReview}>
          {app.ui.submitReview}
        </button>
      </div>
    </div>
  );
}
