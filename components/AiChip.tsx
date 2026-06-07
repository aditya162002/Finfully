import type { AiInterpretation } from "@/lib/types";

interface Props {
  interpretation: AiInterpretation;
}

// shows the user what the ai understood from their natural language query
// this builds trust and helps them understand why they got these results
export default function AiChip({ interpretation }: Props) {
  const parts: string[] = [];

  if (interpretation.category)     parts.push(`category: ${interpretation.category}`);
  if (interpretation.subcategory)  parts.push(`subcategory: ${interpretation.subcategory}`);
  if (interpretation.room)         parts.push(`room: ${interpretation.room}`);
  if (interpretation.color)        parts.push(`color: ${interpretation.color}`);
  if (interpretation.brand)        parts.push(`brand: ${interpretation.brand}`);
  if (interpretation.priceMin !== undefined) parts.push(`min ₹${interpretation.priceMin.toLocaleString("en-IN")}`);
  if (interpretation.priceMax !== undefined) parts.push(`max ₹${interpretation.priceMax.toLocaleString("en-IN")}`);
  if (interpretation.ratingMin !== undefined) parts.push(`rating ≥ ${interpretation.ratingMin}`);
  if (interpretation.availability) parts.push(`availability: ${interpretation.availability.replace(/_/g, " ")}`);
  if (interpretation.keywords?.length) parts.push(`keywords: ${interpretation.keywords.join(", ")}`);

  if (parts.length === 0) return null;

  return (
    <div className="flex items-start gap-2 bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3 mb-4 text-sm">
      <span className="text-indigo-500 font-semibold shrink-0">
        {interpretation.fromCache ? "AI (cached)" : "AI understood"}
      </span>
      <div className="flex flex-wrap gap-1.5">
        {parts.map((part) => (
          <span key={part} className="px-2 py-0.5 bg-white border border-indigo-200 text-indigo-700 rounded-full text-xs">
            {part}
          </span>
        ))}
      </div>
    </div>
  );
}
