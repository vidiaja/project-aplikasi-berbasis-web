import Link from "next/link";
import { Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { deleteProduct } from "@/app/actions/products";
import { angka, rupiah } from "@/lib/format";
import { ProductForm } from "./product-form";
import { ConfirmSubmit } from "@/components/confirm-submit";

type ProductsPageProps = {
  searchParams: Promise<{
    q?: string;
    edit?: string;
    saved?: string;
    deleted?: string;
  }>;
};

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const session = await requireUser();
  const { q, edit, saved, deleted } = await searchParams;
  const query = (q ?? "").trim();
  const isAdmin = session.role === "ADMIN";

  const [categories, products, editing] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findMany({
      where: query
        ? { OR: [{ name: { contains: query } }, { sku: { contains: query } }] }
        : {},
      orderBy: { name: "asc" },
      include: { category: true },
    }),
    edit && isAdmin ? prisma.product.findUnique({ where: { id: edit } }) : Promise.resolve(null),
  ]);

  const banner =
    saved === "created"
      ? { tone: "emerald", text: "Produk baru berhasil ditambahkan." }
      : saved === "updated"
        ? { tone: "emerald", text: "Perubahan produk berhasil disimpan." }
        : deleted
          ? { tone: "amber", text: "Produk telah dihapus atau dinonaktifkan." }
          : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Produk</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {angka(products.length)} produk{query ? ` cocok dengan "${query}"` : " terdaftar"}.
          </p>
        </div>

        <form className="flex w-full gap-2 sm:w-auto" action="/products">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Cari nama atau SKU..."
              className="input pl-9"
            />
          </div>
          <button type="submit" className="btn btn-secondary">
            Cari
          </button>
        </form>
      </div>

      {banner ? (
        <p
          className={`rounded-xl px-4 py-3 text-sm ${
            banner.tone === "emerald"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-amber-50 text-amber-700"
          }`}
        >
          {banner.text}
        </p>
      ) : null}

      <div className={`grid gap-6 ${isAdmin ? "xl:grid-cols-[380px_1fr]" : ""}`}>
        {isAdmin ? (
          <div className="card h-max p-5">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                {editing ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </span>
              <div>
                <h2 className="text-sm font-semibold text-zinc-900">
                  {editing ? "Edit produk" : "Tambah produk"}
                </h2>
                <p className="text-xs text-zinc-500">
                  {editing ? `Mengubah ${editing.name}` : "Isi data produk baru"}
                </p>
              </div>
            </div>
            <ProductForm
              categories={categories}
              product={
                editing
                  ? {
                      id: editing.id,
                      name: editing.name,
                      sku: editing.sku,
                      price: editing.price,
                      cost: editing.cost,
                      stock: editing.stock,
                      categoryId: editing.categoryId,
                      isActive: editing.isActive,
                    }
                  : null
              }
            />
          </div>
        ) : null}

        <div className="card overflow-hidden">
          {products.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
                <Package className="h-6 w-6" />
              </span>
              <p className="mt-4 text-sm font-semibold text-zinc-900">Belum ada produk</p>
              <p className="mt-1 max-w-sm text-sm text-zinc-500">
                {query
                  ? "Tidak ada produk yang cocok. Coba kata kunci lain."
                  : "Tambahkan produk pertama lewat formulir di samping."}
              </p>
              {query ? (
                <Link href="/products" className="btn btn-secondary mt-4">
                  Reset pencarian
                </Link>
              ) : null}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px]">
                <thead className="bg-zinc-50/80">
                  <tr>
                    <th className="th">Produk</th>
                    <th className="th">Kategori</th>
                    <th className="th text-right">Harga jual</th>
                    <th className="th text-right">Stok</th>
                    <th className="th">Status</th>
                    {isAdmin ? <th className="th text-right">Aksi</th> : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-zinc-50/60">
                      <td className="td">
                        <p className="font-semibold text-zinc-900">{product.name}</p>
                        <p className="font-mono text-xs text-zinc-500">{product.sku}</p>
                      </td>
                      <td className="td">{product.category?.name ?? "—"}</td>
                      <td className="td text-right font-medium text-zinc-900">
                        {rupiah(product.price)}
                      </td>
                      <td className="td text-right">
                        <span
                          className={`badge ${
                            product.stock === 0
                              ? "bg-red-50 text-red-700"
                              : product.stock <= 5
                                ? "bg-amber-50 text-amber-700"
                                : "bg-zinc-100 text-zinc-600"
                          }`}
                        >
                          {product.stock}
                        </span>
                      </td>
                      <td className="td">
                        <span
                          className={`badge ${
                            product.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-zinc-100 text-zinc-500"
                          }`}
                        >
                          {product.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      {isAdmin ? (
                        <td className="td">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              href={`/products?edit=${product.id}${
                                query ? `&q=${encodeURIComponent(query)}` : ""
                              }`}
                              className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-emerald-700"
                              aria-label={`Edit ${product.name}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                            <form action={deleteProduct} className="inline">
                              <input type="hidden" name="id" value={product.id} />
                              <ConfirmSubmit
                                message={`Hapus produk "${product.name}"? Produk yang sudah punya riwayat transaksi akan dinonaktifkan.`}
                                className="rounded-lg p-2 text-zinc-500 transition hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </ConfirmSubmit>
                            </form>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
