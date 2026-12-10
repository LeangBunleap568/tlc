import useApp from './useApp';

const IMAGE_CROPPER_KEYS = [
  'ad',
  'applyMx',
  'closeMx',
  'exportVid',
  'mxOpen',
  'mxReset',
  'mxZoomIn',
  'mxZoomOut',
  'mxv',
  'onMxQ',
  'onMxT0',
  'onMxT1',
  'onMxX',
  'onMxY',
  'onMxZoom',
  'toStyle',
];

export default function useImageCropper() {
  const app = useApp();
  const picked = Object.fromEntries(IMAGE_CROPPER_KEYS.map((key) => [key, app[key]]));
  return picked;
}
