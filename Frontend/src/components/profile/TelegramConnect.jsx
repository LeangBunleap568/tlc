import { useCallback, useEffect, useRef, useState } from 'react';
import useApp from '../../hooks/useApp';
import { loadProfile, profileTelegramLink, unlinkProfileTelegram } from '../../services/shopApi';

const LINK_MS = 15 * 60 * 1000; // same as the server: the link works for 15 minutes

// One row of the Profile card: connect or disconnect Telegram (order updates)
export default function TelegramConnect() {
  const app = useApp();
  const T = app.ad.x.pf.tg;
  const [linked, setLinked] = useState(null); // null = not known yet
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  // app is a new object on every render: keep the latest one in a ref so the effects stay stable
  const appRef = useRef(app);
  appRef.current = app;
  const flash = (msg, tone) => appRef.current.dlFlash(msg, tone);

  const check = useCallback(
    () =>
      loadProfile().then((u) => {
        setLinked(!!u.telegram_chat_id);
        return !!u.telegram_chat_id;
      }),
    []
  );

  const load = useCallback(() => {
    setFailed(false);
    check().catch(() => setFailed(true));
  }, [check]);

  useEffect(() => {
    load();
  }, [load]);

  // While a link is open, look every 4 s (and when the customer comes back) if Start was pressed
  useEffect(() => {
    if (!url) return undefined;
    let active = true;
    const look = () => {
      if (document.hidden) return;
      check()
        .then((on) => {
          if (!on || !active) return;
          active = false;
          setUrl('');
          flash(appRef.current.ad.x.pf.tg.nowOn, 'ok');
        })
        .catch(() => {});
    };
    const timer = setInterval(look, 4000);
    const stop = setTimeout(() => setUrl(''), LINK_MS);
    document.addEventListener('visibilitychange', look);
    return () => {
      active = false;
      clearInterval(timer);
      clearTimeout(stop);
      document.removeEventListener('visibilitychange', look);
    };
  }, [url, check]);

  const connect = () => {
    setBusy(true);
    profileTelegramLink()
      .then((res) => setUrl(res.url))
      .catch((e) => flash(e.message, 'warn'))
      .finally(() => setBusy(false));
  };

  const disconnect = () =>
    app.dlAsk({
      title: T.askT,
      message: T.askM,
      danger: true,
      okLabel: T.unlink,
      onOk: () =>
        unlinkProfileTelegram()
          .then(() => {
            setLinked(false);
            flash(T.nowOff, 'ok');
          })
          .catch((e) => flash(e.message, 'warn')),
    });

  return (
    <div className="prow">
      <span className="pri">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 4L3 11l6 2.2L11 20l3.5-4.5L19 19z" />
        </svg>
      </span>
      <div aria-live="polite">
        <span className="prl">{T.title}</span>
        <span className="prv">{linked ? T.on : url ? T.help : T.off}</span>
        {/* The server forgets open links when it restarts: let the customer ask for another one */}
        {!linked && url && (
          <button className="linkbtn" style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={connect}>
            {T.fresh}
          </button>
        )}
      </div>
      {failed && (
        <button className="btn btn-ghost btn-sm" onClick={load}>
          {T.retry}
        </button>
      )}
      {!failed && linked === true && (
        <button className="btn btn-ghost btn-sm" onClick={disconnect}>
          {T.unlink}
        </button>
      )}
      {!failed && linked === false && !url && (
        <button className="btn btn-sm" disabled={busy} aria-busy={busy} onClick={connect}>
          {T.connect}
        </button>
      )}
      {!failed && linked === false && url && (
        <a className="btn btn-sm" href={url} target="_blank" rel="noopener noreferrer">
          {T.open}
        </a>
      )}
    </div>
  );
}
