import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET /api/products/:id
// returns full product detail including attributes_json
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id, 10);

  if (isNaN(id)) {
    return NextResponse.json({ error: "invalid product id" }, { status: 400 });
  }

  try {
    const product = await db.product.findUnique({ where: { id } });

    if (!product) {
      return NextResponse.json({ error: "product not found" }, { status: 404 });
    }

    return NextResponse.json(product);
  } catch (err) {
    console.error("GET /api/products/:id error:", err);
    return NextResponse.json({ error: "failed to fetch product" }, { status: 500 });
  }
}
