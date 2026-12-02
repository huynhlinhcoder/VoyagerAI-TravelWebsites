import { Link } from "react-router-dom";

type ButtonProps = {
  children: React.ReactNode;
  to?: string;
  href?: string;
  dark?: boolean;
  clay?: boolean;
  wide?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
};

export default function Button({
  children,
  to,
  href,
  dark = true,
  clay = false,
  wide = false,
  type = "button",
  onClick,
  disabled,
  className = "",
}: ButtonProps) {
  const classes = [
    "route-btn min-w-40 justify-between",
    clay
      ? "route-btn-accent"
      : dark
        ? "route-btn-primary"
        : "route-btn-ghost",
    wide ? "w-full" : "",
    disabled ? "pointer-events-none opacity-50" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const content = (
    <>
      <span>{children}</span>
      <span aria-hidden>→</span>
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes}>
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes}>
        {content}
      </a>
    );
  }

  return (
    <button type={type} onClick={onClick} disabled={disabled} className={classes}>
      {content}
    </button>
  );
}
