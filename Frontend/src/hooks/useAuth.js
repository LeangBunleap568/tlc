import useApp from './useApp';

const AUTH_KEYS = [
  'ad',
  'adminBtnTxt',
  'apiMode',
  'auth',
  'authAdmin',
  'authBusy',
  'authErr',
  'authErrOn',
  'authF',
  'authLogin',
  'authNote',
  'authNoteOn',
  'authOpen',
  'authRegister',
  'authSentTo',
  'authSub',
  'authTitle',
  'authVerify',
  'busyCls',
  'closeAuth',
  'doAdminLogin',
  'doLogin',
  'doRegister',
  'doVerify',
  'goForgot',
  'goLogin',
  'goRegister',
  'isAdmin',
  'isCustomer',
  'isGuest',
  'onAuthEmail',
  'onAuthEmailBlur',
  'onAuthName',
  'onAuthPw',
  'onAuthPwBlur',
  'onOtpIn',
  'onOtpBlur',
  'openLogin',
  'otpIn',
  'resendVerify',
  'signBtnTxt',
  'ui',
];

export default function useAuth() {
  const app = useApp();
  const picked = Object.fromEntries(AUTH_KEYS.map((key) => [key, app[key]]));
  return picked;
}
