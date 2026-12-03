import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PosClient } from "./pos-client";

export default async function PosPage() {
  await requireUser();

  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    include: { category: true },
  });

  return (
    <PosClient
      products={products.map((product) => ({
        id: product.id,
        name: product.name,
        sku: product.sku,
        price: product.price,
        stock: product.stock,
        category: product.category?.name ?? null,
      }))}
    />
  );
}
