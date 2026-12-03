import Store from "../../components/Store";
import { notFound } from "next/navigation";
import { pages } from "../../../../packages/domain/seed";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  return {
    title: slug?.length
      ? slug.join(" · ").replaceAll("-", " ")
      : "Ruang Anda, cara Anda.",
    robots: { index: false, follow: false },
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const route = slug?.[0] || "home";
  if (
    ![
      "home",
      "custom-order",
      "pesanan-custom",
      "cara-pesan",
      "katalog",
      "produk",
      "wishlist",
      "keranjang",
      "checkout",
      "pesanan",
      "akun",
      "admin",
      "bantuan",
      "pro",
      ...Object.keys(pages),
    ].includes(route)
  )
    notFound();
  let products = [];
  let initialData = null;
  let apiError = false;
  try {
    const r = await fetch("http://127.0.0.1:4000/v1/catalog?limit=12", {
      cache: "no-store",
    });
    if (!r.ok) throw new Error();
    products = (await r.json()).items;
    if (route === "produk" || Object.keys(pages).includes(route)) {
      const detail = await fetch(
        "http://127.0.0.1:4000/v1/" +
          (route === "produk" ? "products/" + slug?.[1] : "pages/" + route),
        { cache: "no-store" },
      );
      if (detail.ok) initialData = await detail.json();
    }
  } catch {
    apiError = true;
  }
  return (
    <Store
      key={slug?.join("/") || "home"}
      path={slug || []}
      initialProducts={products}
      initialData={initialData}
      apiError={apiError}
    />
  );
}
