import { useCallback, useEffect, useRef, useState } from 'react';
import useApp from '../../hooks/useApp';
import {
  loadDeliverers,
  createDeliverer,
  updateDeliverer,
  deleteDeliverer,
  delivererTelegramLink,
  unlinkDelivererTelegram,
} from '../../services/shopApi';
import { okPhone } from '../../utils/formErrors';

const TEXT = {
  en: {
    count: (n) => n + ' deliverers',
    name: 'Name',
    phone: 'Phone',
    telegram: 'Telegram',
    status: 'Status',
    actions: 'Actions',
    add: 'Add deliverer',
    save: 'Save',
    cancel: 'Cancel',
    edit: 'Edit',
    remove: 'Delete',
    active: 'Active',
    off: 'Off',
    linked: 'Connected',
    notLinked: 'Not connected',
    link: 'Connect',
    newLink: 'New link',
    unlink: 'Disconnect',
    copy: 'Copy',
    copied: 'Link copied · send it to the deliverer',
    linkHelp: (name) => 'Send this link to ' + name + '. They open it in Telegram and press Start (valid 15 minutes):',
    waiting: 'Waiting for the deliverer to press Start…',
    nowLinked: (name) => name + ' is connected to Telegram',
    empty: 'No deliverers yet. Add the first one above.',
    needName: 'Enter the name.',
    badPhone: 'Enter a Cambodian number, for example 012 345 678.',
    added: 'Deliverer added',
    saved: 'Saved',
    delT: 'Delete deliverer?',
    delM: (name) => 'Delete ' + name + '? A deliverer who already has orders is turned off instead.',
    unlinkT: 'Disconnect Telegram?',
    unlinkM: (name) => name + ' will stop getting delivery jobs from the bot until connected again.',
    how: 'How it works: add the deliverer, press Connect, send the link. Once connected, jobs arrive in their Telegram when an order is shipped, and they report "delivered" with a photo.',
  },
  km: {
    count: (n) => 'អ្នកដឹក ' + n + ' នាក់',
    name: 'ឈ្មោះ',
    phone: 'លេខទូរស័ព្ទ',
    telegram: 'Telegram',
    status: 'ស្ថានភាព',
    actions: 'សកម្មភាព',
    add: 'បន្ថែមអ្នកដឹក',
    save: 'រក្សាទុក',
    cancel: 'បោះបង់',
    edit: 'កែ',
    remove: 'លុប',
    active: 'ធ្វើការ',
    off: 'បិទ',
    linked: 'បានភ្ជាប់',
    notLinked: 'មិនទាន់ភ្ជាប់',
    link: 'ភ្ជាប់',
    newLink: 'Link ថ្មី',
    unlink: 'ផ្តាច់',
    copy: 'Copy',
    copied: 'បាន copy link · សូមផ្ញើទៅអ្នកដឹក',
    linkHelp: (name) => 'ផ្ញើ link នេះទៅ ' + name + ' ឲ្យគាត់បើកក្នុង Telegram ហើយចុច Start (ប្រើបាន 15 នាទី)៖',
    waiting: 'កំពុងរង់ចាំអ្នកដឹកចុច Start…',
    nowLinked: (name) => name + ' បានភ្ជាប់ Telegram ហើយ',
    empty: 'មិនទាន់មានអ្នកដឹកទេ។ បន្ថែមអ្នកដឹកដំបូងនៅខាងលើ។',
    needName: 'សូមបញ្ចូលឈ្មោះ។',
    badPhone: 'សូមបញ្ចូលលេខកម្ពុជា ឧទាហរណ៍ 012 345 678។',
    added: 'បានបន្ថែមអ្នកដឹក',
    saved: 'បានរក្សាទុក',
    delT: 'លុបអ្នកដឹក?',
    delM: (name) => 'លុប ' + name + '? បើអ្នកដឹកនេះមាន order រួចហើយ ប្រព័ន្ធនឹងបិទគាត់ជំនួសការលុប។',
    unlinkT: 'ផ្តាច់ Telegram?',
    unlinkM: (name) => name + ' នឹងលែងទទួលការងារពី bot រហូតដល់ភ្ជាប់ម្តងទៀត។',
    how: 'របៀបប្រើ៖ បន្ថែមអ្នកដឹក → ចុច "ភ្ជាប់" → ផ្ញើ link ទៅគាត់។ ពេលភ្ជាប់រួច ពេល order ត្រូវបាន SHIPPED ព័ត៌មានដឹកនឹងទៅដល់ Telegram របស់គាត់ ហើយគាត់រាយការណ៍ "ដឹកដល់" ជាមួយរូបថត។',
  },
};

