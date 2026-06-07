import Link from "next/link";
import type { ProductSummary } from "@/lib/types";

interface Props {
  product: ProductSummary;
}

// maps availability value to a readable label and color
const AVAILABILITY_STYLE: Record<string, { label: string; color: string }> = {
  in_stock:     { label: "In Stock",    color: "bg-green-100 text-green-700"  },
  low_stock:    { label: "Low Stock",   color: "bg-amber-100 text-amber-700"  },
  out_of_stock: { label: "Out of Stock", color: "bg-red-100 text-red-600"     },
};

function StarRating({ rating }: { rating: number }) {
  const filled = Math.round(rating);
  return (
    <div className="flex items-center gap-1">
      <div className="flex">
        {Array.from({ length: 5 }).map((_, i) => (
          <span key={i} className={i < filled ? "text-amber-400" : "text-gray-200"}>★</span>
        ))}
      </div>
      <span className="text-xs text-gray-500">{rating.toFixed(1)}</span>
    </div>
  );
}

export default function ProductCard({ product }: Props) {
  const availability = AVAILABILITY_STYLE[product.availability] ?? { label: product.availability, color: "bg-gray-100 text-gray-600" };

  return (
    <Link href={`/products/${product.id}`} className="group">
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 h-full flex flex-col gap-2 hover:shadow-md hover:border-indigo-200 transition-all">
        {/* badges row */}
        <div className="flex items-start justify-between gap-1 flex-wrap">
          <span className="text-xs px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-full font-medium">
            {product.category}
          </span>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${availability.color}`}>
            {availability.label}
          </span>
        </div>

        {/* name */}
        <h3 className="text-sm font-semibold text-gray-800 group-hover:text-indigo-600 transition-colors leading-snug line-clamp-2">
          {product.name}
        </h3>

        {/* brand + color */}
        <p className="text-xs text-gray-500">
          {product.brand} · {product.color}
        </p>

        {/* description snippet */}
        <p className="text-xs text-gray-400 line-clamp-2 flex-1">
          {product.description}
        </p>

        {/* rating */}
        <StarRating rating={product.rating} />

        {/* price */}
        <p className="text-base font-bold text-gray-900 mt-auto">
          ₹{product.priceInr.toLocaleString("en-IN")}
        </p>
      </div>
    </Link>
  );
}
