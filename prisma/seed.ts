import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

type SeedProduct = {
  name: string;
  sku: string;
  price: number;
  cost: number;
  stock: number;
  category: string;
};

const categories = ["Makanan", "Minuman", "Sembako", "Rokok", "Lainnya"];

const products: SeedProduct[] = [
  // Makanan
  { name: "Indomie Goreng", sku: "MKN-001", price: 3500, cost: 2800, stock: 60, category: "Makanan" },
  { name: "Roti Tawar Sari Roti", sku: "MKN-002", price: 15000, cost: 12500, stock: 12, category: "Makanan" },
  { name: "Biskuit Roma Kelapa", sku: "MKN-003", price: 9000, cost: 7500, stock: 20, category: "Makanan" },
  { name: "Chitato Sapi Panggang", sku: "MKN-004", price: 12000, cost: 10000, stock: 15, category: "Makanan" },
  { name: "Nasi Bungkus", sku: "MKN-005", price: 12000, cost: 9000, stock: 10, category: "Makanan" },
  // Minuman
  { name: "Aqua 600ml", sku: "MNM-001", price: 4000, cost: 3000, stock: 48, category: "Minuman" },
  { name: "Teh Botol Sosro", sku: "MNM-002", price: 5000, cost: 4000, stock: 36, category: "Minuman" },
  { name: "Coca Cola 350ml", sku: "MNM-003", price: 6000, cost: 4800, stock: 24, category: "Minuman" },
  { name: "Kopi Kapal Api Sachet", sku: "MNM-004", price: 2500, cost: 1900, stock: 80, category: "Minuman" },
  { name: "Susu Ultra 250ml", sku: "MNM-005", price: 6500, cost: 5200, stock: 18, category: "Minuman" },
  // Sembako
  { name: "Beras Premium 5kg", sku: "SMB-001", price: 70000, cost: 62000, stock: 10, category: "Sembako" },
  { name: "Gula Pasir 1kg", sku: "SMB-002", price: 17000, cost: 14500, stock: 16, category: "Sembako" },
  { name: "Minyak Goreng 1L", sku: "SMB-003", price: 18000, cost: 15500, stock: 14, category: "Sembako" },
  { name: "Telur Ayam 1kg", sku: "SMB-004", price: 28000, cost: 24000, stock: 9, category: "Sembako" },
  { name: "Garam Dapur 500g", sku: "SMB-005", price: 5000, cost: 3500, stock: 25, category: "Sembako" },
  // Rokok
  { name: "Sampoerna Mild", sku: "RKK-001", price: 30000, cost: 27500, stock: 20, category: "Rokok" },
  { name: "Gudang Garam Surya", sku: "RKK-002", price: 32000, cost: 29500, stock: 18, category: "Rokok" },
  // Lainnya
  { name: "Sabun Lifebuoy", sku: "LN-001", price: 4500, cost: 3500, stock: 30, category: "Lainnya" },
  { name: "Shampo Sachet", sku: "LN-002", price: 1500, cost: 1000, stock: 100, category: "Lainnya" },
  { name: "Pasta Gigi 190g", sku: "LN-003", price: 12000, cost: 9800, stock: 14, category: "Lainnya" },
];

function dateCode(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

async function main() {
  console.log("Seeding database WarungKu...");

  const adminPassword = await bcrypt.hash("admin123", 10);
  const kasirPassword = await bcrypt.hash("kasir123", 10);

  await prisma.user.upsert({
    where: { email: "admin@warungku.id" },
    update: { name: "Vidie", passwordHash: adminPassword, role: "ADMIN" },
    create: {
      name: "Vidie",
      email: "admin@warungku.id",
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  });

  await prisma.user.upsert({
    where: { email: "kasir@warungku.id" },
    update: { name: "Kasir WarungKu", passwordHash: kasirPassword, role: "KASIR" },
    create: {
      name: "Kasir WarungKu",
      email: "kasir@warungku.id",
      passwordHash: kasirPassword,
      role: "KASIR",
    },
  });

  const categoryMap = new Map<string, string>();
  for (const name of categories) {
    const category = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    categoryMap.set(name, category.id);
  }

  for (const product of products) {
    await prisma.product.upsert({
      where: { sku: product.sku },
      update: {
        name: product.name,
        price: product.price,
        cost: product.cost,
        categoryId: categoryMap.get(product.category) ?? null,
      },
      create: {
        name: product.name,
        sku: product.sku,
        price: product.price,
        cost: product.cost,
        stock: product.stock,
        categoryId: categoryMap.get(product.category) ?? null,
      },
    });
  }

  // Transaksi contoh 7 hari terakhir supaya dashboard & grafik tidak kosong.
  const existing = await prisma.transaction.count();
  if (existing === 0) {
    const admin = await prisma.user.findUnique({ where: { email: "admin@warungku.id" } });
    const allProducts = await prisma.product.findMany({ orderBy: { sku: "asc" } });
    if (admin && allProducts.length > 0) {
      for (let daysAgo = 6; daysAgo >= 0; daysAgo -= 1) {
        const createdAt = new Date();
        createdAt.setDate(createdAt.getDate() - daysAgo);
        createdAt.setHours(9 + ((daysAgo * 2) % 6), 15, 0, 0);

        const txCount = 1 + (daysAgo % 3); // 1-3 transaksi per hari

        for (let index = 0; index < txCount; index += 1) {
          const itemCount = 2 + ((daysAgo + index) % 3);
          const picked = Array.from({ length: itemCount }, (_, itemIndex) => {
            const offset = (daysAgo * 5 + index * 3 + itemIndex * 7) % allProducts.length;
            return allProducts[offset];
          });

          const lines = picked.map((product, itemIndex) => {
            const qty = 1 + ((daysAgo + index + itemIndex) % 3);
            return {
              product,
              qty,
              price: product.price,
              subtotal: product.price * qty,
            };
          });

          const subtotal = lines.reduce((sum, line) => sum + line.subtotal, 0);
          const paid = Math.ceil(subtotal / 5000) * 5000;

          await prisma.$transaction(async (tx) => {
            await tx.transaction.create({
              data: {
                invoiceNo: `INV-${dateCode(createdAt)}-${String(index + 1).padStart(4, "0")}`,
                userId: admin.id,
                subtotal,
                discount: 0,
                total: subtotal,
                paid,
                change: paid - subtotal,
                createdAt,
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
          });
        }
      }
    }
  }

  console.log("Selesai.");
  console.log("Login admin : admin@warungku.id / admin123");
  console.log("Login kasir : kasir@warungku.id / kasir123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
