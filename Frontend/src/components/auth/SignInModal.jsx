import useAuth from '../../hooks/useAuth';
import ForgotPasswordOtp from './ForgotPasswordOtp';

export default function SignInModal() {
  const app = useAuth();

  if (!app.authOpen) return null;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={app.authTitle}>
      <button className="scrim" aria-label={app.ui.close} onClick={app.closeAuth} />
      <div className="modal dlg">
        <div
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}
        >
          <h2 className="serif" style={{ margin: '0', fontSize: '26px', fontWeight: '500' }}>
            {app.authTitle}
          </h2>
          <button className="icon-btn" aria-label={app.ui.close} onClick={app.closeAuth}>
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
        <p className="mute" style={{ margin: '8px 0 16px' }}>
          {app.authSub}
        </p>
        {app.authNoteOn && (
          <div className="gnote" style={{ margin: '0 0 16px' }}>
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
            <span>{app.authNote}</span>
          </div>
        )}{' '}
        {app.authLogin && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="fld">
              <label className="lbl" htmlFor="a-email">
                {app.ui.email}
              </label>
              <input
                id="a-email"
                className="input"
                type="email"
                value={app.auth.email}
                onChange={app.onAuthEmail}
              />
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="a-pw">
                {app.ui.password}
              </label>
              <input
                id="a-pw"
                className="input"
                type="password"
                value={app.auth.pw}
                onChange={app.onAuthPw}
              />
            </div>
            {app.authErrOn && (
              <p className="err" role="alert" style={{ margin: '0' }}>
                {app.authErr}
              </p>
            )}{' '}
            <button className={`btn authbtn ${app.busyCls}`} aria-busy={app.authBusy} onClick={app.doLogin}>
              <span className="spin" aria-hidden="true" />
              <span>{app.signBtnTxt}</span>
            </button>
            <p className="mute demohint">{app.ad.x.pf.custHint}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <button className="linkbtn" onClick={app.goForgot}>
                {app.ui.forgot}
              </button>{' '}
              <button className="linkbtn" onClick={app.goRegister}>
                {app.ui.createAcct}
              </button>
            </div>
          </div>
        )}{' '}
        {app.authAdmin && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="adminbadge">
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
                <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
              </svg>
              <span>{app.ad.x.pf.adminOnly}</span>
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="ad-email">
                {app.ui.email}
              </label>
              <input
                id="ad-email"
                className="input"
                type="email"
                autoComplete="username"
                value={app.auth.email}
                onChange={app.onAuthEmail}
              />
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="ad-pw">
                {app.ui.password}
              </label>
              <input
                id="ad-pw"
                className="input"
                type="password"
                autoComplete="current-password"
                value={app.auth.pw}
                onChange={app.onAuthPw}
              />
            </div>
            {app.authErrOn && (
              <p className="err" role="alert" style={{ margin: '0' }}>
                {app.authErr}
              </p>
            )}{' '}
            <button
              className={`btn authbtn ${app.busyCls}`}
              aria-busy={app.authBusy}
              onClick={app.doAdminLogin}
            >
              <span className="spin" aria-hidden="true" />
              <span>{app.adminBtnTxt}</span>
            </button>
            <p className="mute demohint">{app.ad.x.pf.adminHint}</p>
          </div>
        )}{' '}
        {app.authRegister && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="fld">
              <label className="lbl" htmlFor="r-name">
                {app.ui.fullName}
              </label>
              <input id="r-name" className="input" value={app.auth.name} onChange={app.onAuthName} />
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="r-email">
                {app.ui.email}
              </label>
              <input
                id="r-email"
                className="input"
                type="email"
                value={app.auth.email}
                onChange={app.onAuthEmail}
              />
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="r-pw">
                {app.ui.password}
              </label>
              <input
                id="r-pw"
                className="input"
                type="password"
                value={app.auth.pw}
                onChange={app.onAuthPw}
              />
            </div>
            {app.authErrOn && (
              <p className="err" role="alert" style={{ margin: '0' }}>
                {app.authErr}
              </p>
            )}{' '}
            <button className="btn" onClick={app.doRegister}>
              {app.ui.createAcct}
            </button>{' '}
            <button className="linkbtn" onClick={app.goLogin}>
              {app.ui.haveAcct}
            </button>
          </div>
        )}{' '}
        {app.authVerify && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="paybar" style={{ background: '#E4F3EA', color: '#25623F', margin: '0' }}>
              {app.authSentTo}
            </div>
            {app.apiMode && (
              <div className="fld">
                <label className="lbl" htmlFor="verify-in">
                  {app.ad.x.otp.lbl}
                </label>
                <input
                  id="verify-in"
                  className="input otpin"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength="6"
                  placeholder="••••••"
                  value={app.otpIn}
                  onChange={app.onOtpIn}
                />
              </div>
            )}
            {app.authErrOn && (
              <p className="err" role="alert" style={{ margin: '0' }}>
                {app.authErr}
              </p>
            )}{' '}
            <button className="btn" onClick={app.doVerify} disabled={app.authBusy}>
              {app.apiMode ? app.ad.x.otp.verify : app.ui.verifySim}
            </button>{' '}
            <button className="linkbtn" onClick={app.resendVerify}>
              {app.ui.resend}
            </button>
          </div>
        )}

        <ForgotPasswordOtp />
      </div>
    </div>
  );
}
