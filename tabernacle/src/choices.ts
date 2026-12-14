export const roles = [
  "observer",
  "israelite",
  "levite",
  "priest",
  "high-priest",
  "moses",
] as const;
export const families = ["kohath", "gershon", "merari"] as const;
export const occasions = [
  "ordinary",
  "atonement",
  "meeting",
  "assembly",
  "cloud",
  "ordination",
  "eighth",
  "wrapping",
  "loads",
] as const;
export type Role = (typeof roles)[number];
export type Family = (typeof families)[number];
export type Occasion = (typeof occasions)[number];
export type Choice = { role: Role; family: Family; occasion: Occasion };
export const initial: Choice = {
  role: "observer",
  family: "kohath",
  occasion: "ordinary",
};

export function readChoice(params: URLSearchParams): Choice {
  return {
    role: roles.find(r => r === params.get("role")) ?? initial.role,
    family: families.find(f => f === params.get("family")) ?? initial.family,
    occasion:
      occasions.find(s => s === params.get("occasion")) ?? initial.occasion,
  };
}

export function writeChoice(params: URLSearchParams, choice: Choice) {
  if (choice.role !== "observer") params.set("role", choice.role);
  if (choice.role === "levite") params.set("family", choice.family);
  if (choice.occasion !== "ordinary") params.set("occasion", choice.occasion);
}
