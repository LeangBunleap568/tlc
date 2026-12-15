export const DEMO_ACCOUNT = {
  name: 'Leang Bunleap',
  email: 'leang.bunleap@example.com',
  password: 'demo1234',
};

export const AUTH_DELAY_MS = 900;

export const OTP_LENGTH = 6;

export const OTP_TTL_MS = 10 * 60 * 1000;

export const OTP_MAX_TRIES = 5;

export function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function cleanOtpInput(value) {
  return (value || '').replace(/\D/g, '').slice(0, OTP_LENGTH);
}
