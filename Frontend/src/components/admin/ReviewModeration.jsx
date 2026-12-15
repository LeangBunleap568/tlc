import useApp from '../../hooks/useApp';

export default function ReviewModeration() {
  const app = useApp();

  return (
    <div className="card" style={{ overflow: 'auto' }}>
      <div role="table" aria-label={app.ad.revAria} style={{ minWidth: '860px' }}>
        <div className="r g-rev h" role="row">
          <span role="columnheader">{app.ad.hProduct}</span>
          <span role="columnheader">{app.ad.hRating}</span>
          <span role="columnheader">{app.ad.hReview}</span>
          <span role="columnheader">{app.ad.hStatus}</span>
          <span role="columnheader">{app.ad.hActions}</span>
        </div>
        {app.reviewRows.map((r, i) => (
          <div key={i} className="r g-rev" role="row">
            <span role="cell" style={{ fontWeight: '600' }}>
              {r.product}
            </span>{' '}
            <span role="cell" className="stars" aria-label={r.label}>
              {r.stars}
            </span>{' '}
            <span role="cell">
              <strong>{r.name}</strong> {r.text}
            </span>{' '}
            <span role="cell">
              <span className={`badge ${r.stCls}`}>{r.statusText}</span>
            </span>{' '}
            <span role="cell" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {r.canPublish && (
                <button className="btn btn-sm" onClick={r.publish}>
                  {app.ad.publish}
                </button>
              )}

              {r.canHide && (
                <button className="btn btn-ghost btn-sm" onClick={r.hide}>
                  {app.ad.hide}
                </button>
              )}

              <button
                className="btn btn-ghost btn-sm revdel"
                aria-label={r.delLabel}
                title={r.delLabel}
                onClick={r.del}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
                </svg>
                <span>{app.ad.x.del}</span>
              </button>
            </span>
          </div>
        ))}
      </div>
      {app.noReviewRows && (
        <div className="empty" style={{ border: '0' }}>
          {app.ad.noReviews}
        </div>
      )}
    </div>
  );
}
