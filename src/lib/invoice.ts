export type LineItem = {
  description: string;
  quantity: number;
  unit_price: number;
};

export function calcTotals(items: LineItem[], taxRate: number, discountType: "amount" | "percent", discountValue: number) {
  const subtotal = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unit_price) || 0), 0);
  const discount_total = discountType === "percent" ? (subtotal * (discountValue || 0)) / 100 : (discountValue || 0);
  const taxable = Math.max(0, subtotal - discount_total);
  const tax_total = (taxable * (taxRate || 0)) / 100;
  const total = Math.max(0, taxable + tax_total);
  return { subtotal, discount_total, tax_total, total };
}

export function statusLabel(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function computedStatus(status: string, dueDate?: string | null) {
  if (status === "sent" && dueDate && new Date(dueDate) < new Date(new Date().toDateString())) {
    return "overdue";
  }
  return status;
}
