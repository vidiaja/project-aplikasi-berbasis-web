import Link from "next/link";
import {
  Boxes,
  CircleDollarSign,
  Download,
  ReceiptText,
  TrendingUp,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  angka,
  endOfDay,
  parseDateInput,
  rupiah,
  startOfDay,
  tanggalSingkat,
  toDateInput,
} from "@/lib/format";
import { SalesChart, type ChartPoint } from "@/components/sales-chart";

type ReportsPageProps = {
  searchParams: Promise<{ from?: string; to?: string }>;
};

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  await requireAdmin();
  const { from, to } = await searchParams;

  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
  let fromDate = parseDateInput(from) ?? defaultFrom;
  let toDate = parseDateInput(to) ?? now;

  if (fromDate.getTime() > toDate.getTime()) {
    [fromDate, toDate] = [toDate, fromDate];
  }

  const transactions = await prisma.transaction.findMany({
    where: {
      createdAt: { gte: startOfDay(fromDate), lte: endOfDay(toDate) },
    },
    orderBy: { createdAt: "asc" },
    include: { items: true },
  });

  const revenue = transactions.reduce((sum, transaction) => sum + transaction.total, 0);
  const discountTotal = transactions.reduce((sum, transaction) => sum + transaction.discount, 0);
  const itemsSold = transactions.reduce(
    (sum, transaction) => sum + transaction.items.reduce((inner, item) => inner + item.qty, 0),
    0,
  );
  const average = transactions.length > 0 ? Math.round(revenue / transactions.length) : 0;

  const productMap = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const transaction of transactions) {
    for (const item of transaction.items) {
      const current = productMap.get(item.productId) ?? {
        name: item.name,
        qty: 0,
        revenue: 0,
      };
      current.qty += item.qty;
      current.revenue += item.subtotal;
      productMap.set(item.productId, current);
    }
  }
  const topProducts = [...productMap.values()]
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 8);

  const revenueByDay = new Map<string, number>();
  for (const transaction of transactions) {
    const key = toDateInput(transaction.createdAt);
    revenueByDay.set(key, (revenueByDay.get(key) ?? 0) + transaction.total);
  }

  const dayCount =
    Math.round(
      (startOfDay(toDate).getTime() - startOfDay(fromDate).getTime()) / (24 * 60 * 60 * 1000),
    ) + 1;

  let chartData: ChartPoint[] = [];
  if (dayCount <= 92) {
    chartData = Array.from({ length: dayCount }, (_, index) => {
      const day = new Date(startOfDay(fromDate));
      day.setDate(day.getDate() + index);
      const key = toDateInput(day);
      return { label: tanggalSingkat(day), total: revenueByDay.get(key) ?? 0 };
    });
  } else {
    chartData = [...revenueByDay.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, total]) => ({ label: key, total }));
  }

  const fromValue = toDateInput(fromDate);
  const toValue = toDateInput(toDate);
  const exportHref = `/reports/export?from=${fromValue}&to=${toValue}`;

  const todayValue = toDateInput(now);
  const weekStart = new Date(now);
  weekStart.setDate(weekStart.getDate() - 6);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const quickRanges = [
    { label: "Hari ini", from: todayValue, to: todayValue },
    { label: "7 hari", from: toDateInput(weekStart), to: todayValue },
    { label: "Bulan ini", from: toDateInput(monthStart), to: todayValue },
  ];

  const stats = [
    {
      label: "Total pendapatan",
      value: rupiah(revenue),
      hint: `${angka(transactions.length)} transaksi`,
      icon: CircleDollarSign,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Item terjual",
      value: angka(itemsSold),
      hint: "Total kuantitas",
      icon: Boxes,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Rata-rata / transaksi",
      value: rupiah(average),
      hint: "Nilai belanja rata-rata",
      icon: TrendingUp,
      tone: "bg-sky-50 text-sky-700",
    },
    {
      label: "Total diskon",
      value: rupiah(discountTotal),
      hint: "Diskon diberikan",
      icon: ReceiptText,
      tone: "bg-violet-50 text-violet-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Laporan</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Periode {fromValue} sampai {toValue}.
          </p>
        </div>
        <Link href={exportHref} className="btn btn-secondary self-start sm:self-auto">
          <Download className="h-4 w-4" />
          Export CSV
        </Link>
      </div>

      <div className="card p-4">
        <form action="/reports" className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <label className="label" htmlFor="from">
                Dari tanggal
              </label>
              <input id="from" type="date" name="from" defaultValue={fromValue} className="input" />
            </div>
            <div className="flex-1">
              <label className="label" htmlFor="to">
                Sampai tanggal
              </label>
              <input id="to" type="date" name="to" defaultValue={toValue} className="input" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {quickRanges.map((range) => (
              <Link
                key={range.label}
                href={`/reports?from=${range.from}&to=${range.to}`}
                className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
              >
                {range.label}
              </Link>
            ))}
            <button type="submit" className="btn btn-primary">
              Terapkan
            </button>
          </div>
        </form>
      </div>

      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="card w-[78%] max-w-[280px] shrink-0 snap-start p-5 sm:w-auto sm:max-w-none"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                {stat.label}
              </p>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.tone}`}>
                <stat.icon className="h-4.5 w-4.5" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-zinc-900">{stat.value}</p>
            <p className="mt-1 text-xs text-zinc-500">{stat.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <h2 className="text-sm font-semibold text-zinc-900">Pendapatan per hari</h2>
          <p className="text-xs text-zinc-500">Berdasarkan periode yang dipilih</p>
          <div className="mt-4">
            {chartData.length === 0 ? (
              <p className="py-16 text-center text-sm text-zinc-500">
                Belum ada data pada periode ini.
              </p>
            ) : (
              <SalesChart data={chartData} />
            )}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-zinc-900">Produk terlaris</h2>
          <p className="text-xs text-zinc-500">Berdasarkan kuantitas terjual</p>

          {topProducts.length === 0 ? (
            <p className="mt-6 rounded-xl bg-zinc-50 px-4 py-8 text-center text-sm text-zinc-500">
              Belum ada penjualan pada periode ini.
            </p>
          ) : (
            <ol className="mt-4 space-y-3">
              {topProducts.map((product, index) => (
                <li key={product.name} className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      index === 0
                        ? "bg-emerald-600 text-white"
                        : index === 1
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-zinc-100 text-zinc-500"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-800">{product.name}</p>
                    <p className="text-xs text-zinc-500">{product.qty} terjual</p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-zinc-900">
                    {rupiah(product.revenue)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
