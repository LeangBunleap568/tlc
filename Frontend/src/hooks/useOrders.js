import useApp from './useApp';

const ORDERS_KEYS = [
  'ad',
  'ao',
  'aoAdvance',
  'aoAddDeliverer',
  'aoCancel',
  'aoFailed',
  'aoPickDeliverer',
  'apiText',
  'deliverers',
  'newDl',
  'newDlF',
  'onNewDlName',
  'onNewDlPhone',
  'onNewDlPhoneBlur',
  'aoMarkPaid',
  'aoOpen',
  'aoSaveTracking',
  'aoTg',
  'backToShop',
  'closeAo',
  'closeNotes',
  'closeTg',
  'copyTg',
  'hasHidden',
  'hiddenText',
  'myOrders',
  'noMyOrders',
  'noNotes',
  'noteList',
  'notesOpenNow',
  'onAoTracking',
  'onTgNote',
  'saveTgNote',
  'tabOrders',
  'tgCanDone',
  'tgComplete',
  'tgMsgStr',
  'tgNote',
  'tgOpen',
  'tgShare',
  'tgSubT',
  'toggleHidden',
  'ui',
];

export default function useOrders() {
  const app = useApp();
  const picked = Object.fromEntries(ORDERS_KEYS.map((key) => [key, app[key]]));
  return picked;
}
