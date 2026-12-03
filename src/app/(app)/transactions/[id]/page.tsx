import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Store } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rupiah, tanggal } from "@/lib/format";
import { PrintButton } from "./print-button";

type TransactionDetailProps = {
  params: Promise<{ id: string }>;
};

export default async function TransactionDetailPage({ params }: TransactionDetailProps) {
  await requireUser();
  const { id } = await params;

  const transaction = await prisma.transaction.findUnique({
    where: { id },
    include: { items: true, user: true },
  });

  if (!transaction) notFound();

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="no-print flex items-center justify-between gap-3">
        <Link
          href="/transactions"
          className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Link>
        <PrintButton />
      </div>

      <div className="card print-area p-6">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Store className="h-5 w-5" />
          </div>
          <p className="mt-2 text-lg font-bold tracking-tight text-zinc-900">WarungKu</p>
          <p className="text-xs text-zinc-500">Jalan Merdeka No. 17, Indonesia</p>
          <p className="text-xs text-zinc-500">Telp. 0812-3456-7890</p>
        </div>

        <div className="my-4 border-t border-dashed border-zinc-300" />

        <div className="space-y-1 text-xs text-zinc-600">
          <div className="flex justify-between gap-3">
            <span>No. Invoice</span>
            <span className="font-mono font-semibold text-zinc-900">{transaction.invoiceNo}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span>Waktu</span>
            <span>{tanggal(transaction.createdAt)}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span>Kasir</span>
            <span>{transaction.user.name}</span>
          </div>
        </div>

        <div className="my-4 border-t border-dashed border-zinc-300" />

        <ul className="space-y-2.5">
          {transaction.items.map((item) => (
            <li key={item.id} className="text-xs">
              <p className="font-semibold text-zinc-900">{item.name}</p>
              <div className="mt-0.5 flex justify-between text-zinc-600">
                <span>
                  {item.qty} x {rupiah(item.price)}
                </span>
                <span className="font-medium text-zinc-900">{rupiah(item.subtotal)}</span>
              </div>
            </li>
          ))}
        </ul>

        <div className="my-4 border-t border-dashed border-zinc-300" />

        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between text-zinc-600">
            <span>Subtotal</span>
            <span>{rupiah(transaction.subtotal)}</span>
          </div>
          {transaction.discount > 0 ? (
            <div className="flex justify-between text-zinc-600">
              <span>Diskon</span>
              <span>-{rupiah(transaction.discount)}</span>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-zinc-200 pt-1.5 text-sm font-bold text-zinc-900">
            <span>Total</span>
            <span>{rupiah(transaction.total)}</span>
          </div>
          <div className="flex justify-between text-zinc-600">
            <span>Bayar</span>
            <span>{rupiah(transaction.paid)}</span>
          </div>
          <div className="flex justify-between text-zinc-600">
            <span>Kembalian</span>
            <span>{rupiah(transaction.change)}</span>
          </div>
        </div>

        <div className="my-4 border-t border-dashed border-zinc-300" />

        <p className="text-center text-xs text-zinc-500">
          Terima kasih telah berbelanja 🙏
        </p>
        <p className="mt-1 text-center text-[10px] text-zinc-400">
          Struk ini dibuat otomatis oleh WarungKu
        </p>
      </div>
    </div>
  );
}
