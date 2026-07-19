export default function SettingSection({
  title,
  description,
  badge,
  children,
  className = "",
}) {
  return (
    <section className={`setting-section ${className}`.trim()}>
      <header className="setting-section__header">
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {badge && <span>{badge}</span>}
      </header>
      <div className="setting-section__body">{children}</div>
    </section>
  );
}
