// Patient list filter applied in the browser for insurance / product,
// so the list filters even when GET /allpatient ignores these params.
const norm = (v) => String(v || "").trim().toLowerCase();

export const matchesInsuranceProduct = (row, filter) => {
  if (filter?.insurance && norm(row?.insurance) !== norm(filter.insurance)) return false;
  if (filter?.product) {
    // Only patients whose product is set to the chosen app (no product = not matched).
    if (filter.product === "Migraine App" && !/migraine/i.test(row?.product || "")) return false;
    if (filter.product === "Pain App" && !/pain/i.test(row?.product || "")) return false;
  }
  return true;
};
