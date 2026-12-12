import { AlertCircle, CheckCircle2 } from "lucide-react";
export function Notice({ children, error = false }) {
  if (!children) return null;
  const Icon = error ? AlertCircle : CheckCircle2;
  return (
    <p
      role={error ? "alert" : "status"}
      className={`flex items-start gap-2 rounded-xl p-3 text-sm ${error ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-900"}`}
    >
      <Icon size={17} className="mt-0.5 shrink-0" />
      {children}
    </p>
  );
}
