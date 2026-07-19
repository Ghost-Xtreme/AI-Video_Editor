import Icon from "../common/Icon";

export default function PresetCard({ preset, selected, onSelect }) {
  return (
    <article
      className={`preset-card preset-card--${preset.accent} ${
        selected ? "is-selected" : ""
      }`}
    >
      <header className="preset-card__header">
        <span className="preset-card__icon">
          <Icon name={preset.icon} size={24} />
        </span>
        <span className="preset-card__badges">
          {preset.recommended && <small>RECOMMENDED</small>}
          <small>{preset.category.toUpperCase()}</small>
        </span>
      </header>

      <div className="preset-card__copy">
        <h3>{preset.name}</h3>
        <strong>{preset.subtitle}</strong>
        <p>{preset.description}</p>
      </div>

      <ul className="preset-card__features">
        {preset.features.slice(0, 4).map((feature) => (
          <li key={feature}>
            <Icon name="check" size={14} />
            {feature}
          </li>
        ))}
      </ul>

      <div className="preset-card__tags">
        {preset.tags.slice(0, 3).map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>

      <button className="preset-card__action" type="button" onClick={onSelect}>
        {selected ? (
          <>
            <Icon name="check" size={17} /> Selected
          </>
        ) : (
          <>
            Use this preset <Icon name="arrowRight" size={17} />
          </>
        )}
      </button>
    </article>
  );
}
