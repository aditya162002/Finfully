import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "@/lib/constants";

// GET /api/products
// returns a paginated product list with optional structured filters
// use this for browsing; use POST /api/search for keyword + natural language
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;

  try {
    const page  = Math.max(parseInt(p.get("page") || "1"), 1);
    const limit = Math.min(parseInt(p.get("limit") || String(DEFAULT_PAGE_SIZE)), MAX_PAGE_SIZE);
    const skip  = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (p.get("category"))      where.category     = { equals: p.get("category"),     mode: "insensitive" };
    if (p.get("subcategory"))   where.subcategory   = { equals: p.get("subcategory"),  mode: "insensitive" };
    if (p.get("brand"))         where.brand         = { equals: p.get("brand"),        mode: "insensitive" };
    if (p.get("color"))         where.color         = { equals: p.get("color"),        mode: "insensitive" };
    if (p.get("room"))          where.room          = { equals: p.get("room"),         mode: "insensitive" };
    if (p.get("availability"))  where.availability  = p.get("availability");
    if (p.get("catalogStatus")) where.catalogStatus = p.get("catalogStatus");
    if (p.get("isActive"))      where.isActive      = p.get("isActive") === "true";

    const priceMin = p.get("priceMin");
    const priceMax = p.get("priceMax");
    if (priceMin || priceMax) {
      where.priceInr = {};
      if (priceMin) (where.priceInr as Record<string, number>).gte = parseFloat(priceMin);
      if (priceMax) (where.priceInr as Record<string, number>).lte = parseFloat(priceMax);
    }

    const ratingMin = p.get("ratingMin");
    if (ratingMin) where.rating = { gte: parseFloat(ratingMin) };

    const sortParam = p.get("sort") || "relevance";
    let orderBy: Record<string, string> = { rating: "desc" };
    if (sortParam === "price_asc")  orderBy = { priceInr: "asc" };
    if (sortParam === "price_desc") orderBy = { priceInr: "desc" };
    if (sortParam === "rating")     orderBy = { rating: "desc" };
    if (sortParam === "newest")     orderBy = { createdAt: "desc" };

    const [total, products] = await Promise.all([
      db.product.count({ where }),
      db.product.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        select: {
          id: true, skuId: true, name: true, category: true,
          subcategory: true, brand: true, priceInr: true, rating: true,
          reviewCount: true, availability: true, color: true, room: true,
          style: true, description: true, isActive: true, catalogStatus: true,
        },
      }),
    ]);

    return NextResponse.json({
      results:    products,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error("GET /api/products error:", err);
    return NextResponse.json({ error: "failed to fetch products" }, { status: 500 });
  }
}
