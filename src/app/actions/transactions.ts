"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { invoiceDateCode, startOfDay } from "@/lib/format";

export type CartItemInput = { productId: string; qty: number };

export type CreateTransactionInput = {
  items: CartItemInput[];
  discount: number;
  paid: number;
};

export type CreateTransactionResult =
  | { ok: true; id: string; invoiceNo: string }
  | { ok: false; error: string };

export async function createTransaction(
  input: CreateTransactionInput,
): Promise<CreateTransactionResult> {
  const session = await requireUser();

  if (!Array.isArray(input?.items) || input.items.length === 0) {
    return { ok: false, error: "Keranjang masih kosong." };
  }

  const discount = Math.max(0, Math.trunc(Number(input.discount) || 0));
  const paid = Math.max(0, Math.trunc(Number(input.paid) || 0));

  // Gabungkan produk yang sama agar pengecekan stok akurat.
  const qtyByProduct = new Map<string, number>();
  for (const item of input.items) {
    const qty = Math.trunc(Number(item?.qty));
    if (!item?.productId || !Number.isFinite(qty) || qty <= 0) {
      return { ok: false, error: "Data keranjang tidak valid." };
    }
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + qty);
  }

  if (qtyByProduct.size > 100) {
    return { ok: false, error: "Terlalu banyak jenis produk dalam satu transaksi." };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const ids = [...qtyByProduct.keys()];
      const products = await tx.product.findMany({
        where: { id: { in: ids }, isActive: true },
      });
      const productMap = new Map(products.map((product) => [product.id, product]));

      let subtotal = 0;
      const lines = ids.map((productId) => {
        const product = productMap.get(productId);
        if (!product) {
          throw new Error("Ada produk yang tidak ditemukan atau sudah nonaktif.");
        }

        const qty = qtyByProduct.get(productId) ?? 0;
        if (product.stock < qty) {
          throw new Error(
            `Stok ${product.name} tidak cukup. Sisa ${product.stock}, diminta ${qty}.`,
          );
        }

        const lineSubtotal = product.price * qty;
        subtotal += lineSubtotal;

        return { product, qty, price: product.price, subtotal: lineSubtotal };
      });

      const appliedDiscount = Math.min(discount, subtotal);
      const total = subtotal - appliedDiscount;

      if (paid < total) {
        throw new Error("Uang yang dibayar kurang dari total belanja.");
      }

      const now = new Date();
      const dayStart = startOfDay(now);
      const todayCount = await tx.transaction.count({
        where: { createdAt: { gte: dayStart } },
      });
      const invoiceNo = `INV-${invoiceDateCode(now)}-${String(todayCount + 1).padStart(4, "0")}`;

      const transaction = await tx.transaction.create({
        data: {
          invoiceNo,
          userId: session.id,
          subtotal,
          discount: appliedDiscount,
          total,
          paid,
          change: paid - total,
          items: {
            create: lines.map((line) => ({
              productId: line.product.id,
              name: line.product.name,
              price: line.price,
              qty: line.qty,
              subtotal: line.subtotal,
            })),
          },
        },
      });

      for (const line of lines) {
        await tx.product.update({
          where: { id: line.product.id },
          data: { stock: { decrement: line.qty } },
        });
      }

      return transaction;
    });

    revalidatePath("/dashboard");
    revalidatePath("/pos");
    revalidatePath("/products");
    revalidatePath("/transactions");
    revalidatePath("/reports");

    return { ok: true, id: result.id, invoiceNo: result.invoiceNo };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Gagal menyimpan transaksi.",
    };
  }
}
