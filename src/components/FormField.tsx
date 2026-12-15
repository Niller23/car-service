// Обгортка для поля форми: підпис + саме поле + текст помилки.
// Використовується в усіх формах, щоб не повторювати однакову розмітку.
export default function FormField({
  label,
  name,
  errors,
  hint,
  children,
  className = "",
}: {
  label: string;
  name: string;
  errors?: Record<string, string[] | undefined>;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const error = errors?.[name]?.[0];
  return (
    <div className={className}>
      <label className="label" htmlFor={name}>
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
