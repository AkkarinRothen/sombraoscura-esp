import { SUPPLEMENTS, useSupplements } from './supplements';

export default function SupplementToggle({ compact = false, className = '', only = null }) {
  const { supps, toggle } = useSupplements();
  const list = only ? SUPPLEMENTS.filter((s) => s.id === only) : SUPPLEMENTS;

  const renderSwitch = (s) => {
    const active = !!supps[s.id];
    return (
      <button
        key={s.id}
        type="button"
        role="switch"
        aria-checked={active}
        className={`supp-switch supp-${s.id}${active ? ' on' : ''}${compact ? ' compact' : ''}${list.length === 1 && className ? ` ${className}` : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          toggle(s.id);
        }}
        title={`Activar o desactivar el contenido de ${s.name}: ${s.subtitle}`}
      >
        <span className="supp-pill">{s.shortLabel}</span>
        <span className="supp-label">
          {compact ? s.name : `Incluir ${s.name} (${s.subtitle})`}
        </span>
        <span className="supp-track" aria-hidden="true">
          <span className="supp-thumb" />
        </span>
      </button>
    );
  };

  if (list.length === 1) return renderSwitch(list[0]);

  return (
    <div className={`supp-bar${compact ? ' compact' : ''}${className ? ` ${className}` : ''}`}>
      {list.map(renderSwitch)}
    </div>
  );
}
