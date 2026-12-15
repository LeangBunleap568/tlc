import useApp from './useApp';

const OTP_KEYS = [
  'ad',
  'apiMode',
  'auth',
  'authErr',
  'authErrOn',
  'authForgot',
  'authNewPw',
  'authOtp',
  'authSent',
  'authSentTo',
  'doForgot',
  'doNewPw',
  'doOtp',
  'goLogin',
  'onAuthEmail',
  'onOtpIn',
  'onPw1',
  'onPw2',
  'otpCode',
  'otpDemo',
  'otpIn',
  'otpLeft',
  'pw1',
  'pw2',
  'resendOtp',
  'ui',
];

export default function useOtp() {
  const app = useApp();
  const picked = Object.fromEntries(OTP_KEYS.map((key) => [key, app[key]]));
  return picked;
}
