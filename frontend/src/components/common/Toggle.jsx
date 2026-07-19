export default function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}) {
  return (
    <label className={`toggle-row ${disabled ? "is-disabled" : ""}`}>
      <span className="toggle-row__copy">
        <strong>{label}</strong>
        {description && <span>{description}</span>}
      </span>

      <input
        className="toggle-row__input"
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />

      <span className="toggle-row__control" aria-hidden="true">
        <span className="toggle-row__thumb" />
      </span>
    </label>
  );
}
