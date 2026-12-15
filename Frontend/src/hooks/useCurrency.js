import useApp from './useApp';
import { formatPrice } from '../utils/formatPrice';

const CURRENCY_KEYS = [
  'curCode',
  'curSym',
  'curTogLabel',
  'currency',
  'isKhr',
  'isUsd',
  'khrCls',
  'khrRate',
  'setKhr',
  'setUsd',
  'toggleCur',
  'ui',
  'usdCls',
];

export default function useCurrency() {
  const app = useApp();
  const picked = Object.fromEntries(CURRENCY_KEYS.map((key) => [key, app[key]]));

  const format = (amount, forceDecimals) => formatPrice(amount, app.currency, app.khrRate, forceDecimals);
  return { ...picked, format };
}
