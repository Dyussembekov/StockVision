export const fmtNumber = (x, digits = 2) =>
  x === null || x === undefined
    ? "-"
    : Number(x).toLocaleString(undefined, { maximumFractionDigits: digits });

export const fmtPct = (x, digits = 2) =>
  x === null || x === undefined ? "-" : (x * 100).toFixed(digits) + "%";
