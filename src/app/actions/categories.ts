"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export type CategoryFormState = { error?: string };

export async function saveCategory(
  _previous: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();

  if (name.length < 2) {
    return { error: "Nama kategori minimal 2 karakter." };
  }

  try {
    if (id) {
      await prisma.category.update({ where: { id }, data: { name } });
    } else {
      await prisma.category.create({ data: { name } });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: `Kategori "${name}" sudah ada.` };
    }
    return { error: "Gagal menyimpan kategori. Coba lagi." };
  }

  revalidatePath("/categories");
  revalidatePath("/products");
  redirect(`/categories?saved=${id ? "updated" : "created"}`);
}

export async function deleteCategory(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await prisma.category.delete({ where: { id } });

  revalidatePath("/categories");
  revalidatePath("/products");
  redirect("/categories?deleted=1");
}
