import { useEffect, useRef } from 'react';
import useApp from '../../hooks/useApp';

export default function ReelModal() {
  const app = useApp();
  const videoRef = useRef(null);
  const { muted, isPlaying, video } = app.rm;

  useEffect(() => {
    const player = videoRef.current;
    if (!player) return;
    player.muted = muted;
    if (isPlaying) player.play().catch(() => {});
    else player.pause();
  }, [muted, isPlaying, video, app.reelOpen]);

  if (!app.reelOpen) return null;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={`${app.rl.modal}: ${app.rm.name}`}>
      <button className="scrim" aria-label={app.rl.close} onClick={app.closeReel} />
      <div className="modal rmodal">
        <button className="rclose" aria-label={app.rl.close} onClick={app.closeReel}>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <div className={`rstage ${app.rm.stageCls}`}>
          <div className={`rposter ${app.rm.bg}`}>
            <div className="pk">
              <img className="pho" src={app.heroImg} alt="" decoding="async" style={app.toStyle(app.rm.ps)} />
            </div>
            {app.rm.hasCover && <img className="rcover" src={app.rm.cover} alt="" />}
            {app.rm.hasVideo && (
              <video
                ref={videoRef}
                className="rvideo"
                src={app.rm.video}
                style={app.toStyle(app.rm.vstyle)}
                autoPlay
                muted
                loop
                playsInline
              />
            )}
          </div>
          <div className="rsegs" aria-hidden="true">
            {app.reelSegs.map((g, i) => (
              <span key={i} className="rseg">
                <span className="rsegf" style={app.toStyle(`width:${g.w}`)} />
              </span>
            ))}
          </div>
          <button className="rside rprev" aria-label={app.rl.prev} onClick={app.reelPrev}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>{' '}
          <button className="rside rnext" aria-label={app.rl.next} onClick={app.reelNext}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <div className="rctl">
            <button
              className="rcb"
              aria-label={app.rm.playLabel}
              aria-pressed={app.rm.isPlaying}
              onClick={app.reelToggle}
            >
              {app.rm.isPlaying && (
                <span style={{ display: 'contents' }}>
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
                    <path d="M8 5v14M16 5v14" />
                  </svg>
                </span>
              )}{' '}
              {app.rm.isPaused && (
                <span style={{ display: 'contents' }}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M8 5.5v13l10.5-6.5z" />
                  </svg>
                </span>
              )}
            </button>{' '}
            <span className="rtime">
              {app.rm.cur} / {app.rm.dur}
            </span>{' '}
            <button
              className="rcb rmute"
              aria-label={app.rm.muteLabel}
              aria-pressed={app.rm.muted}
              onClick={app.reelMute}
            >
              {app.rm.isMuted && (
                <span style={{ display: 'contents' }}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4zM16 9.5l5 5M21 9.5l-5 5" />
                  </svg>
                </span>
              )}{' '}
              {app.rm.isSound && (
                <span style={{ display: 'contents' }}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4zM15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11" />
                  </svg>
                </span>
              )}
            </button>
          </div>
        </div>
        <div className="rinfo">
          <span className="reyebrow">
            {app.rl.by} · {app.rm.count}
          </span>
          <h2 className="serif" style={{ margin: '6px 0 0', fontSize: '26px', fontWeight: '500' }}>
            {app.rm.name}
          </h2>
          <span className="lbl" style={{ marginTop: '20px' }}>
            {app.rl.notes}
          </span>
          <p className="rnote">{app.rm.note}</p>
          <span className="lbl" style={{ marginTop: '20px' }}>
            {app.rl.inLook}
          </span>
          <div className="rprod">
            <span className="pthumb">
              <svg viewBox="0 0 200 240" aria-hidden="true">
                <path
                  d={app.rm.prod.path}
                  fill={app.rm.prod.hex}
                  stroke="#2D2628"
                  strokeOpacity=".35"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
              </svg>
            </span>{' '}
            <span style={{ minWidth: '0' }}>
              <span className="rpn">{app.rm.prod.name}</span>
              <span className="mute" style={{ display: 'block', fontSize: '13px' }}>
                {app.rm.cat}
              </span>
              <span className="rpp">{app.rm.prod.price}</span>
            </span>
          </div>
          <button className="btn" style={{ width: '100%', marginTop: '18px' }} onClick={app.reelShop}>
            {app.rl.shop}
          </button>
        </div>
      </div>
    </div>
  );
}
