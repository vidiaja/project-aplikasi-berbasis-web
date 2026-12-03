"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Save, TriangleAlert } from "lucide-react";
import { saveProduct, type ProductFormState } from "@/app/actions/products";

type Category = { id: string; name: string };

type Product = {
  id: string;
  name: string;
  sku: string;
  price: number;
  cost: number;
  stock: number;
  categoryId: string | null;
  isActive: boolean;
};

const initialState: ProductFormState = {};

export function ProductForm({
  categories,
  product,
}: {
  categories: Category[];
  product: Product | null;
}) {
  const [state, action, pending] = useActionState(saveProduct, initialState);

  return (
    <form key={product?.id ?? "new"} action={action} className="space-y-4">
      {product ? <input type="hidden" name="id" value={product.id} /> : null}

      <div>
        <label className="label" htmlFor="name">
          Nama produk
        </label>
        <input
          id="name"
          name="name"
          required
          defaultValue={product?.name ?? ""}
          placeholder="Contoh: Indomie Goreng"
          className="input"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="sku">
            SKU / Kode
          </label>
          <input
            id="sku"
            name="sku"
            required
            defaultValue={product?.sku ?? ""}
            placeholder="MKN-001"
            className="input font-mono uppercase"
          />
        </div>
        <div>
          <label className="label" htmlFor="categoryId">
            Kategori
          </label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={product?.categoryId ?? ""}
            className="input"
          >
            <option value="">Tanpa kategori</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="price">
            Harga jual (Rp)
          </label>
          <input
            id="price"
            name="price"
            type="number"
            min={0}
            step={100}
            required
            defaultValue={product?.price ?? ""}
            placeholder="3500"
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="cost">
            Harga modal (Rp)
          </label>
          <input
            id="cost"
            name="cost"
            type="number"
            min={0}
            step={100}
            defaultValue={product?.cost ?? 0}
            className="input"
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="stock">
          Stok
        </label>
        <input
          id="stock"
          name="stock"
          type="number"
          min={0}
          step={1}
          defaultValue={product?.stock ?? 0}
          className="input"
        />
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-zinc-200 px-3 py-2.5">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={product?.isActive ?? true}
          className="h-4 w-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
        />
        <span className="text-sm text-zinc-700">Produk aktif (tampil di kasir)</span>
      </label>

      {state.error ? (
        <p className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {state.error}
        </p>
      ) : null}

      <div className="flex items-center gap-2 pt-1">
        <button type="submit" disabled={pending} className="btn btn-primary flex-1">
          <Save className="h-4 w-4" />
          {pending ? "Menyimpan..." : product ? "Simpan perubahan" : "Tambah produk"}
        </button>
        {product ? (
          <Link href="/products" className="btn btn-secondary">
            Batal
          </Link>
        ) : null}
      </div>
    </form>
  );
}
