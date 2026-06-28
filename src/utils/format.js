// Shared value formatting for property fields. Used both when writing to the DB
// (controllers) and when reformatting existing rows. All helpers are idempotent
// so running them on already-formatted values is safe.

const SIZE_UNIT = 'Sq.Yds';

// "30000" -> "₹30,000" ; "3300000" -> "₹33,00,000" (Indian grouping).
// Idempotent: "₹30,000" -> "₹30,000".
export function formatRupees(value) {
  if (value == null) return value;
  const raw = String(value).trim();
  if (!raw) return raw;

  const digits = raw.replace(/[₹,\s]/g, '');

  // Not a plain integer (e.g. a range or text) -> just ensure a single ₹ prefix.
  if (!/^\d+$/.test(digits)) {
    return raw.startsWith('₹') ? raw : `₹${raw}`;
  }

  return `₹${Number(digits).toLocaleString('en-IN')}`;
}

// "117" -> "117 Sq.Yds". Values that already carry a unit (Sq.Yds, Acres, etc.)
// are returned unchanged, so "1 – 5 Acres" and "150 – 500 Sq.Yds" stay intact.
export function formatSize(value) {
  if (value == null) return value;
  const raw = String(value).trim();
  if (!raw) return raw;

  if (/[a-zA-Z]/.test(raw)) return raw;
  return `${raw} ${SIZE_UNIT}`;
}
