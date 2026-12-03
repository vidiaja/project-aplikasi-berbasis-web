import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  CircleDollarSign,
  Package,
  ShoppingCart,
  TriangleAlert,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  angka,
  rupiah,
  startOfDay,
  tanggal,
  tanggalSingkat,
  toDateInput,
} from "@/lib/format";
import { SalesChart, type ChartPoint } from "@/components/sales-chart";

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 19) return "Selamat sore";
  return "Selamat malam";
}

export default async function DashboardPage() {
  const session = await requireUser();

  const now = new Date();
  const todayStart = startOfDay(now);
  const weekStart = startOfDay(new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000));

  const [today, weekTransactions, productCount, lowStock, recent, todayItems] =
    await Promise.all([
      prisma.transaction.aggregate({
        where: { createdAt: { gte: todayStart } },
        _sum: { total: true },
        _count: { _all: true },
      }),
      prisma.transaction.findMany({
        where: { createdAt: { gte: weekStart } },
        select: { createdAt: true, total: true },
      }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.product.findMany({
        where: { isActive: true, stock: { lte: 5 } },
        orderBy: { stock: "asc" },
        take: 5,
        include: { category: true },
      }),
      prisma.transaction.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { user: true, _count: { select: { items: true } } },
      }),
      prisma.transactionItem.aggregate({
        where: { transaction: { createdAt: { gte: todayStart } } },
        _sum: { qty: true },
      }),
    ]);

  const chartData: ChartPoint[] = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(weekStart);
    day.setDate(weekStart.getDate() + index);
    const key = toDateInput(day);
    const total = weekTransactions
      .filter((transaction) => toDateInput(transaction.createdAt) === key)
      .reduce((sum, transaction) => sum + transaction.total, 0);
    return { label: tanggalSingkat(day), total };
  });

  const todayRevenue = today._sum.total ?? 0;
  const todayCount = today._count._all;
  const soldToday = todayItems._sum.qty ?? 0;
  const lowStockCount = lowStock.length;

  const stats = [
    {
      label: "Pendapatan hari ini",
      value: rupiah(todayRevenue),
      hint: `${todayCount} transaksi`,
      icon: CircleDollarSign,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Transaksi hari ini",
      value: angka(todayCount),
      hint: "Nota tercatat",
      icon: ShoppingCart,
      tone: "bg-sky-50 text-sky-700",
    },
    {
      label: "Produk terjual hari ini",
      value: angka(soldToday),
      hint: "Total item keluar",
      icon: Boxes,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Produk aktif",
      value: angka(productCount),
      hint: lowStockCount > 0 ? `${lowStockCount} stok menipis` : "Stok aman",
      icon: Package,
      tone: "bg-violet-50 text-violet-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-zinc-500">
            {greeting()}, {session.name.split(" ")[0]}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900">
            {session.role === "ADMIN" ? "Admin" : "Kasir"}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Ringkasan performa warung untuk hari ini.
          </p>
        </div>
        <Link href="/pos" className="btn btn-primary self-start sm:self-auto">
          <ShoppingCart className="h-4 w-4" />
          Buka kasir
        </Link>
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
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">Penjualan 7 hari terakhir</h2>
              <p className="text-xs text-zinc-500">Total pendapatan per hari</p>
            </div>
          </div>
          <div className="mt-4">
            <SalesChart data={chartData} />
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">Stok menipis</h2>
            <Link href="/products" className="text-xs font-semibold text-emerald-700 hover:underline">
              Kelola
            </Link>
          </div>

          {lowStock.length === 0 ? (
            <p className="mt-6 rounded-xl bg-emerald-50 px-4 py-6 text-center text-sm text-emerald-700">
              Semua stok dalam kondisi aman.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-zinc-100">
              {lowStock.map((product) => (
                <li key={product.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-800">{product.name}</p>
                    <p className="text-xs text-zinc-500">
                      {product.category?.name ?? "Tanpa kategori"}
                    </p>
                  </div>
                  <span
                    className={`badge shrink-0 ${
                      product.stock === 0
                        ? "bg-red-50 text-red-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    <TriangleAlert className="h-3 w-3" />
                    {product.stock === 0 ? "Habis" : `${product.stock} tersisa`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">Transaksi terakhir</h2>
            <p className="text-xs text-zinc-500">6 nota terbaru</p>
          </div>
          <Link
            href="/transactions"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
          >
            Lihat semua
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recent.length === 0 ? (
          <p className="border-t border-zinc-100 px-5 py-10 text-center text-sm text-zinc-500">
            Belum ada transaksi. Mulai dari menu Kasir.
          </p>
        ) : (
          <div className="overflow-x-auto border-t border-zinc-100">
            <table className="w-full min-w-[640px]">
              <thead className="bg-zinc-50/80">
                <tr>
                  <th className="th">Invoice</th>
                  <th className="th">Waktu</th>
                  <th className="th">Kasir</th>
                  <th className="th">Item</th>
                  <th className="th text-right">Total</th>
                  <th className="th" />
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {recent.map((transaction) => (
                  <tr key={transaction.id} className="hover:bg-zinc-50/60">
                    <td className="td font-mono text-xs font-semibold text-zinc-900">
                      {transaction.invoiceNo}
                    </td>
                    <td className="td whitespace-nowrap text-zinc-500">
                      {tanggal(transaction.createdAt)}
                    </td>
                    <td className="td">{transaction.user.name}</td>
                    <td className="td">{transaction._count.items} produk</td>
                    <td className="td text-right font-semibold text-zinc-900">
                      {rupiah(transaction.total)}
                    </td>
                    <td className="td text-right">
                      <Link
                        href={`/transactions/${transaction.id}`}
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Detail
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
