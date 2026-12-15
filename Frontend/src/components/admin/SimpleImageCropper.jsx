import useImageCropper from '../../hooks/useImageCropper';

export default function SimpleImageCropper() {
  const app = useImageCropper();

  if (!app.mxOpen) return null;

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label={app.mxv.title}
      style={{ zIndex: '160' }}
    >
      <button className="scrim" aria-label={app.ad.x.mx.cancel} onClick={app.closeMx} />
      <div className="modal" style={{ width: 'min(680px,100%)', padding: '24px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            marginBottom: '4px',
          }}
        >
          <h2 className="serif" style={{ margin: '0', fontSize: '24px', fontWeight: '500' }}>
            {app.mxv.title}
          </h2>
          <button className="icon-btn" aria-label={app.ad.x.mx.cancel} onClick={app.closeMx}>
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
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <p className="mute" style={{ margin: '0 0 16px', fontSize: '12.5px', wordBreak: 'break-all' }}>
          {app.mxv.info}
        </p>
        <div className="mxwrap">
          <div className="mxprev">
            {app.mxv.isImg && <div className="mxbox" style={app.toStyle(app.mxv.boxStyle)} />}{' '}
            {app.mxv.isVid && (
              <div className="mxbox" style={app.toStyle(app.mxv.vidBox)}>
                <video
                  src={app.mxv.src}
                  style={app.toStyle(app.mxv.vidStyle)}
                  autoPlay
                  muted
                  loop
                  playsInline
                />
              </div>
            )}{' '}
            <span className="badge st-PLACED">
              {app.ad.x.mx.ratio} {app.mxv.ratio}
            </span>
          </div>
          <div className="mxctl">
            <div className="mxrow">
              <label className="lbl">{app.ad.x.mx.zoom}</label>
              <button className="icon-btn bordered mxstep" aria-label="−" onClick={app.mxZoomOut}>
                −
              </button>
              <input
                className="mxrange"
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={app.mxv.zoom}
                onChange={app.onMxZoom}
                aria-label={app.ad.x.mx.zoom}
              />
              <button className="icon-btn bordered mxstep" aria-label="+" onClick={app.mxZoomIn}>
                +
              </button>
              <span className="mxval">{app.mxv.zoomTxt}</span>
            </div>
            <div className="mxrow">
              <label className="lbl">{app.ad.x.mx.posX}</label>
              <input
                className="mxrange"
                type="range"
                min="0"
                max="100"
                step="1"
                value={app.mxv.px}
                onChange={app.onMxX}
                aria-label={app.ad.x.mx.posX}
              />
              <span className="mxval">{app.mxv.px}%</span>
            </div>
            <div className="mxrow">
              <label className="lbl">{app.ad.x.mx.posY}</label>
              <input
                className="mxrange"
                type="range"
                min="0"
                max="100"
                step="1"
                value={app.mxv.py}
                onChange={app.onMxY}
                aria-label={app.ad.x.mx.posY}
              />
              <span className="mxval">{app.mxv.py}%</span>
            </div>
            {app.mxv.isImg && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <span className="lbl">{app.ad.x.mx.size}</span>
                  <div className="mxsizes">
                    {app.mxv.sizes.map((z, i) => (
                      <button key={i} className={`chip ${z.cls}`} onClick={z.pick}>
                        {z.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mxrow">
                  <label className="lbl">{app.ad.x.mx.quality}</label>
                  <input
                    className="mxrange"
                    type="range"
                    min="50"
                    max="95"
                    step="5"
                    value={app.mxv.q}
                    onChange={app.onMxQ}
                    aria-label={app.ad.x.mx.quality}
                  />
                  <span className="mxval">{app.mxv.qTxt}</span>
                </div>
                <p className="mute" style={{ margin: '0', fontSize: '12.5px' }}>
                  {app.ad.x.mx.out}: <strong>{app.mxv.outDims}</strong> · JPG
                </p>
                <p className="mute" style={{ margin: '0', fontSize: '12px', lineHeight: '1.5' }}>
                  {app.ad.x.mx.imgHint}
                </p>
              </div>
            )}{' '}
            {app.mxv.isVid && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {app.mxv.hasDur && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div className="mxrow">
                      <label className="lbl">{app.ad.x.mx.start}</label>
                      <input
                        className="mxrange"
                        type="range"
                        min="0"
                        max={app.mxv.dur}
                        step="0.1"
                        value={app.mxv.t0}
                        onChange={app.onMxT0}
                        aria-label={app.ad.x.mx.start}
                      />
                      <span className="mxval">{app.mxv.t0Txt}</span>
                    </div>
                    <div className="mxrow">
                      <label className="lbl">{app.ad.x.mx.end}</label>
                      <input
                        className="mxrange"
                        type="range"
                        min="0"
                        max={app.mxv.dur}
                        step="0.1"
                        value={app.mxv.t1}
                        onChange={app.onMxT1}
                        aria-label={app.ad.x.mx.end}
                      />
                      <span className="mxval">{app.mxv.t1Txt}</span>
                    </div>
                    <p className="mute" style={{ margin: '0', fontSize: '12.5px' }}>
                      {app.mxv.lenTxt}
                    </p>
                  </div>
                )}

                <div>
                  <span className="lbl">{app.ad.x.mx.size}</span>
                  <div className="mxsizes">
                    {app.mxv.vsizes.map((z, i) => (
                      <button key={i} className={`chip ${z.cls}`} onClick={z.pick}>
                        {z.label}
                      </button>
                    ))}
                  </div>
                </div>
                {app.mxv.busy && (
                  <>
                    <div className="mxprog" role="progressbar" aria-label={app.ad.x.mx.working}>
                      <span style={app.toStyle(app.mxv.progStyle)} />
                    </div>
                    <p className="mute" style={{ margin: '0', fontSize: '12.5px' }}>
                      {app.ad.x.mx.working} {app.mxv.progTxt}
                    </p>
                  </>
                )}{' '}
                {app.mxv.notBusy && (
                  <button
                    className="btn btn-ghost btn-sm upbtn"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={app.exportVid}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M6 2v14a2 2 0 002 2h14M18 22V8a2 2 0 00-2-2H2" />
                    </svg>
                    <span>{app.ad.x.mx.export}</span>
                  </button>
                )}

                <p className="mute" style={{ margin: '0', fontSize: '12px', lineHeight: '1.5' }}>
                  {app.ad.x.mx.vidHint}
                </p>
              </div>
            )}
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            gap: '10px',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            marginTop: '18px',
          }}
        >
          <button className="btn btn-ghost" onClick={app.mxReset}>
            {app.ad.x.mx.reset}
          </button>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn btn-ghost" onClick={app.closeMx}>
              {app.ad.x.mx.cancel}
            </button>
            <button className="btn" onClick={app.applyMx}>
              {app.ad.x.mx.apply}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
