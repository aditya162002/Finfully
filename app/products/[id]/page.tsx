import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";

interface Props {
  params: { id: string };
}

const AVAILABILITY_STYLE: Record<string, { label: string; color: string }> = {
  in_stock:     { label: "In Stock",     color: "bg-green-100 text-green-700" },
  low_stock:    { label: "Low Stock",    color: "bg-amber-100 text-amber-700" },
  out_of_stock: { label: "Out of Stock", color: "bg-red-100 text-red-600"     },
};

export default async function ProductDetailPage({ params }: Props) {
  const id = parseInt(params.id, 10);

  if (isNaN(id)) notFound();

  const product = await db.product.findUnique({ where: { id } });
  if (!product) notFound();

  const availability = AVAILABILITY_STYLE[product.availability] ?? {
    label: product.availability,
    color: "bg-gray-100 text-gray-600",
  };

  const attrs = product.attributesJson as Record<string, string> | null;

  return (
    <div className="max-w-3xl mx-auto">
      {/* breadcrumb */}
      <nav className="text-xs text-gray-400 mb-6 flex items-center gap-1.5">
        <Link href="/" className="hover:text-indigo-500">home</Link>
        <span>/</span>
        <span className="text-gray-600">{product.name}</span>
      </nav>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 lg:p-8">
        {/* header */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="text-xs px-2.5 py-0.5 bg-indigo-50 text-indigo-600 rounded-full font-medium">
                {product.category}
              </span>
              <span className="text-xs px-2.5 py-0.5 bg-gray-100 text-gray-500 rounded-full">
                {product.subcategory}
              </span>
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${availability.color}`}>
                {availability.label}
              </span>
              {!product.isActive && (
                <span className="text-xs px-2.5 py-0.5 bg-gray-100 text-gray-400 rounded-full">
                  inactive
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold text-gray-900">{product.name}</h1>
            <p className="text-gray-500 mt-1">{product.brand} · SKU: {product.skuId}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-3xl font-bold text-gray-900">
              ₹{product.priceInr.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">per {product.unit}</p>
          </div>
        </div>

        {/* rating */}
        <div className="flex items-center gap-2 mb-6">
          <div className="flex">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className={i < Math.round(product.rating) ? "text-amber-400" : "text-gray-200"}>★</span>
            ))}
          </div>
          <span className="text-sm font-medium text-gray-700">{product.rating.toFixed(1)}</span>
          <span className="text-sm text-gray-400">({product.reviewCount} reviews)</span>
          <span className="text-sm text-gray-400">·</span>
          <span className="text-sm text-gray-400">{product.inventoryCount} in inventory</span>
        </div>

        {/* description */}
        <div className="mb-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-2">Description</h2>
          <p className="text-sm text-gray-600 leading-relaxed">{product.description}</p>
        </div>

        {/* attributes grid */}
        <div className="mb-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Details</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              ["Color",    product.color],
              ["Material", product.material],
              ["Room",     product.room],
              ["Style",    product.style],
              ["Status",   product.catalogStatus],
            ].map(([label, value]) => value && (
              <div key={label} className="bg-gray-50 rounded-lg px-3 py-2">
                <p className="text-xs text-gray-400">{label}</p>
                <p className="text-sm font-medium text-gray-700">{value}</p>
              </div>
            ))}
            {attrs && Object.entries(attrs)
              .filter(([k]) => !["color","material","room","style","unit"].includes(k))
              .map(([k, v]) => v && v !== "NA" && (
                <div key={k} className="bg-gray-50 rounded-lg px-3 py-2">
                  <p className="text-xs text-gray-400 capitalize">{k.replace(/_/g, " ")}</p>
                  <p className="text-sm font-medium text-gray-700">{v}</p>
                </div>
              ))
            }
          </div>
        </div>

        {/* back link */}
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-indigo-500 hover:text-indigo-700">
          ← back to search
        </Link>
      </div>
    </div>
  );
}
