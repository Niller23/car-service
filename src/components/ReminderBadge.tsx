import type { ReminderStatus } from "@/lib/calculations";

// Кольоровий значок статусу нагадування
const styles: Record<ReminderStatus, { text: string; cls: string }> = {
  ok: { text: "✅ Ок", cls: "bg-green-50 text-green-700 border-green-200" },
  soon: { text: "⚠️ Скоро", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  overdue: { text: "❌ Прострочено", cls: "bg-red-50 text-red-700 border-red-200" },
};

export default function ReminderBadge({ status }: { status: ReminderStatus }) {
  const s = styles[status];
  return <span className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${s.cls}`}>{s.text}</span>;
}
