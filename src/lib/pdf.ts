import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatMoney, formatDate } from "./format";
import type { LineItem } from "./invoice";

type InvoiceLike = {
  number: string;
  issue_date: string;
  due_date?: string | null;
  currency: string;
  items: LineItem[];
  subtotal: number;
  tax_rate: number;
  tax_total: number;
  discount_total: number;
  total: number;
  notes?: string | null;
  payment_method?: string | null;
  client_snapshot: any;
  business_snapshot: any;
  status: string;
  paid_at?: string | null;
  receipt_number?: string | null;
};

export function generatePdf(inv: InvoiceLike, kind: "invoice" | "receipt") {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 48;
  const green: [number, number, number] = [5, 148, 68];
  const dark: [number, number, number] = [17, 24, 39];
  const gray: [number, number, number] = [107, 114, 128];

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...dark);
  doc.text((inv.business_snapshot?.name || "Your Business").toUpperCase(), M, M + 8);

  doc.setFontSize(26);
  doc.setTextColor(...green);
  doc.text(kind === "invoice" ? "INVOICE" : "RECEIPT", W - M, M + 8, { align: "right" });

  // Meta
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...gray);
  const num = kind === "receipt" ? (inv.receipt_number || inv.number) : inv.number;
  const lines = [
    `${kind === "invoice" ? "Invoice" : "Receipt"} #: ${num}`,
    `Issue date: ${formatDate(inv.issue_date)}`,
  ];
  if (kind === "invoice" && inv.due_date) lines.push(`Due date: ${formatDate(inv.due_date)}`);
  if (kind === "receipt") lines.push(`Paid: ${formatDate(inv.paid_at || inv.issue_date)}`);
  lines.forEach((l, i) => doc.text(l, W - M, M + 32 + i * 14, { align: "right" }));

  // From / To
  let y = M + 96;
  doc.setTextColor(...gray);
  doc.setFontSize(9);
  doc.text("FROM", M, y);
  doc.text("BILL TO", W / 2, y);
  doc.setTextColor(...dark);
  doc.setFontSize(10);

  const b = inv.business_snapshot || {};
  const c = inv.client_snapshot || {};
  const fromBlock = [b.name, b.email, b.phone, b.address, [b.city, b.country].filter(Boolean).join(", "), b.tax_id ? `Tax ID: ${b.tax_id}` : null].filter(Boolean);
  const toBlock = [c.name, c.company, c.email, c.phone, c.address].filter(Boolean);
  fromBlock.forEach((l: string, i) => doc.text(String(l), M, y + 16 + i * 13));
  toBlock.forEach((l: string, i) => doc.text(String(l), W / 2, y + 16 + i * 13));

  // Items table
  y = y + 16 + Math.max(fromBlock.length, toBlock.length) * 13 + 20;

  autoTable(doc, {
    startY: y,
    head: [["Description", "Qty", "Unit Price", "Total"]],
    body: inv.items.map((it) => [
      it.description || "",
      String(it.quantity ?? 0),
      formatMoney(Number(it.unit_price) || 0, inv.currency),
      formatMoney((Number(it.quantity) || 0) * (Number(it.unit_price) || 0), inv.currency),
    ]),
    theme: "plain",
    headStyles: { fillColor: green, textColor: 255, fontStyle: "bold", fontSize: 9 },
    bodyStyles: { fontSize: 10, textColor: dark },
    alternateRowStyles: { fillColor: [249, 250, 251] },
    columnStyles: {
      1: { halign: "right", cellWidth: 50 },
      2: { halign: "right", cellWidth: 90 },
      3: { halign: "right", cellWidth: 90 },
    },
    margin: { left: M, right: M },
  });

  // Totals
  // @ts-ignore
  let yT = (doc as any).lastAutoTable.finalY + 20;
  const labelX = W - M - 180;
  const valX = W - M;
  doc.setFontSize(10);
  doc.setTextColor(...dark);
  doc.text("Subtotal", labelX, yT);
  doc.text(formatMoney(inv.subtotal, inv.currency), valX, yT, { align: "right" });
  if (inv.discount_total > 0) {
    yT += 16; doc.text("Discount", labelX, yT);
    doc.text(`- ${formatMoney(inv.discount_total, inv.currency)}`, valX, yT, { align: "right" });
  }
  if (inv.tax_total > 0) {
    yT += 16; doc.text(`Tax (${inv.tax_rate}%)`, labelX, yT);
    doc.text(formatMoney(inv.tax_total, inv.currency), valX, yT, { align: "right" });
  }
  yT += 24;
  doc.setDrawColor(...green); doc.setLineWidth(2);
  doc.line(labelX - 8, yT - 14, valX, yT - 14);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...green);
  doc.text("Grand Total", labelX, yT);
  doc.text(formatMoney(inv.total, inv.currency), valX, yT, { align: "right" });

  // Notes
  if (inv.notes) {
    yT += 40;
    doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(...gray);
    doc.text("NOTES & TERMS", M, yT);
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(...dark);
    const split = doc.splitTextToSize(inv.notes, W - M * 2);
    doc.text(split, M, yT + 14);
  }

  // PAID stamp
  if (kind === "receipt") {
    doc.saveGraphicsState();
    // @ts-ignore
    doc.setGState(new (doc as any).GState({ opacity: 0.3 }));
    doc.setFont("helvetica", "bold"); doc.setFontSize(72); doc.setTextColor(...green);
    doc.text("PAID", W / 2, doc.internal.pageSize.getHeight() / 2, {
      align: "center", angle: 20,
    });
    doc.restoreGraphicsState();
  }

  // Footer
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...gray);
  const footY = doc.internal.pageSize.getHeight() - 32;
  if (inv.payment_method) doc.text(`Payment method: ${inv.payment_method}`, M, footY);
  doc.text("Thank you for your business.", W - M, footY, { align: "right" });

  const safeClient = (c.name || "client").replace(/[^a-z0-9]/gi, "_");
  const filename = `${kind === "invoice" ? "INV" : "REC"}-${num}_${safeClient}_${inv.issue_date}.pdf`;
  doc.save(filename);
}
