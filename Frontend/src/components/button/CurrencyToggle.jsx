import useCurrency from '../../hooks/useCurrency';

export default function CurrencyToggle() {
  const app = useCurrency();

  return (
    <>
      <button className="curtog" aria-label={app.curTogLabel} title={app.curTogLabel} onClick={app.toggleCur}>
        <span className="ct-sym">{app.curSym}</span>
        <span className="ct-code">{app.curCode}</span>
      </button>
      <div className="curpill mhide" role="group" aria-label={app.ui.currency}>
        <button
          className={`curbtn ${app.usdCls}`}
          aria-pressed={app.isUsd}
          aria-label={app.ui.usdAria}
          title={app.ui.usdAria}
          onClick={app.setUsd}
        >
          $
        </button>{' '}
        <button
          className={`curbtn ${app.khrCls}`}
          aria-pressed={app.isKhr}
          aria-label={app.ui.khrAria}
          title={app.ui.khrAria}
          onClick={app.setKhr}
        >
          ៛
        </button>
      </div>
    </>
  );
}
