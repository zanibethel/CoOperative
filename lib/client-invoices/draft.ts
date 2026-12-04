export const MAX_LINES = 12;
const MAX_TOTAL = 100_000_000;
export const isDraftId = (s: unknown): s is string =>
  typeof s === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s);
const str = (v: FormDataEntryValue | null | undefined) => typeof v === "string" ? v.trim() : "";
export const dollars = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
export type DraftLine = { description: string; quantity: number; unit_cents: number };
export const totalCents = (lines: DraftLine[]) => lines.reduce((n, line) => n + line.quantity * line.unit_cents, 0);
export const unitInput = (cents: number) => (cents / 100).toFixed(2);

export function dollarsToCents(value: string) {
  if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(value)) return null;
  const [whole, decimals = ""] = value.split(".");
  return Number(whole) * 100 + Number(decimals.padEnd(2, "0"));
}
function calendarDate(s: string) {
  if (!/^[2-9]\d{3}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
export function parseDraft(form: FormData) {
  const client_name = str(form.get("client_name"));
  const client_email = str(form.get("client_email"));
  const due_date = str(form.get("due_date"));
  const notes = str(form.get("notes"));
  if (!client_name || client_name.length > 120) return { error: "Enter a client name (up to 120 characters)." } as const;
  if (client_email && (client_email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client_email)))
    return { error: "Check the client email address." } as const;
  if (!calendarDate(due_date)) return { error: "Choose a valid due date." } as const;
  if (notes.length > 1000) return { error: "Use 1,000 characters or fewer in notes." } as const;
  const description = form.getAll("description");
  const quantity = form.getAll("quantity");
  const unit = form.getAll("unit");
  if (description.length > MAX_LINES || description.length !== quantity.length || quantity.length !== unit.length)
    return { error: "Use up to 12 line items." } as const;
  const lines: DraftLine[] = [];
  for (let i = 0; i < description.length; i++) {
    const text = str(description[i]), qty = str(quantity[i]), price = str(unit[i]);
    if (!text && !qty && !price) continue;
    const amount = dollarsToCents(price);
    if (!text || text.length > 150 || !/^[1-9]\d{0,2}$/.test(qty) || amount === null)
      return { error: "Give each item a description, a whole quantity (1–999), and a USD price with up to two decimals." } as const;
    lines.push({ description: text, quantity: Number(qty), unit_cents: amount });
  }
  const total_cents = totalCents(lines);
  if (total_cents < 1 || total_cents > MAX_TOTAL)
    return { error: "Add at least one priced item. The total must be between $0.01 and $1,000,000." } as const;
  return { draft: { client_name, client_email: client_email || null, due_date, notes, lines, total_cents } } as const;
}
