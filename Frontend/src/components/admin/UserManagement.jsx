import useApp from '../../hooks/useApp';

export default function UserManagement() {
  const app = useApp();

  if (!app.tabUsers) return null;

  return (
    <div>
      <div className="tools">
        <span className="mute">{app.userCount}</span>
        <div className="searchwrap" style={{ maxWidth: '320px', flex: '1 1 220px' }}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            className="searchin"
            type="search"
            aria-label={app.ad.x.us.search}
            placeholder={app.ad.x.us.search}
            value={app.uq}
            onChange={app.onUq}
          />
        </div>
      </div>
      <div className="card" style={{ overflow: 'auto' }}>
        <div role="table" aria-label={app.ad.nav.users} style={{ minWidth: '900px' }}>
          <div className="r g-usr h" role="row">
            <span role="columnheader">{app.ad.x.us.hUser}</span>
            <span role="columnheader">{app.ad.x.us.hRole}</span>
            <span role="columnheader">{app.ad.x.us.hStatus}</span>
            <span role="columnheader">{app.ad.x.us.hOrders}</span>
            <span role="columnheader">{app.ad.x.us.hSpend}</span>
            <span role="columnheader">{app.ad.x.us.hAct}</span>
          </div>
          {app.userRows.map((u, i) => (
            <div key={i} className="r g-usr" role="row">
              <span role="cell" className="ucell">
                <span className="uav">{u.initial}</span>
                <span style={{ minWidth: '0' }}>
                  <button className="linkbtn uname" onClick={u.view}>
                    {u.name}
                  </button>
                  {u.isMe && (
                    <span className="badge st-PLACED" style={{ marginLeft: '4px' }}>
                      {u.meTag}
                    </span>
                  )}

                  <span className="mute uemail">{u.email}</span>
                </span>
              </span>{' '}
              <span role="cell">
                <select
                  className="input usel"
                  aria-label={`${app.ad.x.us.hRole}: ${u.name}`}
                  value={u.role}
                  onChange={u.onRole}
                >
                  <option value="customer">{app.ad.x.us.role.customer}</option>
                  <option value="admin">{app.ad.x.us.role.admin}</option>
                </select>
              </span>{' '}
              <span role="cell">
                <span className={`badge ${u.stCls}`}>{u.stText}</span>
              </span>{' '}
              <span role="cell">{u.ordersN}</span>{' '}
              <span role="cell" style={{ fontWeight: '600' }}>
                {u.spendText}
              </span>{' '}
              <span role="cell" className="uact">
                <button className="btn btn-ghost btn-sm" onClick={u.view}>
                  {app.ad.x.us.view}
                </button>
                <button className="btn btn-ghost btn-sm" onClick={u.toggle}>
                  {u.actText}
                </button>
                {u.canRemove && (
                  <button
                    className="xbtn xstatic"
                    aria-label={u.rmLabel}
                    title={u.rmLabel}
                    onClick={u.remove}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                )}
              </span>
            </div>
          ))}
        </div>
        {app.noUsers && (
          <p className="mute" style={{ padding: '18px 20px', margin: '0' }}>
            {app.ad.x.us.noUsers}
          </p>
        )}
      </div>
    </div>
  );
}

export function UserDetailModal() {
  const app = useApp();

  if (!app.uvOpen) return null;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={app.uv.name}>
      <button className="scrim" aria-label={app.ad.x.us.close} onClick={app.closeUv} />
      <div className="modal" style={{ width: 'min(560px,100%)', padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <span className="uav big">{app.uv.initial}</span>
          <div style={{ flex: '1', minWidth: '0' }}>
            <h2 className="serif" style={{ margin: '0', fontSize: '24px', fontWeight: '500' }}>
              {app.uv.name}
            </h2>
            <div className="mute" style={{ fontSize: '13.5px', wordBreak: 'break-word' }}>
              {app.uv.email}
            </div>
          </div>
          <button className="icon-btn" aria-label={app.ad.x.us.close} onClick={app.closeUv}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="uvgrid">
          <div>
            <span className="lbl">{app.ad.x.us.hRole}</span>
            <div>{app.uv.roleText}</div>
          </div>
          <div>
            <span className="lbl">{app.ad.x.us.hStatus}</span>
            <div>
              <span className={`badge ${app.uv.stCls}`}>{app.uv.stText}</span>
            </div>
          </div>
          <div>
            <span className="lbl">{app.ad.x.us.phone}</span>
            <div>{app.uv.phone}</div>
          </div>
          <div>
            <span className="lbl">{app.ad.x.us.joined}</span>
            <div>{app.uv.joined}</div>
          </div>
          <div>
            <span className="lbl">{app.ad.x.us.hOrders}</span>
            <div style={{ fontWeight: '700' }}>{app.uv.ordersN}</div>
          </div>
          <div>
            <span className="lbl">{app.ad.x.us.hSpend}</span>
            <div style={{ fontWeight: '700' }}>{app.uv.spendText}</div>
          </div>
        </div>
        <span className="lbl" style={{ marginTop: '16px', display: 'block' }}>
          {app.ad.x.us.ordersHead}
        </span>{' '}
        {app.uv.noOrders && (
          <p className="mute" style={{ margin: '4px 0 0' }}>
            {app.ad.x.us.noOrd}
          </p>
        )}

        <div className="uvorders">
          {app.uv.orders.map((o, i) => (
            <div key={i} className="uvo">
              <strong>{o.id}</strong>
              <span className="mute">{o.date}</span>
              <span className={`badge ${o.stCls}`}>{o.st}</span>
              <span style={{ marginLeft: 'auto', fontWeight: '600' }}>{o.total}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
