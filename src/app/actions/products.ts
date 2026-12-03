"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export type ProductFormState = { error?: string };

function toInt(value: FormDataEntryValue | null, fallback = 0): number {
  const parsed = Number(String(value ?? "").replace(/[^\d-]/g, ""));
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
}

export async function saveProduct(
  _previous: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const sku = String(formData.get("sku") ?? "").trim().toUpperCase();
  const price = toInt(formData.get("price"));
  const cost = toInt(formData.get("cost"));
  const stock = toInt(formData.get("stock"));
  const categoryId = String(formData.get("categoryId") ?? "").trim() || null;
  const isActive = formData.get("isActive") === "on";

  if (name.length < 2) return { error: "Nama produk minimal 2 karakter." };
  if (!sku) return { error: "SKU wajib diisi." };
  if (price <= 0) return { error: "Harga jual harus lebih dari 0." };
  if (cost < 0) return { error: "Harga modal tidak boleh negatif." };
  if (stock < 0) return { error: "Stok tidak boleh negatif." };

  const data = { name, sku, price, cost, stock, isActive, categoryId };

  try {
    if (id) {
      await prisma.product.update({ where: { id }, data });
    } else {
      await prisma.product.create({ data });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: `SKU "${sku}" sudah dipakai produk lain.` };
    }
    return { error: "Gagal menyimpan produk. Coba lagi." };
  }

  revalidatePath("/products");
  revalidatePath("/categories");
  revalidatePath("/pos");
  revalidatePath("/dashboard");
  redirect(`/products?saved=${id ? "updated" : "created"}`);
}

export async function deleteProduct(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const usedInTransactions = await prisma.transactionItem.count({ where: { productId: id } });

  if (usedInTransactions > 0) {
    // Produk sudah pernah terjual: jangan hapus riwayat, cukup nonaktifkan.
    await prisma.product.update({ where: { id }, data: { isActive: false } });
  } else {
    await prisma.product.delete({ where: { id } });
  }

  revalidatePath("/products");
  revalidatePath("/categories");
  revalidatePath("/pos");
  revalidatePath("/dashboard");
  redirect("/products?deleted=1");
}
