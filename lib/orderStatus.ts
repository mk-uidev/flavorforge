/**
 * Order status rules. Pure data: safe to import from server and client code.
 * draft    = receipt reviewed but never sent (hidden from the admin)
 * new      = customer sent it on WhatsApp, waiting for the admin's decision
 * accepted / rejected = the admin's final decision
 */
export const STATUSES = ["new", "accepted", "rejected"] as const;
export type OrderStatus = "draft" | (typeof STATUSES)[number];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  draft: "Draft",
  new: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
};

/** Which status an order may move to from its current one. Accepted and rejected are final. */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  draft: [],
  new: ["accepted", "rejected"],
  accepted: [],
  rejected: [],
};

/** Button wording for each move. */
export const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  accepted: "Accept order",
  rejected: "Reject order",
};

export const isStatus = (v: unknown): v is OrderStatus => typeof v === "string" && v in STATUS_LABEL;
export const canMove = (from: OrderStatus, to: OrderStatus) => NEXT_STATUS[from]?.includes(to) ?? false;
