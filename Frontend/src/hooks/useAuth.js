import useApp from './useApp';

const AUTH_KEYS = [
  'ad',
  'adminBtnTxt',
  'auth',
  'authAdmin',
  'authBusy',
  'authErr',
  'authErrOn',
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
  'onAuthName',
  'onAuthPw',
  'openLogin',
  'resendVerify',
  'signBtnTxt',
  'ui',
];

export default function useAuth() {
  const app = useApp();
  const picked = Object.fromEntries(AUTH_KEYS.map((key) => [key, app[key]]));
  return picked;
}