const GRID = { gridTemplateColumns: 'minmax(150px,1.3fr) minmax(130px,1fr) minmax(220px,1.6fr) minmax(90px,.7fr) minmax(150px,1fr)' };

export default function DelivererManagement() {
  const app = useApp();
  const T = TEXT[app.dlKm ? 'km' : 'en'];

  const [list, setList] = useState([]);
  const [form, setForm] = useState({ name: '', phone: '', err: '' });
  const [edit, setEdit] = useState(null); // { id, name, phone, err }
  const [link, setLink] = useState(null); // { id, name, url }
  const [busy, setBusy] = useState(false);

  // app is a new object on every render: keep the latest one in a ref so the callbacks stay stable
  const appRef = useRef(app);
  appRef.current = app;
  const flash = useCallback((msg, tone) => appRef.current.dlFlash(msg, tone), []);
  // keeps the deliverer list of the order window up to date
  const share = useCallback((rows) => appRef.current.setDelivererList(rows), []);

  const reload = useCallback(
    () =>
      loadDeliverers()
        .then((rows) => {
          setList(rows);
          share(rows);
          return rows;
        })
        .catch((err) => flash(err.message, 'warn')),
    [flash, share]
  );

  useEffect(() => {
    if (app.tabDeliverers) reload();
  }, [app.tabDeliverers, reload]);

  // While a link is open, check every 4 s whether the deliverer has pressed Start
  useEffect(() => {
    if (!link) return undefined;
    const timer = setInterval(() => {
      loadDeliverers()
        .then((rows) => {
          const d = rows.find((x) => x.id === link.id);
          if (d && d.telegram_connected) {
            setList(rows);
            share(rows);
            setLink(null);
            flash(T.nowLinked(d.full_name), 'ok');
          }
        })
        .catch(() => {});
    }, 4000);
    const stop = setTimeout(() => setLink(null), 15 * 60 * 1000);
    return () => {
      clearInterval(timer);
      clearTimeout(stop);
    };
  }, [link, share, flash, T]);

  if (!app.tabDeliverers) return null;

  const check = (name, phone) => (!name.trim() ? T.needName : !okPhone(phone) ? T.badPhone : '');

  const add = () => {
    const err = check(form.name, form.phone);
    if (err) return setForm({ ...form, err });
    setBusy(true);
    createDeliverer(form.name.trim(), form.phone.trim())
      .then(() => {
        setForm({ name: '', phone: '', err: '' });
        flash(T.added, 'ok');
        return reload();
      })
      .catch((e) => setForm((f) => ({ ...f, err: e.message })))
      .finally(() => setBusy(false));
  };

  const saveEdit = () => {
    const err = check(edit.name, edit.phone);
    if (err) return setEdit({ ...edit, err });
    updateDeliverer(edit.id, { full_name: edit.name.trim(), phone: edit.phone.trim() })
      .then(() => {
        setEdit(null);
        flash(T.saved, 'ok');
        return reload();
      })
      .catch((e) => setEdit((x) => ({ ...x, err: e.message })));
  };

  const toggle = (d) =>
    updateDeliverer(d.id, { is_active: !d.is_active })
      .then(reload)
      .catch((e) => flash(e.message, 'warn'));

  const remove = (d) =>
    app.dlAsk({
      title: T.delT,
      message: T.delM(d.full_name),
      danger: true,
      okLabel: T.remove,
      onOk: () =>
        deleteDeliverer(d.id)
          .then((res) => {
            flash(res.message, 'ok');
            return reload();
          })
          .catch((e) => flash(e.message, 'warn')),
    });

  const makeLink = (d) =>
    delivererTelegramLink(d.id)
      .then((res) => {
        setLink({ id: d.id, name: d.full_name, url: res.url });
        copy(res.url);
      })
      .catch((e) => flash(e.message, 'warn'));

  const copy = (url) => {
    try {
      navigator.clipboard.writeText(url);
      flash(T.copied, 'ok');
    } catch (e) {
      /* the link stays on the page */
    }
  };

  const unlink = (d) =>
    app.dlAsk({
      title: T.unlinkT,
      message: T.unlinkM(d.full_name),
      danger: true,
      okLabel: T.unlink,
      onOk: () =>
        unlinkDelivererTelegram(d.id)
          .then(reload)
          .catch((e) => flash(e.message, 'warn')),
    });

  return (
    <div>
      <p className="mute" style={{ marginTop: 0 }}>
        {T.how}
      </p>

      <div className="card" style={{ padding: '16px 20px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            className="input"
            style={{ flex: '1 1 180px' }}
            aria-label={T.name}
            placeholder={T.name}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value, err: '' })}
          />
          <input
            className="input"
            style={{ flex: '1 1 150px' }}
            type="tel"
            inputMode="tel"
            aria-label={T.phone}
            placeholder={T.phone + ' · 012 345 678'}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value, err: '' })}
            onKeyDown={(e) => e.key === 'Enter' && add()}
          />
          <button className="btn" onClick={add} disabled={busy}>
            + {T.add}
          </button>
        </div>
        {form.err && (
          <div role="alert" style={{ color: '#c0392b', fontSize: '13px', marginTop: '6px' }}>
            {form.err}
          </div>
        )}
      </div>

      {link && (
        <div className="card" style={{ padding: '14px 20px', marginBottom: '16px', borderLeft: '4px solid #2aabee' }}>
          <div>{T.linkHelp(link.name)}</div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginTop: '8px' }}>
            <a href={link.url} target="_blank" rel="noreferrer" style={{ wordBreak: 'break-all' }}>
              {link.url}
            </a>
            <button className="btn btn-ghost btn-sm" onClick={() => copy(link.url)}>
              {T.copy}
            </button>
          </div>
          <div className="mute" style={{ marginTop: '6px', fontSize: '13px' }}>
            ⏳ {T.waiting}
          </div>
        </div>
      )}

      <div className="tools">
        <span className="mute">{T.count(list.length)}</span>
      </div>
      <div className="card" style={{ overflow: 'auto' }}>
        <div role="table" aria-label={app.ad.nav.deliverers} style={{ minWidth: '820px' }}>
          <div className="r h" role="row" style={GRID}>
            <span role="columnheader">{T.name}</span>
            <span role="columnheader">{T.phone}</span>
            <span role="columnheader">{T.telegram}</span>
            <span role="columnheader">{T.status}</span>
            <span role="columnheader">{T.actions}</span>
          </div>

          {list.length === 0 && (
            <div className="r" role="row" style={{ gridTemplateColumns: '1fr' }}>
              <span role="cell" className="mute">
                {T.empty}
              </span>
            </div>
          )}

          {list.map((d) =>
            edit && edit.id === d.id ? (
              <div key={d.id} className="r" role="row" style={GRID}>
                <span role="cell">
                  <input
                    className="input"
                    aria-label={T.name}
                    value={edit.name}
                    onChange={(e) => setEdit({ ...edit, name: e.target.value, err: '' })}
                  />
                </span>
                <span role="cell">
                  <input
                    className="input"
                    type="tel"
                    aria-label={T.phone}
                    value={edit.phone}
                    onChange={(e) => setEdit({ ...edit, phone: e.target.value, err: '' })}
                    onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                  />
                </span>
                <span role="cell" style={{ color: '#c0392b', fontSize: '13px' }}>
                  {edit.err}
                </span>
                <span role="cell" />
                <span role="cell" style={{ display: 'flex', gap: '6px' }}>
                  <button className="btn btn-sm" onClick={saveEdit}>
                    {T.save}
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setEdit(null)}>
                    {T.cancel}
                  </button>
                </span>
              </div>
            ) : (
              <div key={d.id} className="r" role="row" style={{ ...GRID, opacity: d.is_active ? 1 : 0.55 }}>
                <span role="cell" style={{ fontWeight: 600 }}>
                  🛵 {d.full_name}
                </span>
                <span role="cell">
                  <a href={'tel:' + d.phone.replace(/\s/g, '')}>{d.phone}</a>
                </span>
                <span role="cell" style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                  {d.telegram_connected ? (
                    <>
                      <span className="badge st-DELIVERED">✅ {T.linked}</span>
                      <button className="linkbtn" onClick={() => unlink(d)}>
                        {T.unlink}
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="badge st-CANCELLED">📵 {T.notLinked}</span>
                      <button className="btn btn-ghost btn-sm" onClick={() => makeLink(d)} disabled={!d.is_active}>
                        🔗 {link && link.id === d.id ? T.newLink : T.link}
                      </button>
                    </>
                  )}
                </span>
                <span role="cell">
                  <button
                    className={`sw ${d.is_active ? 'on' : ''}`}
                    role="switch"
                    aria-checked={d.is_active}
                    aria-label={T.status + ': ' + d.full_name}
                    title={d.is_active ? T.active : T.off}
                    onClick={() => toggle(d)}
                  />{' '}
                  <span className="mute" style={{ fontSize: '12px' }}>
                    {d.is_active ? T.active : T.off}
                  </span>
                </span>
                <span role="cell" style={{ display: 'flex', gap: '6px' }}>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setEdit({ id: d.id, name: d.full_name, phone: d.phone, err: '' })}
                  >
                    {T.edit}
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => remove(d)}>
                    {T.remove}
                  </button>
                </span>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
