import useCart from "../../hooks/useCart";
import FieldError from "../common/FieldError";
import PhnomPenhMapPin from "./PhnomPenhMapPin";
import AutoLocate from "../common/AutoLocate";

export default function CheckoutModal() {
  const app = useCart();

  if (!app.cartOpen) return null;

  return (
    <div
      className="overlay right"
      role="dialog"
      aria-modal="true"
      aria-label={app.ui.cartDialog}
    >
      <button
        className="scrim"
        aria-label={app.ui.closeCart}
        onClick={app.closeCart}
      />
      <div className="drawer">
        {app.stepCart && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              height: "100%",
              minHeight: "0",
            }}
          >
            <div className="drawerhead">
              <h2
                className="serif"
                style={{ margin: "0", fontSize: "22px", fontWeight: "500" }}
              >
                {app.cartTitle}
              </h2>
              <button
                className="icon-btn"
                aria-label={app.ui.closeCart}
                onClick={app.closeCart}
              >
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
            {app.noLines && (
              <div
                className="drawerbody"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  gap: "8px",
                }}
              >
                <h3
                  className="serif"
                  style={{ margin: "0", fontSize: "22px", fontWeight: "500" }}
                >
                  {app.ui.emptyTitle}
                </h3>
                <p className="mute" style={{ margin: "0 0 16px" }}>
                  {app.ui.emptyText}
                </p>
                <button className="btn" onClick={app.keepShopping}>
                  {app.ui.startShop}
                </button>
              </div>
            )}{" "}
            {app.hasLines && (
              <>
                <div className="drawerbody">
                  {app.guestNote && (
                    <div className="gnote">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 11v5M12 8h.01" />
                      </svg>
                      <span>{app.ui.guestCartNote}</span>
                    </div>
                  )}{" "}
                  {app.lines.map((l, i) => (
                    <div key={i} className="line xline">
                      <button
                        className="xbtn"
                        aria-label={l.removeLabel}
                        title={l.removeLabel}
                        onClick={l.remove}
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          aria-hidden="true"
                        >
                          <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                      </button>
                      <div className="thumb">
                        <svg viewBox="0 0 200 240" aria-hidden="true">
                          <path
                            d={l.path}
                            fill={l.hex}
                            stroke="#2D2628"
                            strokeOpacity=".35"
                            strokeWidth="3"
                            strokeLinejoin="round"
                          />
                        </svg>
                        {l.hasImg && <img className="pxi" src={l.img} alt="" />}
                      </div>
                      <div style={{ flex: "1", minWidth: "0" }}>
                        <div
                          className="xhead"
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: "8px",
                          }}
                        >
                          <span style={{ fontWeight: "600" }}>{l.name}</span>
                          <span style={{ fontWeight: "600" }}>
                            {l.totalText}
                          </span>
                        </div>
                        <div className="mute" style={{ fontSize: "13px" }}>
                          {l.meta}
                        </div>
                        <div className="mute" style={{ fontSize: "12.5px" }}>
                          {l.eachText}
                        </div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "10px",
                            marginTop: "8px",
                            flexWrap: "wrap",
                          }}
                        >
                          <div className="qty">
                            <button aria-label={l.decLabel} onClick={l.dec}>
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#2D2628"
                                strokeWidth="2"
                                strokeLinecap="round"
                                aria-hidden="true"
                              >
                                <path d="M5 12h14" />
                              </svg>
                            </button>
                            <span>{l.qty}</span>
                            <button aria-label={l.incLabel} onClick={l.inc}>
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#2D2628"
                                strokeWidth="2"
                                strokeLinecap="round"
                                aria-hidden="true"
                              >
                                <path d="M12 5v14M5 12h14" />
                              </svg>
                            </button>
                          </div>
                          <button
                            className="linkbtn savelater"
                            onClick={l.later}
                          >
                            {app.ad.x.saveLater}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="drawerfoot">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontWeight: "700",
                      fontSize: "16px",
                    }}
                  >
                    <span>
                      {app.ui.subtotal}{" "}
                      <span className="mute itemsn">· {app.itemsNText}</span>
                    </span>
                    <span>{app.subtotalText}</span>
                  </div>
                  <p
                    className="mute"
                    style={{ margin: "4px 0 14px", fontSize: "13px" }}
                  >
                    {app.ui.shipAtCheckout}
                  </p>
                  <button
                    className="btn"
                    style={{ width: "100%" }}
                    onClick={app.toCheckout}
                  >
                    {app.checkoutCta}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {app.stepForm && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              height: "100%",
              minHeight: "0",
            }}
          >
            <div className="drawerhead">
              <div
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <button
                  className="icon-btn"
                  aria-label={app.ui.back}
                  onClick={app.backToCart}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#2D2628"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
                <h2
                  className="serif"
                  style={{ margin: "0", fontSize: "22px", fontWeight: "500" }}
                >
                  {app.ui.checkoutTitle}
                </h2>
              </div>
              <button
                className="icon-btn"
                aria-label={app.ui.closeCart}
                onClick={app.closeCart}
              >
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
            <div
              className="drawerbody"
              style={{
                paddingTop: "16px",
                paddingBottom: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div
                className="costeps"
                role="list"
                aria-label={app.ui.checkoutTitle}
              >
                <div className={`cs ${app.st1Cls}`} role="listitem">
                  <span className="csn">1</span>
                  <span>{app.ui.step1}</span>
                </div>
                <span className="csl" aria-hidden="true" />
                <div className={`cs ${app.st2Cls}`} role="listitem">
                  <span className="csn">2</span>
                  <span>{app.ui.step2}</span>
                </div>
              </div>
              <div className="ppnote">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
                <span>{app.ui.ppOnly}</span>
              </div>
              <div className={`cbox cform ${app.phoneCls}`}>
                <div className="lbl" style={{ margin: "0" }}>
                  {app.ui.contactLbl}
                </div>
                <div className="cfrow">
                  <div className="fld">
                    <label className="lbl" htmlFor={app.coF.name.id}>
                      {app.ui.fullName}
                    </label>
                    <input
                      id={app.coF.name.id}
                      className={app.coF.name.cls}
                      autoComplete="name"
                      aria-invalid={app.coF.name.invalid}
                      aria-describedby={app.coF.name.describedBy}
                      value={app.coName}
                      onChange={app.onCoName}
                      onBlur={app.onCoNameBlur}
                    />
                    <FieldError f={app.coF.name} />
                  </div>
                  <div className="fld">
                    <label className="lbl" htmlFor={app.coF.phone.id}>
                      {app.ad.x.phoneLbl}{" "}
                      {!app.apiMode && (
                        <span className="mute optl">{app.ad.x.optional}</span>
                      )}
                    </label>
                    <input
                      id={app.coF.phone.id}
                      className={app.coF.phone.cls}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      aria-invalid={app.coF.phone.invalid}
                      aria-describedby={app.coF.phone.describedBy}
                      value={app.coPhone}
                      onChange={app.onCoPhone}
                      onBlur={app.onCoPhoneBlur}
                    />
                    <FieldError f={app.coF.phone} />
                  </div>
                </div>
                <p className="mute destnote">{app.ad.x.phoneHint}</p>
              </div>
              {/* The shop delivers in Phnom Penh and Kandal province (business rules) */}
                <div>
                  {app.hasSaved && (
                    <div style={{ marginBottom: "12px" }}>
                      <span className="lbl">{app.ui.savedAddr}</span>
                      <div className="chiprow">
                        {app.savedChips.map((a, i) => (
                          <button
                            key={i}
                            className={`chip ${a.cls}`}
                            aria-pressed={a.on}
                            onClick={a.pick}
                          >
                            {a.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="locw">
                    <AutoLocate loc={app.cl} />
                    <div className="lochead">
                      <span className="lbl" style={{ margin: "0" }}>
                        {app.ui.locTitle}
                      </span>
                    </div>
                    <div className="locact">
                      <button
                        className="btn btn-sm locbtn"
                        aria-busy={app.cl.busy}
                        onClick={app.cl.detect}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z" />
                          <circle cx="12" cy="10" r="2.5" />
                        </svg>
                        <span>{app.ui.locShare}</span>
                      </button>
                      {app.cl.hasSaved && (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={app.cl.useSaved}
                        >
                          {app.ui.locSaved}
                        </button>
                      )}
                    </div>
                    <div className="fld" style={{ marginTop: "12px" }}>
                      <label className="lbl" htmlFor="cl-link">
                        {app.ui.locPaste}
                      </label>
                      <div className="linkrow">
                        <input
                          id="cl-link"
                          className="input"
                          placeholder={app.ui.locPastePh}
                          value={app.cl.linkVal}
                          onChange={app.cl.onLink}
                        />
                        <button
                          className="btn btn-ghost"
                          onClick={app.cl.applyLink}
                        >
                          {app.ui.locUse}
                        </button>
                      </div>
                    </div>
                    {app.cl.hasMsg && (
                      <p className={`locmsg ${app.cl.cls}`} role="status">
                        {app.cl.msg}
                      </p>
                    )}{" "}
                    {app.cl.has && (
                      <div className="pinprev">
                        <PhnomPenhMapPin
                          pinTransform={app.cl.pinT}
                          label={app.ui.locPin}
                        />
                        <div className="pinmeta">
                          <div className="pinsrc">{app.cl.srcText}</div>
                          <div className="pincoord">{app.cl.pinText}</div>
                          <div className="pinact">
                            <a
                              className="linkbtn"
                              href={app.cl.mapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {app.ui.locOpen}
                            </a>
                            <button className="linkbtn" onClick={app.cl.clear}>
                              {app.ui.locClear}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="cfrow" style={{ marginTop: "12px" }}>
                      <div className="fld">
                        <label className="lbl" htmlFor={app.coF.sangkat.id}>
                          {app.ui.coSangkat}
                        </label>
                        <input
                          id={app.coF.sangkat.id}
                          className={app.coF.sangkat.cls}
                          autoComplete="address-level3"
                          placeholder={app.ui.coSangkatPh}
                          aria-invalid={app.coF.sangkat.invalid}
                          aria-describedby={app.coF.sangkat.describedBy}
                          value={app.coSangkat}
                          onChange={app.onCoSangkat}
                          onBlur={app.onCoSangkatBlur}
                        />
                        <FieldError f={app.coF.sangkat} />
                      </div>
                      <div className="fld">
                        <label className="lbl" htmlFor={app.coF.street.id}>
                          {app.ui.coStreet}
                        </label>
                        <input
                          id={app.coF.street.id}
                          className={app.coF.street.cls}
                          autoComplete="street-address"
                          placeholder={app.ui.coStreetPh}
                          aria-invalid={app.coF.street.invalid}
                          aria-describedby={app.coF.street.describedBy}
                          value={app.coStreet}
                          onChange={app.onCoStreet}
                          onBlur={app.onCoStreetBlur}
                        />
                        <FieldError f={app.coF.street} />
                      </div>
                    </div>
                    <div className="fld" style={{ marginTop: "12px" }}>
                      <label className="lbl" htmlFor="cl-note">
                        {app.ui.locLandmark}
                      </label>
                      <input
                        id="cl-note"
                        className="input"
                        placeholder={app.ui.locLandmarkPh}
                        value={app.cl.note}
                        onChange={app.cl.onNote}
                      />
                    </div>
                  </div>
                </div>
              <div className="card sumcard" style={{ padding: "16px" }}>
                <div style={{ fontWeight: "700", marginBottom: "8px" }}>
                  {app.ui.summary}
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "14px",
                  }}
                >
                  <span>
                    {app.ui.subtotal} ({app.itemsText})
                  </span>
                  <span>{app.subtotalText}</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "12px",
                    fontSize: "14px",
                    marginTop: "4px",
                  }}
                >
                  <span>{app.ui.deliveryTo}</span>
                  <span style={{ textAlign: "right" }}>{app.sumLoc}</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "14px",
                    marginTop: "4px",
                  }}
                >
                  <span>{app.ui.shipping}</span>
                  <span>{app.shippingText}</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "18px",
                    fontWeight: "700",
                    marginTop: "8px",
                    paddingTop: "8px",
                    borderTop: "1px solid #E2E0E1",
                  }}
                >
                  <span>{app.ui.total}</span>
                  <span>{app.totalText}</span>
                </div>
                <div
                  className="mute"
                  style={{ textAlign: "right", fontSize: "13px" }}
                >
                  {app.totalAlt}
                </div>
              </div>
              {app.coErr && (
                <p className="err" role="alert" style={{ margin: "0" }}>
                  {app.coErrText}
                </p>
              )}
              {import.meta.env.DEV && (
                <p className="mute" style={{ margin: "0", fontSize: "12px" }}>
                  {app.ui.protoNote}
                </p>
              )}
            </div>
            <div className="drawerfoot">
              <button
                className="btn"
                style={{ width: "100%" }}
                onClick={app.toPay}
              >
                {app.ui.contPay}
              </button>
            </div>
          </div>
        )}

        {app.stepPay2 && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              height: "100%",
              minHeight: "0",
            }}
          >
            <div className="drawerhead">
              <div
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <button
                  className="icon-btn"
                  aria-label={app.ui.changeLoc}
                  onClick={app.backToLoc}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#2D2628"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
                <h2
                  className="serif"
                  style={{ margin: "0", fontSize: "22px", fontWeight: "500" }}
                >
                  {app.ui.payment}
                </h2>
              </div>
              <button
                className="icon-btn"
                aria-label={app.ui.closeCart}
                onClick={app.closeCart}
              >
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
            <div
              className="drawerbody"
              style={{
                paddingTop: "16px",
                paddingBottom: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div
                className="costeps"
                role="list"
                aria-label={app.ui.checkoutTitle}
              >
                <div className={`cs ${app.st1Cls}`} role="listitem">
                  <span className="csn">1</span>
                  <span>{app.ui.step1}</span>
                </div>
                <span className="csl" aria-hidden="true" />
                <div className={`cs ${app.st2Cls}`} role="listitem">
                  <span className="csn">2</span>
                  <span>{app.ui.step2}</span>
                </div>
              </div>
              <div className="locsum">
                <span className="dlvic">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>
                </span>
                <div className="dlvtx">
                  <div className="dlvh">{app.sumHead}</div>
                  <div style={{ fontWeight: "600" }}>{app.sumMain}</div>
                  {app.hasSumNote && (
                    <div className="mute" style={{ fontSize: "13px" }}>
                      {app.sumNote}
                    </div>
                  )}
                </div>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={app.backToLoc}
                >
                  {app.ui.changeLoc}
                </button>
              </div>
              <div>
                <span className="lbl">{app.ui.payment}</span>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                  }}
                  role="group"
                  aria-label={app.ui.payment}
                >
                  {app.payOpts.map((m, i) => (
                    <button
                      key={i}
                      className={`paycard ${m.cls}`}
                      aria-pressed={m.on}
                      onClick={m.pick}
                    >
                      <span className="radio" />{" "}
                      <span>
                        <span style={{ display: "block", fontWeight: "700" }}>
                          {m.label}
                        </span>
                        <span
                          className="mute"
                          style={{ display: "block", fontSize: "13px" }}
                        >
                          {m.desc}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div className="mute" style={{ fontSize: "13px" }}>
                  {app.ui.amountDue}
                </div>
                <div style={{ fontSize: "30px", fontWeight: "700" }}>
                  {app.totalText}
                </div>
                <div className="mute" style={{ fontSize: "13px" }}>
                  {app.totalAlt}
                </div>
              </div>
              {app.pay2Khqr && (
                <div className="qrbox">
                  <svg viewBox="0 0 29 29" role="img" aria-label={app.ui.qrAlt}>
                    <rect width="29" height="29" fill="#fff" />
                    <path d={app.dqrPath} fill="#2D2628" />
                  </svg>
                  <div style={{ fontWeight: "700" }}>KHQR / Bakong</div>
                  <div
                    className="mute"
                    style={{ fontSize: "13px", textAlign: "center" }}
                  >
                    {app.ui.qrHelp}
                  </div>
                </div>
              )}{" "}
              {app.pay2KhqrApi && (
                <div className="qrbox">
                  <div style={{ fontWeight: "700" }}>KHQR / Bakong</div>
                  <div
                    className="mute"
                    style={{ fontSize: "13px", textAlign: "center" }}
                  >
                    {app.ui.qrAfter}
                  </div>
                </div>
              )}{" "}
              {app.pay2Aba && (
                <div className="qrbox">
                  <div
                    style={{
                      width: "64px",
                      height: "64px",
                      borderRadius: "12px",
                      background: "#2D2628",
                      color: "#fff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: "800",
                      fontSize: "18px",
                    }}
                  >
                    ABA
                  </div>
                  <div style={{ fontWeight: "700" }}>ABA PayWay</div>
                  <div
                    className="mute"
                    style={{ fontSize: "13px", textAlign: "center" }}
                  >
                    {app.ui.abaHelp}
                  </div>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={app.abaRedirect}
                  >
                    {app.ui.abaGo}
                  </button>
                </div>
              )}
              <p className="mute" style={{ margin: "0", fontSize: "13px" }}>
                {app.ui.payStepNote}
              </p>
              {app.coErr && (
                <p className="err" role="alert" style={{ margin: "0" }}>
                  {app.coErrText}
                </p>
              )}
            </div>
            <div className="drawerfoot">
              <button
                className="btn"
                style={{ width: "100%" }}
                onClick={app.confirmPay}
                disabled={app.coBusy}
              >
                {app.ui.confirmPay} · {app.totalText}
              </button>
            </div>
          </div>
        )}

        {app.stepPay && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              height: "100%",
              minHeight: "0",
            }}
          >
            <div className="drawerhead">
              <h2
                className="serif"
                style={{ margin: "0", fontSize: "22px", fontWeight: "500" }}
              >
                {app.ui.payTitle}
              </h2>
              <button
                className="icon-btn"
                aria-label={app.ui.closeCart}
                onClick={app.closeCart}
              >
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
            <div
              className="drawerbody"
              style={{
                paddingTop: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ fontWeight: "700" }}>{app.payOrderId}</span>
                <span className={`badge ${app.payStCls}`}>
                  {app.payStLabel}
                </span>
              </div>
              {app.payActive && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                  }}
                >
                  <div className="paybar">
                    <span>{app.ui.reservedFor}</span>
                    <span
                      className="cdown"
                      style={{ fontSize: "22px" }}
                      aria-live="off"
                    >
                      {app.payClock}
                    </span>
                  </div>
                  <div style={{ textAlign: "center" }}>
                    <div className="mute" style={{ fontSize: "13px" }}>
                      {app.ui.amountDue}
                    </div>
                    <div style={{ fontSize: "30px", fontWeight: "700" }}>
                      {app.payTotal}
                    </div>
                    <div className="mute" style={{ fontSize: "13px" }}>
                      {app.payTotalAlt}
                    </div>
                  </div>
                  {app.payIsKhqr && (
                    <div className="qrbox">
                      <svg
                        viewBox="0 0 29 29"
                        role="img"
                        aria-label={app.ui.qrAlt}
                      >
                        <rect width="29" height="29" fill="#fff" />
                        <path d={app.qrPath} fill="#2D2628" />
                      </svg>
                      <div style={{ fontWeight: "700" }}>KHQR / Bakong</div>
                      <div
                        className="mute"
                        style={{ fontSize: "13px", textAlign: "center" }}
                      >
                        {app.ui.qrHelp}
                      </div>
                    </div>
                  )}{" "}
                  {app.payApi && (
                    <div className="qrbox">
                      {app.payQrImg && (
                        <img
                          src={app.payQrImg}
                          alt={app.ui.qrAltLive}
                          width="220"
                          height="220"
                          style={{
                            background: "#fff",
                            borderRadius: "8px",
                            imageRendering: "pixelated",
                          }}
                        />
                      )}
                      {app.payQrLoading && (
                        <div
                          style={{
                            width: "220px",
                            height: "220px",
                            borderRadius: "8px",
                            background: "#F4EFEA",
                          }}
                          aria-hidden="true"
                        />
                      )}
                      <div style={{ fontWeight: "700" }}>KHQR / Bakong</div>
                      <div
                        className="mute"
                        role={app.payFailed ? "alert" : undefined}
                        style={{ fontSize: "13px", textAlign: "center" }}
                      >
                        {app.payFailed ? app.ui.payFailedNote : app.ui.qrHelpLive}
                      </div>
                    </div>
                  )}{" "}
                  {app.payIsAba && (
                    <div className="qrbox">
                      <div
                        style={{
                          width: "64px",
                          height: "64px",
                          borderRadius: "16px",
                          background: "#2D2628",
                          color: "#fff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: "800",
                          fontSize: "18px",
                        }}
                      >
                        ABA
                      </div>
                      <div style={{ fontWeight: "700" }}>ABA PayWay</div>
                      <div
                        className="mute"
                        style={{ fontSize: "13px", textAlign: "center" }}
                      >
                        {app.ui.abaHelp}
                      </div>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={app.abaRedirect}
                      >
                        {app.ui.abaGo}
                      </button>
                    </div>
                  )}{" "}
                  {app.payCanCheck && (
                    <>
                      <button
                        className="btn"
                        onClick={app.payCheck}
                        disabled={app.payCheckOff}
                      >
                        {app.payCheckOff && !app.payBusy
                          ? app.ui.payCheckWait
                          : app.ui.payCheck}
                      </button>
                      <p
                        className="mute"
                        style={{ margin: "0", fontSize: "13px", textAlign: "center" }}
                      >
                        {app.ui.payWaitAuto}
                      </p>
                    </>
                  )}
                  {app.payCanNewQr && (
                    <button
                      className="btn"
                      onClick={app.payNewQr}
                      disabled={app.payBusy}
                    >
                      {app.ui.payNewQr}
                    </button>
                  )}
                  {app.payCanSim && (
                    <>
                      {app.payApi && (
                        <p
                          className="mute"
                          style={{ margin: "0", fontSize: "12px", textAlign: "center" }}
                        >
                          {app.ui.payDevNote}
                        </p>
                      )}
                      <button
                        className={app.payApi ? "btn btn-ghost" : "btn"}
                        onClick={app.simulatePaid}
                        disabled={app.payBusy}
                      >
                        {app.ui.simPaid}
                      </button>
                      {app.payApi && (
                        <button
                          className="btn btn-ghost"
                          onClick={app.simWrong}
                          disabled={app.payBusy}
                        >
                          {app.ui.simWrong}
                        </button>
                      )}
                    </>
                  )}{" "}
                  <button className="btn btn-ghost" onClick={app.payLater}>
                    {app.ui.payLater}
                  </button>{" "}
                  {app.payCanSim && (
                    <button className="linkbtn" onClick={app.simulateTimeout}>
                      {app.ui.simTimeout}
                    </button>
                  )}
                </div>
              )}{" "}
              {app.payExpired && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <div
                    className="paybar"
                    style={{ background: "#FFE9EC", color: "#A12B3F" }}
                  >
                    {app.ui.expiredNote}
                  </div>
                  <button className="btn" onClick={app.keepShopping}>
                    {app.ui.continueShop}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {app.stepDone && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              height: "100%",
              minHeight: "0",
            }}
          >
            <div className="drawerhead">
              <h2
                className="serif"
                style={{ margin: "0", fontSize: "22px", fontWeight: "500" }}
              >
                {app.ui.orderDone}
              </h2>
              <button
                className="icon-btn"
                aria-label={app.ui.closeCart}
                onClick={app.closeCart}
              >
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
            <div className="drawerbody okx">
              <div className="okx-hero">
                <div className="okmark okx-mark" aria-hidden="true">
                  <span className="okring" />
                  <svg
                    width="30"
                    height="30"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path className="okpath" d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </div>
                <span className="okchip">{app.ui.okChip}</span>
                <h3 className="serif okx-title">{app.ui.thanks}</h3>
                <p className="okx-sub">{app.ui.confirmed}</p>
              </div>

              <section className="okx-receipt" aria-label={app.ui.okReceipt}>
                <div className="okx-rhead">
                  <div>
                    <span className="okx-lbl">{app.ui.okOrder}</span>
                    <b className="okx-no">{app.doneId}</b>
                  </div>
                  <span className="okx-date">{app.doneDate}</span>
                </div>
                <ul className="okx-items">
                  {app.doneLines.map((l, i) => (
                    <li key={i}>
                      <span className="okx-thumb" aria-hidden="true">
                        <svg viewBox="0 0 200 240">
                          <path
                            d={l.path}
                            fill={l.hex}
                            stroke="#2D2628"
                            strokeOpacity=".35"
                            strokeWidth="3"
                            strokeLinejoin="round"
                          />
                        </svg>
                        {l.hasImg && <img src={l.img} alt="" />}
                      </span>
                      <span className="okx-iname">
                        <b>{l.name}</b>
                        <small>{l.meta}</small>
                      </span>
                      <span className="okx-iprice">{l.priceText}</span>
                    </li>
                  ))}
                </ul>
                <div className="okx-sums">
                  <div>
                    <span>{app.ui.subtotal}</span>
                    <span>{app.doneSubText}</span>
                  </div>
                  <div>
                    <span>{app.ui.okDelivery}</span>
                    <span>{app.doneShipText}</span>
                  </div>
                  <div className="okx-total">
                    <span>{app.ui.total}</span>
                    <span>
                      <b>{app.doneTotal}</b>
                      <small>{app.doneTotalAlt}</small>
                    </span>
                  </div>
                </div>
                <div className={`okx-paid ${app.donePaid ? "on" : ""}`}>
                  <span className="okx-dot" aria-hidden="true" />
                  <span>
                    {app.donePaid ? app.ui.okPaidVia : app.ui.okPayOnArrival}
                  </span>
                  <b>{app.doneMethod}</b>
                </div>
              </section>

              <section className="okx-next" aria-label={app.ui.tracking}>
                <span className="okx-lbl">{app.ui.trk.next}</span>
                <div className="okx-track" style={{ "--okx-p": app.doneProgress }}>
                  <span className="okx-bar" aria-hidden="true" />
                  <ol>
                    {app.doneSteps.map((t, i) => (
                      <li key={i} className={t.cls} aria-current={t.cur}>
                        <span className="okx-pt" aria-hidden="true" />
                        <span className="okx-pl">{t.title}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                <p className="okx-now">
                  <b>{app.doneCurTitle}</b> · {app.doneCurSub}
                </p>
              </section>

              <p className="okx-note">{app.ui.doneNote}</p>
            </div>
            <div className="drawerfoot okx-foot">
              <button className="btn btn-ghost" onClick={app.keepShopping}>
                {app.ui.continueShop}
              </button>
              <button className="btn" onClick={app.viewMyOrders}>
                {app.ui.viewOrders}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
