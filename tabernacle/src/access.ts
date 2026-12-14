import { Box3, Vector3 } from "three/webgpu";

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

// The rectangles are a staging choice. Scripture describes who may approach,
// without surveying individual paths or providing an exclusion radius.
function area(x1: number, x2: number, z: number, height: number) {
  return new Box3(new Vector3(x1, -1, -z), new Vector3(x2, height, z));
}
export const zones = {
  "most-holy-place": area(-40, -29.2, 5, 10),
  "holy-place": area(-30, -9.1, 5, 10),
  altar: area(18, 28, 4.6, 5),
  basin: area(2.4, 7.6, 2.6, 4),
};
export type Zone = keyof typeof zones;
export type Reason =
  | "eighthLimit"
  | "wash"
  | "prepare"
  | "exclusive"
  | "offering"
  | "priestOnly"
  | "leviteLimit"
  | "veil"
  | "mosesLimit"
  | "meetingLimit"
  | "cloudLimit"
  | "wait"
  | "campLimit"
  | "ordinationLimit"
  | "assemblyLimit";
export type Station = "basin" | "entrance" | "load";
export type Action =
  "wash" | "bathe" | "dress" | "incense" | "present" | "accept";
export type Restriction = { box: Box3; reason: Reason };
export const stations = {
  basin: new Vector3(8.15, 0, 0),
  entrance: new Vector3(-4, 0, 1.25),
  load: new Vector3(-0.5, 0, 13.5),
};
export const loadPosition = new Vector3(-7, 0, 11);
export const loadBoundary = new Box3(
  new Vector3(-8.9, -1, 5.25),
  new Vector3(-5.05, 3.5, 16.75),
);
export class Access {
  get hasLoad() {
    return this.choice.role === "levite" && this.choice.occasion === "loads";
  }
  readonly choice: Readonly<Choice>;
  washed = false;
  bathed = false;
  linen = false;
  innerService = false;
  presented = false;
  accepted = false;
  get priest() {
    return this.choice.role === "high-priest" || this.choice.role === "priest";
  }
  get annual() {
    return (
      this.choice.role === "high-priest" && this.choice.occasion === "atonement"
    );
  }
  get outfit() {
    if (this.choice.role === "high-priest" && this.linen) return "linen";
    return this.choice.role;
  }
  // The selected occasion represents one access interval, not an entire day.
  denied(zone: Zone): Reason | undefined {
    const { role, occasion } = this.choice;
    if (role === "observer") return;
    const court = zone === "altar" || zone === "basin";
    const inner = zone === "most-holy-place";
    if (occasion === "cloud") return "cloudLimit";
    if (occasion === "atonement" && !court) {
      if (!this.annual) return "exclusive";
      return this.innerService ? undefined : "prepare";
    }
    if (occasion === "assembly")
      return role === "moses" ? undefined : "assemblyLimit";
    if (occasion === "ordination")
      return role === "moses" && court ? undefined : "ordinationLimit";
    if (occasion === "loads" || occasion === "wrapping") {
      if (occasion === "wrapping" && this.priest) return;
      if (
        role === "levite" &&
        this.choice.family === "kohath" &&
        occasion === "wrapping"
      )
        return "wait";
      return "campLimit";
    }
    if (role === "levite") return "leviteLimit";
    if (role === "israelite") return court ? "priestOnly" : "offering";
    if (role === "moses") {
      if (occasion === "meeting" || occasion === "eighth")
        return inner ? "meetingLimit" : court ? "priestOnly" : undefined;
      return "mosesLimit";
    }
    if (zone === "basin") return;
    if (occasion === "eighth" && !court && role !== "high-priest")
      return "eighthLimit";
    if (inner) return "veil";
    if (this.annual) return this.innerService ? undefined : "prepare";
    return this.washed ? undefined : "wash";
  }
  restrictions(): Restriction[] {
    const result: Restriction[] = [];
    for (const zone of Object.keys(zones) as Zone[]) {
      const reason = this.denied(zone);
      if (reason) result.push({ box: zones[zone], reason });
    }
    return result;
  }
  get task(): Action | undefined {
    const { role, occasion } = this.choice;
    if (this.annual) {
      if (!this.bathed) return "bathe";
      if (!this.linen) return "dress";
      if (!this.innerService) return "incense";
    }
    if (this.priest && this.denied("altar") === "wash") return "wash";
    if (role === "israelite" && occasion === "ordinary" && !this.presented)
      return "present";
    if (role === "levite" && occasion === "loads" && !this.accepted)
      return "accept";
  }
  get station(): Station | undefined {
    switch (this.task) {
      case "wash":
        return "basin";
      case "present":
      case "incense":
        return "entrance";
      case "bathe":
      case "dress":
        return "basin";
      case "accept":
        return "load";
    }
  }
  canAct(position: Vector3) {
    const target = this.station;
    if (!target) return false;
    if (target === "load") return position.distanceTo(loadPosition) < 7.5;
    if (target === "basin") return Math.hypot(position.x - 5, position.z) <= 4;
    return position.distanceTo(stations[target]) < 3.5;
  }
  perform(action: Action, position: Vector3) {
    if (this.task !== action || !this.canAct(position)) return false;
    switch (action) {
      case "wash":
        this.washed = true;
        break;
      case "bathe":
        this.bathed = true;
        break;
      case "dress":
        this.linen = true;
        break;
      case "incense":
        this.innerService = true;
        break;
      case "present":
        this.presented = true;
        break;
      case "accept":
        this.accepted = true;
        break;
    }
    return true;
  }
  constructor(choice: Choice = initial) {
    this.choice = { ...choice };
  }
}
