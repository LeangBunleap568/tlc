import { useEffect, useRef } from 'react';
import useApp from '../../hooks/useApp';

// The one "are you sure?" box for the whole app, opened with store.ask().
// Esc cancels, Tab stays inside the box, and both buttons are disabled while the
// request is still running so nothing is sent twice.
export default function ConfirmModal() {
  const app = useApp();
  const boxRef = useRef(null);
  const okRef = useRef(null);
  const open = app.confirmOpen;
  const busy = app.confirmBusy;
  const cancel = app.cancelConfirm;

  useEffect(() => {
    if (!open) return undefined;

    const before = document.activeElement;
    if (okRef.current) okRef.current.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cancel();
        return;
      }

      if (e.key !== 'Tab' || !boxRef.current) return;
      const stops = Array.prototype.filter.call(
        boxRef.current.querySelectorAll('button, [href], input, select, textarea, [tabindex]'),
        (el) => !el.disabled && el.getAttribute('tabindex') !== '-1'
      );

      if (!stops.length) return;
      const first = stops[0],
        last = stops[stops.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      try {
        if (before && before.focus) before.focus();
      } catch (e) {}
    };
  }, [open, cancel]);

  if (!open) return null;

  return (
    <div
      className="overlay cfoverlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="cf-title"
      aria-describedby="cf-msg"
    >
      <button className="scrim" aria-label={app.confirmCancelTxt} disabled={busy} onClick={cancel} />
      <div className={`modal dlg cfbox ${app.confirmCls}`} ref={boxRef}>
        <div className="cfhd">
          <span className="cficon" aria-hidden="true">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3l9 16H3z" />
              <path d="M12 9v4M12 16.5h.01" />
            </svg>
          </span>
          <h2 className="serif cftitle" id="cf-title">
            {app.confirmTitle}
          </h2>
        </div>
        <p className="cfmsg" id="cf-msg">
          {app.confirmMsg}
        </p>
        <div className="cfacts">
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={cancel}>
            {app.confirmCancelTxt}
          </button>
          <button
            type="button"
            className={`btn cfok ${busy ? 'busy' : ''}`}
            ref={okRef}
            disabled={busy}
            aria-busy={busy}
            onClick={app.doConfirm}
          >
            <span className="spin" aria-hidden="true" />
            <span>{app.confirmOkTxtNow}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
