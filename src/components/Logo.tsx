import Link from "next/link";

export default function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className={`flex items-center gap-2 font-semibold ${light ? "text-white" : "text-ink"}`}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-white">
        {/* проста іконка-кермо */}
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2" />
          <path d="M3.5 10h6M14.5 10h6M12 14v7" />
        </svg>
      </span>
      АвтоЖурнал
    </Link>
  );
}
