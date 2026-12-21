import useApp from '../../hooks/useApp';

// "A · Lock unlocks" — plays once after an admin signs in, then the
// dashboard shows. Click anywhere (or Skip) to close it early.
export default function AdminIntro() {
  const app = useApp();

  if (!app.adminIntroOn) return null;

  return (
    <div className="aintro" role="status" aria-live="polite" onClick={app.skipAdminIntro}>
      <div className="aintro-lock" aria-hidden="true">
        <span className="aintro-shackle" />
        <span className="aintro-body">
          <span className="aintro-hole" />
        </span>
        <span className="aintro-ring" />
      </div>
      <p className="aintro-ok">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12l5 5 9-10" />
        </svg>
        <span>{app.ad.x.pf.introOk}</span>
      </p>
      <p className="aintro-name">{app.ad.x.pf.adminIn(app.adminIntroName)}</p>
      <button className="aintro-skip" onClick={app.skipAdminIntro}>
        {app.ad.x.pf.introSkip}
      </button>
    </div>
  );
}
