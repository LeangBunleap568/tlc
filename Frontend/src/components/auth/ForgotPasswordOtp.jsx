import useOtp from '../../hooks/useOtp';
import FieldError from '../common/FieldError';

export default function ForgotPasswordOtp() {
  const app = useOtp();

  return (
    <>
      {app.authForgot && (
        <form
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
          onSubmit={(e) => {
            e.preventDefault();
            app.doForgot();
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
          {app.authErrOn && (
            <p className="err" role="alert" style={{ margin: '0' }}>
              {app.authErr}
            </p>
          )}{' '}
          <button type="submit" className="btn">
            {app.ad.x.otp.sendCode}
          </button>{' '}
          <button type="button" className="linkbtn" onClick={app.goLogin}>
            {app.ui.backSignIn}
          </button>
        </form>
      )}

      {app.authOtp && (
        <form
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
          onSubmit={(e) => {
            e.preventDefault();
            app.doOtp();
          }}
        >
          {app.apiMode ? (
            <div className="paybar" style={{ background: '#E4F3EA', color: '#25623F', margin: '0' }}>
              {app.authSentTo}
              <span className="mute" style={{ display: 'block', fontSize: '12px', marginTop: '4px' }}>
                {app.ad.x.otp.exp}
              </span>
            </div>
          ) : (
            <div className="otpdemo" role="note">
              <span>{app.otpDemo}</span> <strong className="otpcode">{app.otpCode}</strong>
              <span className="mute" style={{ display: 'block', fontSize: '12px', marginTop: '4px' }}>
                {app.ad.x.otp.exp}
              </span>
            </div>
          )}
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
            {app.authF.otp.bad && !app.apiMode && <span className="mute">({app.otpLeft})</span>}
          </div>
          {app.authErrOn && (
            <p className="err" role="alert" style={{ margin: '0' }}>
              {app.authErr} {!app.apiMode && <span className="mute">({app.otpLeft})</span>}
            </p>
          )}{' '}
          <button type="submit" className="btn">
            {app.ad.x.otp.verify}
          </button>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" className="linkbtn" onClick={app.resendOtp}>
              {app.ad.x.otp.resend}
            </button>
            <button type="button" className="linkbtn" onClick={app.goLogin}>
              {app.ui.backSignIn}
            </button>
          </div>
        </form>
      )}

      {app.authNewPw && (
        <form
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
          onSubmit={(e) => {
            e.preventDefault();
            app.doNewPw();
          }}
        >
          <div className="fld">
            <label className="lbl" htmlFor={app.authF.pw.id}>
              {app.ad.x.otp.pw1}
            </label>
            <input
              id={app.authF.pw.id}
              className={app.authF.pw.cls}
              type="password"
              autoComplete="new-password"
              aria-invalid={app.authF.pw.invalid}
              aria-describedby={app.authF.pw.describedBy}
              value={app.pw1}
              onChange={app.onPw1}
              onBlur={app.onPw1Blur}
            />
            <FieldError f={app.authF.pw} />
          </div>
          <div className="fld">
            <label className="lbl" htmlFor={app.authF.pw2.id}>
              {app.ad.x.otp.pw2}
            </label>
            <input
              id={app.authF.pw2.id}
              className={app.authF.pw2.cls}
              type="password"
              autoComplete="new-password"
              aria-invalid={app.authF.pw2.invalid}
              aria-describedby={app.authF.pw2.describedBy}
              value={app.pw2}
              onChange={app.onPw2}
              onBlur={app.onPw2Blur}
            />
            <FieldError f={app.authF.pw2} />
          </div>
          {app.authErrOn && (
            <p className="err" role="alert" style={{ margin: '0' }}>
              {app.authErr}
            </p>
          )}{' '}
          <button type="submit" className="btn">
            {app.ad.x.otp.save}
          </button>
        </form>
      )}

      {app.authSent && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="paybar" style={{ background: '#E4F3EA', color: '#25623F', margin: '0' }}>
            {app.authSentTo}
          </div>
          <button className="btn" onClick={app.goLogin}>
            {app.ui.backSignIn}
          </button>
        </div>
      )}
    </>
  );
}
