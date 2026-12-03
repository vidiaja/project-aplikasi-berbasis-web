import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { endOfDay, parseDateInput, startOfDay, toDateInput } from "@/lib/format";

function csvCell(value: string | number): string {
  const text = String(value);
  if (/[",\n;]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return new Response("Unauthorized", { status: 401 });
  }

  const url = new URL(request.url);
  const now = new Date();
  const fromDate = parseDateInput(url.searchParams.get("from")) ?? new Date(now.getFullYear(), now.getMonth(), 1);
  const toDate = parseDateInput(url.searchParams.get("to")) ?? now;

  const transactions = await prisma.transaction.findMany({
    where: {
      createdAt: { gte: startOfDay(fromDate), lte: endOfDay(toDate) },
    },
    orderBy: { createdAt: "asc" },
    include: { user: true, _count: { select: { items: true } } },
  });

  const header = [
    "Invoice",
    "Tanggal",
    "Kasir",
    "Jumlah Item",
    "Subtotal",
    "Diskon",
    "Total",
    "Bayar",
    "Kembalian",
  ];

  const rows = transactions.map((transaction) => [
    transaction.invoiceNo,
    new Intl.DateTimeFormat("id-ID", { dateStyle: "short", timeStyle: "short" }).format(
      transaction.createdAt,
    ),
    transaction.user.name,
    transaction._count.items,
    transaction.subtotal,
    transaction.discount,
    transaction.total,
    transaction.paid,
    transaction.change,
  ]);

  const csv = [header, ...rows]
    .map((row) => row.map((cell) => csvCell(cell)).join(","))
    .join("\r\n");

  const filename = `laporan-warungku-${toDateInput(fromDate)}-${toDateInput(toDate)}.csv`;

  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
