import Link from "next/link";

// Порожній стан: коли записів ще немає — підказка, що зробити
export default function EmptyState({
  title,
  text,
  href,
  action,
}: {
  title: string;
  text?: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-line bg-white/50 px-6 py-10 text-center">
      <p className="font-medium">{title}</p>
      {text && <p className="mt-1 text-sm text-muted">{text}</p>}
      {href && action && (
        <Link href={href} className="btn-primary mt-4">
          {action}
        </Link>
      )}
    </div>
  );
}
