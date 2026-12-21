import { useId } from 'react';
import useTranslation from '../../hooks/useTranslation';

export default function TranslateSwitcher() {
  const app = useTranslation();
  // Unique ids: the switcher is shown in both the shop navbar and the admin header
  const uid = useId().replace(/:/g, '');
  const clipKh = 'flagClipR' + uid;
  const clipEn = 'flagClipE' + uid;

  return (
    <button className="langbtn" aria-label={app.ui.langAria} title={app.ui.langAria} onClick={app.toggleLang}>
      <svg className={`fl ${app.khOn}`} width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <clipPath id={clipKh}>
            <circle cx="16" cy="16" r="16" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipKh})`}>
          <rect width="32" height="32" fill="#032EA1" />
          <rect y="8" width="32" height="16" fill="#E00025" />
          <path
            d="M16 8.5 C15 10.5 14.2 12 14 13.5 L14 19.5 L18 19.5 L18 13.5 C17.8 12 17 10.5 16 8.5Z"
            fill="#fff"
          />
          <path
            d="M11.2 13 C10.6 14 10.2 15 10.2 16 L10.2 19.5 L12.6 19.5 L12.6 16 C12.6 15 12.2 14 11.2 13Z"
            fill="#fff"
          />
          <path
            d="M20.8 13 C20.2 14 19.4 15 19.4 16 L19.4 19.5 L21.8 19.5 L21.8 16 C21.8 15 21.4 14 20.8 13Z"
            fill="#fff"
          />
          <rect x="8" y="19.5" width="16" height="2.2" fill="#fff" />
          <rect x="9.5" y="21.7" width="13" height="1.2" fill="#fff" />
        </g>
        <circle cx="16" cy="16" r="15.5" fill="none" stroke="#E6D6DB" />
      </svg>
      <svg className={`fl ${app.enOn}`} width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <clipPath id={clipEn}>
            <circle cx="16" cy="16" r="16" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipEn})`}>
          <rect width="32" height="32" fill="#1F3A93" />
          <path d="M0 0L32 32M32 0L0 32" stroke="#fff" strokeWidth="6" />
          <path d="M0 0L32 32M32 0L0 32" stroke="#C8102E" strokeWidth="2.2" />
          <path d="M16 0V32M0 16H32" stroke="#fff" strokeWidth="10" />
          <path d="M16 0V32M0 16H32" stroke="#C8102E" strokeWidth="5.6" />
        </g>
        <circle cx="16" cy="16" r="15.5" fill="none" stroke="#E6D6DB" />
      </svg>
      <svg
        className="lswap"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
      </svg>
    </button>
  );
}
