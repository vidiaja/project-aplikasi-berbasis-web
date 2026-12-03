import Link from "next/link";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { deleteCategory } from "@/app/actions/categories";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { CategoryForm } from "./category-form";

type CategoriesPageProps = {
  searchParams: Promise<{ edit?: string; saved?: string; deleted?: string }>;
};

export default async function CategoriesPage({ searchParams }: CategoriesPageProps) {
  await requireAdmin();
  const { edit, saved, deleted } = await searchParams;

  const [categories, editing] = await Promise.all([
    prisma.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true } } },
    }),
    edit ? prisma.category.findUnique({ where: { id: edit } }) : Promise.resolve(null),
  ]);

  const banner =
    saved === "created"
      ? { tone: "emerald", text: "Kategori baru berhasil ditambahkan." }
      : saved === "updated"
        ? { tone: "emerald", text: "Perubahan kategori berhasil disimpan." }
        : deleted
          ? { tone: "amber", text: "Kategori dihapus. Produk di dalamnya menjadi tanpa kategori." }
          : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Kategori</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Kelompokkan produk agar lebih mudah dicari di halaman kasir.
        </p>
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

      <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
        <div className="card h-max p-5">
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              {editing ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            </span>
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">
                {editing ? "Edit kategori" : "Tambah kategori"}
              </h2>
              <p className="text-xs text-zinc-500">
                {editing ? `Mengubah ${editing.name}` : "Buat kelompok produk baru"}
              </p>
            </div>
          </div>
          <CategoryForm category={editing ? { id: editing.id, name: editing.name } : null} />
        </div>

        <div className="card overflow-hidden">
          {categories.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
                <Tags className="h-6 w-6" />
              </span>
              <p className="mt-4 text-sm font-semibold text-zinc-900">Belum ada kategori</p>
              <p className="mt-1 text-sm text-zinc-500">
                Tambahkan kategori pertama lewat formulir di samping.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px]">
                <thead className="bg-zinc-50/80">
                  <tr>
                    <th className="th">Nama</th>
                    <th className="th text-right">Jumlah produk</th>
                    <th className="th text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {categories.map((category) => (
                    <tr key={category.id} className="hover:bg-zinc-50/60">
                      <td className="td font-semibold text-zinc-900">{category.name}</td>
                      <td className="td text-right">{category._count.products} produk</td>
                      <td className="td">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/categories?edit=${category.id}`}
                            className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-emerald-700"
                            aria-label={`Edit ${category.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
                          <form action={deleteCategory} className="inline">
                            <input type="hidden" name="id" value={category.id} />
                            <ConfirmSubmit
                              message={`Hapus kategori "${category.name}"? Produk di dalamnya tidak terhapus, hanya menjadi tanpa kategori.`}
                              className="rounded-lg p-2 text-zinc-500 transition hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </ConfirmSubmit>
                          </form>
                        </div>
                      </td>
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
