import { redirect } from "next/navigation";
import { Store, ShieldCheck, ReceiptText, BarChart3 } from "lucide-react";
import { getSession } from "@/lib/auth";
import { LoginForm } from "./login-form";

const features = [
  {
    icon: ReceiptText,
    title: "Kasir cepat",
    description: "Cari produk, masukkan keranjang, cetak struk dalam hitungan detik.",
  },
  {
    icon: BarChart3,
    title: "Laporan otomatis",
    description: "Pendapatan harian, produk terlaris, dan export CSV untuk arsip.",
  },
  {
    icon: ShieldCheck,
    title: "Akses berjenjang",
    description: "Admin mengelola data, kasir fokus melayani transaksi.",
  },
];

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-emerald-800 p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #34d399 0, transparent 45%), radial-gradient(circle at 80% 70%, #fbbf24 0, transparent 40%)",
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
              <Store className="h-6 w-6" />
            </span>
            <div>
              <p className="text-lg font-bold tracking-tight">WarungKu</p>
              <p className="text-xs text-emerald-100/80">Point of Sale &amp; Laporan</p>
            </div>
          </div>

          <h1 className="mt-16 max-w-md text-4xl font-bold leading-tight tracking-tight">
            Kelola warung lebih rapi, tanpa buku catatan.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-emerald-50/80">
            Satu aplikasi untuk mencatat penjualan, memantau stok, dan melihat performa
            warung setiap hari.
          </p>

          <ul className="mt-12 space-y-6">
            {features.map((feature) => (
              <li key={feature.title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
                  <feature.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold">{feature.title}</p>
                  <p className="mt-1 max-w-sm text-xs leading-relaxed text-emerald-50/70">
                    {feature.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-emerald-100/60">
          
        </p>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white">
              <Store className="h-6 w-6" />
            </span>
            <div>
              <p className="text-lg font-bold tracking-tight text-zinc-900">WarungKu</p>
              <p className="text-xs text-zinc-500">Point of Sale &amp; Laporan</p>
            </div>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Masuk ke aplikasi</h2>
          <p className="mt-2 text-sm text-zinc-500">
            Gunakan akun yang sudah terdaftar untuk melanjutkan.
          </p>

          <LoginForm />

          {/* <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Akun demo
            </p>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-zinc-600">
                  <span className="font-semibold text-zinc-900">Admin</span> · admin@warungku.id
                </span>
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-xs text-zinc-600">
                  admin123
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-zinc-600">
                  <span className="font-semibold text-zinc-900">Kasir</span> · kasir@warungku.id
                </span>
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-xs text-zinc-600">
                  kasir123
                </span>
              </div>
            </div>
          </div> */}
        </div>
      </div>
    </div>
  );
}
