"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { createTransaction } from "@/app/actions/transactions";
import { rupiah } from "@/lib/format";

type Product = {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  category: string | null;
};

type CartLine = { product: Product; qty: number };

export function PosClient({ products }: { products: Product[] }) {
  const router = useRouter();
  const [cart, setCart] = useState<CartLine[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua");
  const [discount, setDiscount] = useState("0");
  const [paid, setPaid] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const cartRef = useRef<HTMLElement | null>(null);

  function scrollToCart() {
    cartRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(products.map((product) => product.category).filter((value): value is string => Boolean(value))),
    );
    return ["Semua", ...unique];
  }, [products]);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return products.filter((product) => {
      const matchCategory = category === "Semua" || product.category === category;
      const matchKeyword =
        !keyword ||
        product.name.toLowerCase().includes(keyword) ||
        product.sku.toLowerCase().includes(keyword);
      return matchCategory && matchKeyword;
    });
  }, [products, query, category]);

  const subtotal = cart.reduce((sum, line) => sum + line.product.price * line.qty, 0);
  const discountValue = Math.min(Math.max(0, Math.trunc(Number(discount) || 0)), subtotal);
  const total = subtotal - discountValue;
  const paidValue = Math.max(0, Math.trunc(Number(paid) || 0));
  const change = paidValue - total;
  const itemCount = cart.reduce((sum, line) => sum + line.qty, 0);

  const qtyInCart = (productId: string) =>
    cart.find((line) => line.product.id === productId)?.qty ?? 0;

  function addToCart(product: Product) {
    setError(null);
    const current = qtyInCart(product.id);
    if (current + 1 > product.stock) {
      setError(`Stok ${product.name} hanya ${product.stock}.`);
      return;
    }
    setCart((previous) => {
      const existing = previous.find((line) => line.product.id === product.id);
      if (existing) {
        return previous.map((line) =>
          line.product.id === product.id ? { ...line, qty: line.qty + 1 } : line,
        );
      }
      return [...previous, { product, qty: 1 }];
    });
  }

  function setQty(productId: string, qty: number) {
    setError(null);
    setCart((previous) =>
      previous
        .map((line) => {
          if (line.product.id !== productId) return line;
          const next = Math.min(Math.max(0, qty), line.product.stock);
          return { ...line, qty: next };
        })
        .filter((line) => line.qty > 0),
    );
  }

  function clearCart() {
    setCart([]);
    setDiscount("0");
    setPaid("");
    setError(null);
  }

  function handleCheckout() {
    setError(null);

    if (cart.length === 0) {
      setError("Keranjang masih kosong.");
      return;
    }
    if (paidValue < total) {
      setError("Uang yang dibayar masih kurang.");
      return;
    }

    startTransition(async () => {
      const result = await createTransaction({
        items: cart.map((line) => ({ productId: line.product.id, qty: line.qty })),
        discount: discountValue,
        paid: paidValue,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setCart([]);
      setDiscount("0");
      setPaid("");
      router.push(`/transactions/${result.id}`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5 pb-24 xl:pb-0">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Kasir</h1>
        <p className="text-sm text-zinc-500">
          Pilih produk, atur jumlah, lalu proses pembayaran.
        </p>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari nama produk atau SKU..."
                className="input pl-9"
              />
            </div>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="input sm:w-44"
            >
              {categories.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="card px-6 py-14 text-center">
              <p className="text-sm font-semibold text-zinc-900">Produk tidak ditemukan</p>
              <p className="mt-1 text-sm text-zinc-500">
                Coba ubah kata kunci atau pilih kategori lain.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
              {filtered.map((product) => {
                const inCart = qtyInCart(product.id);
                const soldOut = product.stock === 0;
                const maxed = inCart >= product.stock;

                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={soldOut}
                    onClick={() => addToCart(product)}
                    className={`group flex flex-col justify-between rounded-2xl border bg-white p-3.5 text-left shadow-sm transition ${
                      soldOut
                        ? "cursor-not-allowed border-zinc-200 opacity-60"
                        : "border-zinc-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
                    }`}
                  >
                    <div>
                      <p className="line-clamp-2 text-sm font-semibold leading-snug text-zinc-900">
                        {product.name}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-zinc-400">{product.sku}</p>
                    </div>
                    <div className="mt-3">
                      <p className="text-sm font-bold text-emerald-700">{rupiah(product.price)}</p>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span
                          className={`text-[11px] font-medium ${
                            soldOut ? "text-red-600" : maxed ? "text-amber-600" : "text-zinc-500"
                          }`}
                        >
                          {soldOut ? "Stok habis" : maxed ? "Maks. di keranjang" : `Stok ${product.stock}`}
                        </span>
                        {inCart > 0 ? (
                          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                            {inCart}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <aside
          ref={cartRef}
          id="keranjang"
          className="card flex max-h-[calc(100vh-3rem)] scroll-mt-20 flex-col overflow-hidden xl:sticky xl:top-6"
        >
          <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3.5">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-4.5 w-4.5 text-emerald-600" />
              <h2 className="text-sm font-semibold text-zinc-900">Keranjang</h2>
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-600">
                {itemCount} item
              </span>
            </div>
            {cart.length > 0 ? (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-semibold text-red-600 hover:underline"
              >
                Kosongkan
              </button>
            ) : null}
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3">
            {cart.length === 0 ? (
              <div className="flex h-40 flex-col items-center justify-center text-center">
                <ShoppingCart className="h-8 w-8 text-zinc-300" />
                <p className="mt-3 text-sm font-medium text-zinc-600">Belum ada item</p>
                <p className="mt-1 text-xs text-zinc-400">
                  Klik produk di sebelah kiri untuk menambah.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {cart.map((line) => (
                  <li
                    key={line.product.id}
                    className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-zinc-900">
                          {line.product.name}
                        </p>
                        <p className="text-xs text-zinc-500">{rupiah(line.product.price)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setQty(line.product.id, 0)}
                        className="rounded-md p-1 text-zinc-400 transition hover:bg-red-50 hover:text-red-600"
                        aria-label={`Hapus ${line.product.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setQty(line.product.id, line.qty - 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100"
                          aria-label="Kurangi jumlah"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-semibold text-zinc-900">
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          disabled={line.qty >= line.product.stock}
                          onClick={() => setQty(line.product.id, line.qty + 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 disabled:opacity-40"
                          aria-label="Tambah jumlah"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-zinc-900">
                        {rupiah(line.product.price * line.qty)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-zinc-100 px-4 py-3.5">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="font-semibold text-zinc-900">{rupiah(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-zinc-600">
                <label htmlFor="discount">Diskon (Rp)</label>
                <input
                  id="discount"
                  type="number"
                  min={0}
                  step={500}
                  value={discount}
                  onChange={(event) => setDiscount(event.target.value)}
                  className="w-28 rounded-lg border border-zinc-300 px-2 py-1 text-right text-sm outline-none focus:border-emerald-500"
                />
              </div>
              <div className="flex items-center justify-between border-t border-dashed border-zinc-200 pt-2 text-base">
                <span className="font-semibold text-zinc-900">Total</span>
                <span className="font-bold text-emerald-700">{rupiah(total)}</span>
              </div>
            </div>

            <div className="mt-3">
              <label className="label" htmlFor="paid">
                Uang diterima
              </label>
              <div className="relative">
                <Banknote className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  id="paid"
                  type="number"
                  min={0}
                  step={500}
                  inputMode="numeric"
                  value={paid}
                  onChange={(event) => setPaid(event.target.value)}
                  placeholder="0"
                  className="input pl-9 text-right font-semibold"
                />
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaid(String(total))}
                  disabled={total <= 0}
                  className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
                >
                  Uang pas
                </button>
                {[50000, 100000].map((nominal) => (
                  <button
                    key={nominal}
                    type="button"
                    onClick={() => setPaid(String(nominal))}
                    className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
                  >
                    {new Intl.NumberFormat("id-ID").format(nominal)}
                  </button>
                ))}
              </div>

              <div
                className={`mt-3 flex items-center justify-between rounded-xl px-3 py-2 text-sm ${
                  change < 0 ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
                }`}
              >
                <span className="font-medium">{change < 0 ? "Kurang" : "Kembalian"}</span>
                <span className="font-bold">{rupiah(Math.abs(change))}</span>
              </div>
            </div>

            {error ? (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {error}
              </p>
            ) : null}

            <button
              type="button"
              onClick={handleCheckout}
              disabled={pending || cart.length === 0}
              className="btn btn-primary mt-3 w-full py-2.5"
            >
              {pending ? "Menyimpan..." : "Proses pembayaran"}
            </button>
          </div>
        </aside>
      </div>

      {cart.length > 0 ? (
        <div className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.25)] backdrop-blur xl:hidden">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-zinc-500">
                {itemCount} item di keranjang
              </p>
              <p className="text-base font-bold text-emerald-700">{rupiah(total)}</p>
            </div>
            <button
              type="button"
              onClick={scrollToCart}
              className="btn btn-primary shrink-0 py-2.5"
            >
              <ShoppingCart className="h-4 w-4" />
              Lihat keranjang
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
