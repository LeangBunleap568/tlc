import useOtp from '../../hooks/useOtp';

export default function ForgotPasswordOtp() {
  const app = useOtp();

  return (
    <>
      {app.authForgot && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="fld">
            <label className="lbl" htmlFor="f-email">
              {app.ui.email}
            </label>
            <input
              id="f-email"
              className="input"
              type="email"
              value={app.auth.email}
              onChange={app.onAuthEmail}
            />
          </div>
          {app.authErrOn && (
            <p className="err" role="alert" style={{ margin: '0' }}>
              {app.authErr}
            </p>
          )}{' '}
          <button className="btn" onClick={app.doForgot}>
            {app.ad.x.otp.sendCode}
          </button>{' '}
          <button className="linkbtn" onClick={app.goLogin}>
            {app.ui.backSignIn}
          </button>
        </div>
      )}

      {app.authOtp && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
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
            <label className="lbl" htmlFor="otp-in">
              {app.ad.x.otp.lbl}
            </label>
            <input
              id="otp-in"
              className="input otpin"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength="6"
              placeholder="••••••"
              value={app.otpIn}
              onChange={app.onOtpIn}
            />
          </div>
          {app.authErrOn && (
            <p className="err" role="alert" style={{ margin: '0' }}>
              {app.authErr} {!app.apiMode && <span className="mute">({app.otpLeft})</span>}
            </p>
          )}{' '}
          <button className="btn" onClick={app.doOtp}>
            {app.ad.x.otp.verify}
          </button>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
            <button className="linkbtn" onClick={app.resendOtp}>
              {app.ad.x.otp.resend}
            </button>
            <button className="linkbtn" onClick={app.goLogin}>
              {app.ui.backSignIn}
            </button>
          </div>
        </div>
      )}

      {app.authNewPw && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="fld">
            <label className="lbl" htmlFor="np-1">
              {app.ad.x.otp.pw1}
            </label>
            <input
              id="np-1"
              className="input"
              type="password"
              autoComplete="new-password"
              value={app.pw1}
              onChange={app.onPw1}
            />
          </div>
          <div className="fld">
            <label className="lbl" htmlFor="np-2">
              {app.ad.x.otp.pw2}
            </label>
            <input
              id="np-2"
              className="input"
              type="password"
              autoComplete="new-password"
              value={app.pw2}
              onChange={app.onPw2}
            />
          </div>
          {app.authErrOn && (
            <p className="err" role="alert" style={{ margin: '0' }}>
              {app.authErr}
            </p>
          )}{' '}
          <button className="btn" onClick={app.doNewPw}>
            {app.ad.x.otp.save}
          </button>
        </div>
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
