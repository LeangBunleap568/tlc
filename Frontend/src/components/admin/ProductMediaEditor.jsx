import useApp from '../../hooks/useApp';
import FieldError from '../common/FieldError';

export default function ProductMediaEditor() {
  const app = useApp();

  if (!app.formOpen) return null;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={app.formTitle}>
      <button className="scrim" aria-label={app.ad.close} onClick={app.closeForm} />
      <div className="modal dlgwide" style={{ width: 'min(760px,100%)' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <h2 className="serif" style={{ margin: '0', fontSize: '26px', fontWeight: '500' }}>
            {app.formTitle}
          </h2>
          <button className="icon-btn" aria-label={app.ad.close} onClick={app.closeForm}>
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="formgrid">
            <div className="fld">
              <label className="lbl" htmlFor={app.formF.name.id}>
                {app.ad.fName}
              </label>
              <input
                id={app.formF.name.id}
                className={app.formF.name.cls}
                aria-invalid={app.formF.name.invalid}
                aria-describedby={app.formF.name.describedBy}
                value={app.form.name}
                onChange={app.onFName}
                onBlur={app.onFNameBlur}
              />
              <FieldError f={app.formF.name} />
            </div>
            <div className="fld">
              <label className="lbl" htmlFor={app.formF.price.id}>
                {app.ad.fPrice}
              </label>
              <input
                id={app.formF.price.id}
                className={app.formF.price.cls}
                inputMode="decimal"
                aria-invalid={app.formF.price.invalid}
                aria-describedby={app.formF.price.describedBy}
                value={app.form.price}
                onChange={app.onFPrice}
                onBlur={app.onFPriceBlur}
              />
              <FieldError f={app.formF.price} />
            </div>
          </div>
          <div className="fld">
            <label className="lbl" htmlFor="pf-desc">
              {app.ad.fDesc}
            </label>
            <textarea id="pf-desc" className="input" value={app.form.desc} onChange={app.onFDesc} />
          </div>
          <div>
            <span className="lbl">{app.ad.fCat}</span>
            <div className="chiprow">
              {app.formCats.map((c, i) => (
                <button key={i} className={`chip ${c.cls}`} aria-pressed={c.on} onClick={c.pick}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
                marginBottom: '6px',
              }}
            >
              <span className="lbl" style={{ margin: '0' }}>
                {app.ad.x.images}
              </span>
              <button className="btn btn-ghost btn-sm upbtn" onClick={app.upProdImg}>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />
                </svg>
                <span>{app.ad.x.mx.upCrop}</span>
              </button>
            </div>
            <div className="upnote" role="note">
              {app.ad.x.mx.prodNote}
            </div>
            <div style={{ margin: '0 0 10px' }}>
              <span className="mute" style={{ fontSize: '12px' }}>
                {app.ad.x.up.presets}
              </span>
              <div className="presetrow">
                {app.imgPresets.map((pp, i) => (
                  <button
                    key={i}
                    className="presetbtn"
                    aria-label={pp.label}
                    title={pp.label}
                    onClick={pp.add}
                  >
                    <img src={pp.url} alt="" />
                    <span>{pp.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <p className="mute" style={{ margin: '0 0 10px', fontSize: '13px' }}>
              {app.ad.x.imgHint}
            </p>
            <div className="urlrow">
              <input
                className="input"
                aria-label={app.ad.x.imgUrlLbl}
                placeholder="https://.../photo.jpg"
                value={app.form.imgUrl}
                onChange={app.onImgUrl}
              />
              <button className="btn btn-sm" onClick={app.addImgUrl}>
                {app.ad.x.addUrl}
              </button>
            </div>
            {app.formImgErr && (
              <p className="err" role="alert" style={{ margin: '6px 0 0' }}>
                {app.formImgErr}
              </p>
            )}

            <div className="imgrid">
              {app.formImgs.map((im, i) => (
                <div key={i} className="imgcell">
                  <div className="imgprev">
                    <img src={im.url} alt={im.label} loading="lazy" />
                    {im.isCover && <span className="imgcov">{app.ad.x.cover}</span>}
                  </div>
                  <div className="imgact">
                    <button className="imgb" aria-label={app.ad.x.left} onClick={im.left}>
                      ‹
                    </button>{' '}
                    <button className="imgb" aria-label={app.ad.x.right} onClick={im.right}>
                      ›
                    </button>{' '}
                    {im.notCover && (
                      <button className="imgb wide" onClick={im.cover}>
                        {app.ad.x.makeCover}
                      </button>
                    )}{' '}
                    <button
                      className="imgb"
                      aria-label={app.ad.x.mx.crop}
                      title={app.ad.x.mx.crop}
                      onClick={im.crop}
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
                    </button>
                    <button className="imgb del" aria-label={app.ad.x.rmImg} onClick={im.remove}>
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {app.noFormImgs && (
              <p className="mute" style={{ margin: '8px 0 0', fontSize: '13px' }}>
                {app.ad.x.noImgs}
              </p>
            )}
          </div>
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '6px',
              }}
            >
              <span className="lbl" style={{ margin: '0' }}>
                {app.ad.fVars}
              </span>
              <button className="btn btn-ghost btn-sm" onClick={app.addVariant}>
                {app.ad.addVar}
              </button>
            </div>
            <div
              className="r g-var h"
              role="row"
              style={{ background: '#FAFAFA', borderRadius: '8px', padding: '8px' }}
            >
              <span role="columnheader">{app.ad.fSize}</span>
              <span role="columnheader">{app.ad.fColor}</span>
              <span role="columnheader">{app.ad.fSku}</span>
              <span role="columnheader">{app.ad.fStock}</span>
              <span />
            </div>
            {app.formVariants.map((v, i) => (
              <div key={i} className="r g-var" role="row">
                <select className="input" aria-label={app.ad.fSize} value={v.size} onChange={v.onSize}>
                  <option value="S">S</option>
                  <option value="M">M</option>
                  <option value="L">L</option>
                  <option value="XL">XL</option>
                </select>{' '}
                <select className="input" aria-label={app.ad.fColor} value={v.color} onChange={v.onColor}>
                  <option value="Blush">{app.ad.col.Blush}</option>
                  <option value="Ivory">{app.ad.col.Ivory}</option>
                  <option value="Sage">{app.ad.col.Sage}</option>
                  <option value="Charcoal">{app.ad.col.Charcoal}</option>
                  <option value="Sky">{app.ad.col.Sky}</option>
                  <option value="Oat">{app.ad.col.Oat}</option>
                  <option value="Mint">{app.ad.col.Mint}</option>
                  <option value="Black">{app.ad.col.Black}</option>
                  <option value="White">{app.ad.col.White}</option>
                  <option value="Brown">{app.ad.col.Brown}</option>
                  <option value="Navy">{app.ad.col.Navy}</option>
                  <option value="Denim">{app.ad.col.Denim}</option>
                </select>{' '}
                <input
                  id={v.skuF.id}
                  className={v.skuF.cls}
                  aria-label={app.ad.fSku}
                  aria-invalid={v.skuF.invalid}
                  aria-describedby={v.skuF.describedBy}
                  title={v.skuF.msg || undefined}
                  value={v.sku}
                  onChange={v.onSku}
                />{' '}
                <input
                  id={v.stockF.id}
                  className={v.stockF.cls}
                  aria-label={app.ad.fStock}
                  aria-invalid={v.stockF.invalid}
                  aria-describedby={v.stockF.describedBy}
                  title={v.stockF.msg || undefined}
                  inputMode="numeric"
                  value={v.stock}
                  onChange={v.onStock}
                />{' '}
                <button className="icon-btn" aria-label={app.ad.rmVar} onClick={v.remove}>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#A12B3F"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>
            ))}
            {app.formVariants.map((v, i) => (
              <div key={'e' + i}>
                <FieldError f={v.skuF} />
                <FieldError f={v.stockF} />
              </div>
            ))}
          </div>
          {app.form.err && (
            <p className="err" role="alert" style={{ margin: '0' }}>
              {app.formErrText}
            </p>
          )}

          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost" onClick={app.closeForm}>
              {app.ad.cancel}
            </button>
            <button className="btn" onClick={app.saveForm}>
              {app.formCta}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReelFormModal() {
  const app = useApp();

  if (!app.rfOpen) return null;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={app.rfTitle}>
      <button className="scrim" aria-label={app.ad.close} onClick={app.closeRf} />
      <div className="modal dlgwide" style={{ width: 'min(720px,100%)' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <h2 className="serif" style={{ margin: '0', fontSize: '26px', fontWeight: '500' }}>
            {app.rfTitle}
          </h2>
          <button className="icon-btn" aria-label={app.ad.close} onClick={app.closeRf}>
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="formgrid">
            <div className="fld">
              <label className="lbl" htmlFor={app.rfF.name.id}>
                {app.ad.x.reelName}
              </label>
              <input
                id={app.rfF.name.id}
                className={app.rfF.name.cls}
                aria-invalid={app.rfF.name.invalid}
                aria-describedby={app.rfF.name.describedBy}
                value={app.rfv.name}
                onChange={app.onRfName}
              />
              <FieldError f={app.rfF.name} />
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="rf-namekm">
                {app.ad.x.reelNameKm}
              </label>
              <input
                id="rf-namekm"
                className="input"
                lang="km"
                value={app.rfv.nameKm}
                onChange={app.onRfNameKm}
              />
            </div>
          </div>
          <div className="formgrid">
            <div className="fld">
              <label className="lbl" htmlFor="rf-en">
                {app.ad.x.capEn}
              </label>
              <textarea id="rf-en" className="input" value={app.rfv.en} onChange={app.onRfEn} />
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="rf-km">
                {app.ad.x.capKm}
              </label>
              <textarea id="rf-km" className="input" lang="km" value={app.rfv.km} onChange={app.onRfKm} />
            </div>
          </div>
          <div className="fld">
            <label className="lbl" htmlFor={app.rfF.video.id}>
              {app.ad.x.videoUrl}
            </label>
            <div className="urlrow">
              <input
                id={app.rfF.video.id}
                className={app.rfF.video.cls}
                placeholder="https://.../reel.mp4"
                aria-invalid={app.rfF.video.invalid}
                aria-describedby={app.rfF.video.describedBy}
                value={app.rfv.video}
                onChange={app.onRfVideo}
              />
              <button className="btn btn-ghost btn-sm upbtn" onClick={app.cropRfVideo}>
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
                <span>{app.ad.x.mx.crop}</span>
              </button>
              <button className="btn btn-ghost btn-sm upbtn" onClick={app.upRfVideo}>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />
                </svg>
                <span>{app.ad.x.up.upVideo}</span>
              </button>
              <button className="btn btn-ghost btn-sm" onClick={app.clearRfVideo}>
                {app.ad.x.clear}
              </button>
            </div>
            <FieldError f={app.rfF.video} />
            <div style={{ marginTop: '8px' }}>
              <span className="mute" style={{ fontSize: '12px' }}>
                {app.ad.x.samples}
              </span>
              <div className="chiprow">
                {app.rfSamples.map((sm, i) => (
                  <button key={i} className={`chip ${sm.cls}`} aria-pressed={sm.on} onClick={sm.pick}>
                    {sm.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="fld">
            <label className="lbl" htmlFor={app.rfF.cover.id}>
              {app.ad.x.coverUrl}
            </label>
            <div className="urlrow">
              <input
                id={app.rfF.cover.id}
                className={app.rfF.cover.cls}
                placeholder="https://.../cover.jpg"
                aria-invalid={app.rfF.cover.invalid}
                aria-describedby={app.rfF.cover.describedBy}
                value={app.rfv.cover}
                onChange={app.onRfCover}
              />
              <button className="btn btn-ghost btn-sm upbtn" onClick={app.cropRfCover}>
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
                <span>{app.ad.x.mx.crop}</span>
              </button>
              <button className="btn btn-ghost btn-sm upbtn" onClick={app.rfCoverFromVideo}>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M10 9.5l4.5 2.5-4.5 2.5z" />
                </svg>
                <span>{app.ad.x.up.frameBtn}</span>
              </button>
              <button className="btn btn-ghost btn-sm upbtn" onClick={app.upRfCover}>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />
                </svg>
                <span>{app.ad.x.up.upCover}</span>
              </button>
              <button className="btn btn-ghost btn-sm" onClick={app.clearRfCover}>
                {app.ad.x.clear}
              </button>
            </div>
            <FieldError f={app.rfF.cover} />
            <div style={{ marginTop: '8px' }}>
              <span className="mute" style={{ fontSize: '12px' }}>
                {app.ad.x.up.presets}
              </span>
              <div className="presetrow">
                {app.coverPresets.map((pp, i) => (
                  <button
                    key={i}
                    className="presetbtn"
                    aria-label={pp.label}
                    title={pp.label}
                    onClick={pp.add}
                  >
                    <img src={pp.url} alt="" />
                    <span>{pp.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="upnote" role="note" style={{ marginTop: '10px' }}>
              {app.ad.x.up.vidNote}
            </div>
          </div>
          <div className="formgrid">
            <div className="fld">
              <label className="lbl" htmlFor={app.rfF.dur.id}>
                {app.ad.x.dur}
              </label>
              <input
                id={app.rfF.dur.id}
                className={app.rfF.dur.cls}
                inputMode="numeric"
                aria-invalid={app.rfF.dur.invalid}
                aria-describedby={app.rfF.dur.describedBy}
                value={app.rfv.dur}
                onChange={app.onRfDur}
              />
              <FieldError f={app.rfF.dur} />
            </div>
            <div className="fld">
              <span className="lbl">{app.ad.x.visibleLbl}</span>
              <button
                className={`sw ${app.rfv.swCls}`}
                role="switch"
                aria-checked={app.rfv.visible}
                aria-label={app.ad.x.visibleLbl}
                onClick={app.toggleRfVis}
              />
            </div>
          </div>
          <div>
            <span className="lbl" id={app.rfF.pid.id}>
              {app.ad.x.product}
            </span>
            <div
              className="chiprow"
              role="group"
              aria-labelledby={app.rfF.pid.id}
              aria-invalid={app.rfF.pid.invalid}
              aria-describedby={app.rfF.pid.describedBy}
            >
              {app.rfProds.map((pp, i) => (
                <button key={i} className={`chip ${pp.cls}`} aria-pressed={pp.on} onClick={pp.pick}>
                  {pp.label}
                </button>
              ))}
            </div>
            <FieldError f={app.rfF.pid} />
          </div>
          {app.rfErrText && (
            <p className="err" role="alert" style={{ margin: '0' }}>
              {app.rfErrText}
            </p>
          )}

          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost" onClick={app.closeRf}>
              {app.ad.cancel}
            </button>
            <button className="btn" onClick={app.saveRf}>
              {app.rfCta}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
