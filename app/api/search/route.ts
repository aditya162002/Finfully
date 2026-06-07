import { NextRequest, NextResponse } from "next/server";
import { searchProducts } from "@/lib/search";
import { interpretQuery } from "@/lib/ai";
import { db } from "@/lib/db";
import { SEARCH_MODE, DEFAULT_PAGE_SIZE } from "@/lib/constants";
import type { SearchRequest, ProductFilters } from "@/lib/types";

// POST /api/search
// body: { query, mode, filters, page, limit, sort }
//
// mode "keyword"  → runs deterministic search directly
// mode "natural"  → runs ai interpretation first, then same deterministic search
export async function POST(req: NextRequest) {
  const startTime = Date.now();

  try {
    const body = await req.json();

    const mode:  string = body.mode  || SEARCH_MODE.KEYWORD;
    const query: string = (body.query || "").trim();
    const page:  number = body.page  || 1;
    const limit: number = body.limit || DEFAULT_PAGE_SIZE;
    const sort:  string = body.sort  || "relevance";

    // start with any explicit filters the user passed from the sidebar
    const explicitFilters: ProductFilters = body.filters || {};

    let aiInterpretation = undefined;
    let aiUsed = false;
    let mergedFilters: ProductFilters = { ...explicitFilters };

    if (mode === SEARCH_MODE.NATURAL && query) {
      // let the llm extract filters from the natural language query
      const interpretation = await interpretQuery(query);
      aiUsed = true;
      aiInterpretation = interpretation;

      // merge: explicit sidebar filters take priority over ai-extracted ones
      mergedFilters = {
        ...interpretation,
        ...explicitFilters,
        // keywords become the free-text part for postgres fts
        query: interpretation.keywords?.join(" ") || undefined,
      };
    } else if (mode === SEARCH_MODE.KEYWORD && query) {
      // plain keyword search — just use the query as-is for full-text
      mergedFilters = { ...explicitFilters, query };
    }

    const searchReq: SearchRequest = {
      query,
      mode: mode as SearchRequest["mode"],
      filters: mergedFilters,
      page,
      limit,
      sort: sort as SearchRequest["sort"],
    };

    const { results, total, totalPages } = await searchProducts(searchReq);
    const responseTimeMs = Date.now() - startTime;

    // log this search in the background (don't await — we don't want it slowing the response)
    db.searchLog.create({
      data: {
        query,
        mode,
        appliedFilters: mergedFilters as unknown as import("@prisma/client").Prisma.InputJsonValue,
        resultCount:    total,
        aiUsed,
        responseTimeMs,
      },
    }).catch((err) => console.error("search log write failed:", err));

    return NextResponse.json({
      results,
      total,
      page,
      totalPages,
      aiUsed,
      aiInterpretation,
      responseTimeMs,
    });
  } catch (err) {
    console.error("POST /api/search error:", err);
    return NextResponse.json({ error: "search failed" }, { status: 500 });
  }
}
