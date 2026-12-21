import useAuth from '../../hooks/useAuth';
import FieldError from '../common/FieldError';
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
          <form
            style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            onSubmit={(e) => {
              e.preventDefault();
              app.doLogin();
            }}
          >
            <div className="fld">
              <label className="lbl" htmlFor={app.authF.email.id}>
                {app.ui.email}
              </label>
              <input
                id={app.authF.email.id}
                className={app.authF.email.cls}
                type="email"
                autoComplete="email"
                aria-invalid={app.authF.email.invalid}
                aria-describedby={app.authF.email.describedBy}
                value={app.auth.email}
                onChange={app.onAuthEmail}
                onBlur={app.onAuthEmailBlur}
              />
              <FieldError f={app.authF.email} />
            </div>
            <div className="fld">
              <label className="lbl" htmlFor={app.authF.pw.id}>
                {app.ui.password}
              </label>
              <input
                id={app.authF.pw.id}
                className={app.authF.pw.cls}
                type="password"
                autoComplete="current-password"
                aria-invalid={app.authF.pw.invalid}
                aria-describedby={app.authF.pw.describedBy}
                value={app.auth.pw}
                onChange={app.onAuthPw}
                onBlur={app.onAuthPwBlur}
              />
              <FieldError f={app.authF.pw} />
            </div>
            {app.authErrOn && (
              <p className="err" role="alert" style={{ margin: '0' }}>
                {app.authErr}
              </p>
            )}{' '}
            <button
              type="submit"
              className={`btn authbtn ${app.busyCls}`}
              aria-busy={app.authBusy}
              disabled={app.authBusy}
            >
              <span className="spin" aria-hidden="true" />
              <span>{app.signBtnTxt}</span>
            </button>
            <p className="mute demohint">{app.ad.x.pf.custHint}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="linkbtn" onClick={app.goForgot}>
                {app.ui.forgot}
              </button>{' '}
              <button type="button" className="linkbtn" onClick={app.goRegister}>
                {app.ui.createAcct}
              </button>
            </div>
          </form>
        )}{' '}
        {app.authAdmin && (
          <form
            style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            onSubmit={(e) => {
              e.preventDefault();
              app.doAdminLogin();
            }}
          >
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
              <label className="lbl" htmlFor={app.authF.email.id}>
                {app.ui.email}
              </label>
              <input
                id={app.authF.email.id}
                className={app.authF.email.cls}
                type="email"
                autoComplete="email"
                aria-invalid={app.authF.email.invalid}
                aria-describedby={app.authF.email.describedBy}
                value={app.auth.email}
                onChange={app.onAuthEmail}
                onBlur={app.onAuthEmailBlur}
              />
              <FieldError f={app.authF.email} />
            </div>
            <div className="fld">
              <label className="lbl" htmlFor={app.authF.pw.id}>
                {app.ui.password}
              </label>
              <input
                id={app.authF.pw.id}
                className={app.authF.pw.cls}
                type="password"
                autoComplete="current-password"
                aria-invalid={app.authF.pw.invalid}
                aria-describedby={app.authF.pw.describedBy}
                value={app.auth.pw}
                onChange={app.onAuthPw}
                onBlur={app.onAuthPwBlur}
              />
              <FieldError f={app.authF.pw} />
            </div>
            {app.authErrOn && (
              <p className="err" role="alert" style={{ margin: '0' }}>
                {app.authErr}
              </p>
            )}{' '}
            <button
              type="submit"
              className={`btn authbtn adminsubmit ${app.busyCls}`}
              aria-busy={app.authBusy}
              disabled={app.authBusy}
            >
              <span className="spin" aria-hidden="true" />
              <svg
                className="aslock"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="5" y="11" width="14" height="10" rx="2.5" />
                <path d="M8 11V8a4 4 0 018 0v3" />
              </svg>
              <span className="astxt">{app.adminBtnTxt}</span>
              <svg
                className="asarrow"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <p className="mute demohint">{app.ad.x.pf.adminHint}</p>
          </form>
        )}{' '}
        {app.authRegister && (
          <form
            style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            onSubmit={(e) => {
              e.preventDefault();
              app.doRegister();
            }}
          >
            <div className="fld">
              <label className="lbl" htmlFor={app.authF.name.id}>
                {app.ui.fullName}
              </label>
              <input
                id={app.authF.name.id}
                className={app.authF.name.cls}
                autoComplete="name"
                aria-invalid={app.authF.name.invalid}
                aria-describedby={app.authF.name.describedBy}
                value={app.auth.name}
                onChange={app.onAuthName}
              />
              <FieldError f={app.authF.name} />
            </div>
            <div className="fld">
              <label className="lbl" htmlFor={app.authF.email.id}>
                {app.ui.email}
              </label>
              <input
                id={app.authF.email.id}
                className={app.authF.email.cls}
                type="email"
                autoComplete="email"
                aria-invalid={app.authF.email.invalid}
                aria-describedby={app.authF.email.describedBy}
                value={app.auth.email}
                onChange={app.onAuthEmail}
                onBlur={app.onAuthEmailBlur}
              />
              <FieldError f={app.authF.email} />
            </div>
            <div className="fld">
              <label className="lbl" htmlFor={app.authF.pw.id}>
                {app.ui.password}
              </label>
              <input
                id={app.authF.pw.id}
                className={app.authF.pw.cls}
                type="password"
                autoComplete="new-password"
                aria-invalid={app.authF.pw.invalid}
                aria-describedby={app.authF.pw.describedBy}
                value={app.auth.pw}
                onChange={app.onAuthPw}
                onBlur={app.onAuthPwBlur}
              />
              <FieldError f={app.authF.pw} />
            </div>
            {app.authErrOn && (
              <p className="err" role="alert" style={{ margin: '0' }}>
                {app.authErr}
              </p>
            )}{' '}
            <button type="submit" className="btn" disabled={app.authBusy}>
              {app.ui.createAcct}
            </button>{' '}
            <button type="button" className="linkbtn" onClick={app.goLogin}>
              {app.ui.haveAcct}
            </button>
          </form>
        )}{' '}
        {app.authVerify && (
          <form
            style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            onSubmit={(e) => {
              e.preventDefault();
              app.doVerify();
            }}
          >
            <div className="paybar" style={{ background: '#E4F3EA', color: '#25623F', margin: '0' }}>
              {app.authSentTo}
            </div>
            {app.apiMode && (
              <div className="fld">
                <label className="lbl" htmlFor={app.authF.otp.id}>
                  {app.ad.x.otp.lbl}
                </label>
                <input
                  id={app.authF.otp.id}
                  className={`${app.authF.otp.cls} otpin`}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength="6"
                  placeholder="••••••"
                  aria-invalid={app.authF.otp.invalid}
                  aria-describedby={app.authF.otp.describedBy}
                  value={app.otpIn}
                  onChange={app.onOtpIn}
                  onBlur={app.onOtpBlur}
                />
                <FieldError f={app.authF.otp} />
              </div>
            )}
            {app.authErrOn && (
              <p className="err" role="alert" style={{ margin: '0' }}>
                {app.authErr}
              </p>
            )}{' '}
            <button type="submit" className="btn" disabled={app.authBusy}>
              {app.apiMode ? app.ad.x.otp.verify : app.ui.verifySim}
            </button>{' '}
            <button type="button" className="linkbtn" onClick={app.resendVerify}>
              {app.ui.resend}
            </button>
          </form>
        )}

        <ForgotPasswordOtp />
      </div>
    </div>
  );
}
