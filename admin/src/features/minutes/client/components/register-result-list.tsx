import {
  REGISTER_STATUS_LABEL,
  type RegisterLine,
} from "../hooks/use-register-urls";

export function RegisterResultList({ lines }: { lines: RegisterLine[] }) {
  if (lines.length === 0) return null;
  return (
    <ul className="divide-y rounded border text-sm">
      {lines.map((line) => (
        <li key={line.url} className="space-y-1 p-3">
          <p className="break-all text-gray-600">{line.url}</p>
          <p>
            {REGISTER_STATUS_LABEL[line.status]}
            {line.message ? `：${line.message}` : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}
