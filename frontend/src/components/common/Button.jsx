import Icon from "./Icon";

export default function Button({
  children,
  variant = "primary",
  size = "medium",
  icon,
  iconPosition = "left",
  loading = false,
  block = false,
  className = "",
  disabled,
  ...buttonProps
}) {
  const classes = [
    "button",
    `button--${variant}`,
    `button--${size}`,
    block ? "button--block" : "",
    loading ? "button--loading" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      className={classes}
      disabled={disabled || loading}
      {...buttonProps}
    >
      {loading && <span className="button__spinner" aria-hidden="true" />}
      {!loading && icon && iconPosition === "left" && (
        <Icon name={icon} size={18} />
      )}
      <span>{children}</span>
      {!loading && icon && iconPosition === "right" && (
        <Icon name={icon} size={18} />
      )}
    </button>
  );
}
