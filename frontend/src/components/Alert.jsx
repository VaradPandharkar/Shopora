import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export function Alert({ type = 'error', message }) {
  if (!message) return null;

  const Icon =
    type === 'success' ? CheckCircle2 : type === 'info' ? Info : AlertCircle;

  return (
    <div className={`alert alert-${type}`} role="alert">
      <Icon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
      <span>{message}</span>
    </div>
  );
}
