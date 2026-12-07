import { useSupplements } from './supplements';

export default function SupplementToggle({ compact = false, className = '' }) {
  const { supps, toggle } = useSupplements();
  const active = !!supps.cs1;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      className={`supp-switch${active ? ' on' : ''}${compact ? ' compact' : ''}${className ? ` ${className}` : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        toggle('cs1');
      }}
      title="Activar o desactivar el contenido de Pergamino Maldito #1: ¡Diablería!"
    >
      <span className="supp-pill">CS1</span>
      <span className="supp-label">
        {compact ? 'Cursed Scroll 1' : 'Incluir Cursed Scroll 1 (¡Diablería!)'}
      </span>
      <span className="supp-track" aria-hidden="true">
        <span className="supp-thumb" />
      </span>
    </button>
  );
}
