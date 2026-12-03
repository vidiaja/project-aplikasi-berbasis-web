"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Save, TriangleAlert } from "lucide-react";
import { saveCategory, type CategoryFormState } from "@/app/actions/categories";

const initialState: CategoryFormState = {};

export function CategoryForm({
  category,
}: {
  category: { id: string; name: string } | null;
}) {
  const [state, action, pending] = useActionState(saveCategory, initialState);

  return (
    <form key={category?.id ?? "new"} action={action} className="space-y-4">
      {category ? <input type="hidden" name="id" value={category.id} /> : null}

      <div>
        <label className="label" htmlFor="name">
          Nama kategori
        </label>
        <input
          id="name"
          name="name"
          required
          defaultValue={category?.name ?? ""}
          placeholder="Contoh: Minuman"
          className="input"
        />
      </div>

      {state.error ? (
        <p className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {state.error}
        </p>
      ) : null}

      <div className="flex items-center gap-2">
        <button type="submit" disabled={pending} className="btn btn-primary flex-1">
          <Save className="h-4 w-4" />
          {pending ? "Menyimpan..." : category ? "Simpan perubahan" : "Tambah kategori"}
        </button>
        {category ? (
          <Link href="/categories" className="btn btn-secondary">
            Batal
          </Link>
        ) : null}
      </div>
    </form>
  );
}
