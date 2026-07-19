export default function SegmentedControl({
  options,
  value,
  onChange,
  ariaLabel,
  disabled = false,
}) {
  return (
    <div className="segmented-control" role="group" aria-label={ariaLabel}>
      {options.map((option) => (
        <button
          className={`segmented-control__item ${
            value === option.id ? "is-active" : ""
          }`}
          type="button"
          key={option.id}
          disabled={disabled}
          onClick={() => onChange(option.id)}
        >
          <span className="segmented-control__name">{option.name}</span>
          {option.description && (
            <span className="segmented-control__description">
              {option.description}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
