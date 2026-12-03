import Link from "next/link";
import { ReceiptText, Search } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rupiah, tanggal } from "@/lib/format";

type TransactionsPageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function TransactionsPage({ searchParams }: TransactionsPageProps) {
  await requireUser();
  const { q } = await searchParams;
  const query = (q ?? "").trim();

  const transactions = await prisma.transaction.findMany({
    where: query ? { invoiceNo: { contains: query } } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: true, _count: { select: { items: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Transaksi</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {transactions.length} nota terakhir{query ? ` untuk "${query}"` : ""}.
          </p>
        </div>

        <form className="flex w-full gap-2 sm:w-auto" action="/transactions">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Cari nomor invoice..."
              className="input pl-9"
            />
          </div>
          <button type="submit" className="btn btn-secondary">
            Cari
          </button>
        </form>
      </div>

      <div className="card overflow-hidden">
        {transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
              <ReceiptText className="h-6 w-6" />
            </span>
            <p className="mt-4 text-sm font-semibold text-zinc-900">Belum ada transaksi</p>
            <p className="mt-1 max-w-sm text-sm text-zinc-500">
              {query
                ? "Invoice tidak ditemukan. Coba kata kunci lain."
                : "Transaksi yang kamu proses di kasir akan muncul di sini."}
            </p>
            <Link href="/pos" className="btn btn-primary mt-4">
              Buka kasir
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-zinc-50/80">
                <tr>
                  <th className="th">Invoice</th>
                  <th className="th">Waktu</th>
                  <th className="th">Kasir</th>
                  <th className="th text-right">Item</th>
                  <th className="th text-right">Diskon</th>
                  <th className="th text-right">Total</th>
                  <th className="th" />
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {transactions.map((transaction) => (
                  <tr key={transaction.id} className="hover:bg-zinc-50/60">
                    <td className="td font-mono text-xs font-semibold text-zinc-900">
                      {transaction.invoiceNo}
                    </td>
                    <td className="td whitespace-nowrap text-zinc-500">
                      {tanggal(transaction.createdAt)}
                    </td>
                    <td className="td">{transaction.user.name}</td>
                    <td className="td text-right">{transaction._count.items} produk</td>
                    <td className="td text-right text-zinc-500">
                      {transaction.discount > 0 ? rupiah(transaction.discount) : "—"}
                    </td>
                    <td className="td text-right font-semibold text-zinc-900">
                      {rupiah(transaction.total)}
                    </td>
                    <td className="td text-right">
                      <Link
                        href={`/transactions/${transaction.id}`}
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Lihat nota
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
