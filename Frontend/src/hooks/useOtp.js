import useApp from './useApp';

const OTP_KEYS = [
  'ad',
  'apiMode',
  'auth',
  'authErr',
  'authErrOn',
  'authF',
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
  'onAuthEmailBlur',
  'onOtpIn',
  'onOtpBlur',
  'onPw1',
  'onPw1Blur',
  'onPw2',
  'onPw2Blur',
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
