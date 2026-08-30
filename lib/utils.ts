export function formatDate(d: string | Date) {
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-ZA", { year: "numeric", month: "short", day: "numeric" });
}

export function daysUntil(d: string | Date) {
  const date = typeof d === "string" ? new Date(d) : d;
  const diff = date.getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

/** "in 4 days" / "3 days ago" / "today" — for service-due and ticket-age copy. */
export function relativeDays(d: string | Date) {
  const n = daysUntil(d);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  return n > 0 ? `in ${n} days` : `${Math.abs(n)} days ago`;
}

export function hoursBetween(start: string | Date, end: string | Date) {
  const s = typeof start === "string" ? new Date(start) : start;
  const e = typeof end === "string" ? new Date(end) : end;
  return Math.max(0, (e.getTime() - s.getTime()) / (1000 * 60 * 60));
}

export function formatMoney(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  return value.toLocaleString("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 2 });
}

export function toCSV(rows: Record<string, any>[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const escape = (val: any) => {
    let s = val === null || val === undefined ? "" : String(val);
    // Neutralise spreadsheet formula injection: a cell a user controls must
    // never be evaluated when the export is opened in Excel or Sheets.
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [headers.map(escape).join(",")];
  for (const row of rows) {
    lines.push(headers.map((h) => escape(row[h])).join(","));
  }
  return lines.join("\r\n");
}

/** Short, ticket-style order number from a cuid, e.g. WO-4F3A9C */
export function ticketNumber(id: string, prefix: string) {
  return `${prefix}-${id.slice(-6).toUpperCase()}`;
}

/** Joins class names, dropping falsy values. */
export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/**
 * Parses a fetch Response that is expected to hold JSON, returning a typed
 * result instead of throwing. Client pages previously fed error payloads
 * (`{ error: "Unauthorized" }`) straight into `.map()`, which crashed the page
 * with "x.map is not a function" instead of showing the real problem.
 */
export async function readJson<T>(
  res: Response
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  let payload: any = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }
  if (!res.ok) {
    const message =
      (payload && typeof payload.error === "string" && payload.error) ||
      `Request failed (${res.status})`;
    return { ok: false, error: message };
  }
  return { ok: true, data: payload as T };
}

/** Same as readJson, but also guarantees the payload is an array. */
export async function readJsonArray<T>(
  res: Response
): Promise<{ ok: true; data: T[] } | { ok: false; error: string }> {
  const result = await readJson<T[]>(res);
  if (!result.ok) return result;
  if (!Array.isArray(result.data)) {
    return { ok: false, error: "Unexpected response from the server." };
  }
  return { ok: true, data: result.data };
}
