// runs all 20 test queries through the search api and reports accuracy + cost
// usage: npx ts-node scripts/eval.ts

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

interface TestQuery {
  id:                   string;
  query:                string;
  expectedCategory?:    string;
  expectedSubcategory?: string;
  expectedColorOrBrand?: string;
  expectedMinPrice?:    number;
  expectedMaxPrice?:    number;
  expectedRoom?:        string;
}

// these are the 20 queries from the Test Queries sheet
const TEST_QUERIES: TestQuery[] = [
  { id: "Q001", query: "budget curtain fabric under 500 for bedroom", expectedCategory: "Fabric", expectedSubcategory: "Curtain Fabric", expectedMaxPrice: 500, expectedRoom: "Bedroom" },
  { id: "Q002", query: "modern grey sofa for living room", expectedCategory: "Sofa", expectedColorOrBrand: "Grey", expectedRoom: "Living Room" },
  { id: "Q003", query: "wooden dining table for six people", expectedCategory: "Dining Table", expectedSubcategory: "Dining Table 6 Seater", expectedRoom: "Dining Room" },
  { id: "Q004", query: "blackout blinds for privacy", expectedCategory: "Blinds", expectedSubcategory: "Readymade Blinds" },
  { id: "Q005", query: "affordable wallpaper for bedroom accent wall", expectedCategory: "All Wallpaper", expectedSubcategory: "Wallpaper", expectedMaxPrice: 1500, expectedRoom: "Bedroom" },
  { id: "Q006", query: "premium mattress with good comfort rating", expectedCategory: "All Mattress", expectedSubcategory: "Mattress", expectedMinPrice: 3000 },
  { id: "Q007", query: "entrance mat that does not slip", expectedCategory: "Mats" },
  { id: "Q008", query: "gold home decor artifact for living room", expectedCategory: "Accessories", expectedSubcategory: "Artifacts", expectedColorOrBrand: "Gold", expectedRoom: "Living Room" },
  { id: "Q009", query: "curtain hardware rod finials", expectedCategory: "Hardware" },
  { id: "Q010", query: "kids room bedsheet in pink", expectedCategory: "Linen", expectedSubcategory: "Bedsheet", expectedColorOrBrand: "Pink", expectedRoom: "Kids Room" },
  { id: "Q011", query: "office chair for long sitting", expectedCategory: "Accent Chair", expectedRoom: "Office" },
  { id: "Q012", query: "products from brand FFPL under 10000", expectedColorOrBrand: "FFPL", expectedMaxPrice: 10000 },
  { id: "Q013", query: "available blue curtain fabric with high rating", expectedCategory: "Fabric", expectedSubcategory: "Curtain Fabric", expectedColorOrBrand: "Blue" },
  { id: "Q014", query: "non current products below 1000", expectedMaxPrice: 1000 },
  { id: "Q015", query: "natural wooden blinds for balcony", expectedCategory: "Blinds", expectedColorOrBrand: "Natural", expectedRoom: "Balcony" },
  { id: "Q016", query: "cheap cushions and soft furnishing material", expectedCategory: "Fabric", expectedMaxPrice: 800 },
  { id: "Q017", query: "luxury dining chair with good reviews", expectedCategory: "Dining Chair", expectedSubcategory: "Dining Chair", expectedRoom: "Dining Room" },
  { id: "Q018", query: "water resistant outdoor furniture", expectedCategory: "Outdoors", expectedRoom: "Balcony" },
  { id: "Q019", query: "brown bed furniture under 25000", expectedCategory: "Bed", expectedColorOrBrand: "Brown", expectedMaxPrice: 25000, expectedRoom: "Bedroom" },
  { id: "Q020", query: "show me in stock products only" },
];

interface SearchResult {
  aiUsed:            boolean;
  aiInterpretation?: Record<string, unknown>;
  total:             number;
  responseTimeMs:    number;
}

async function runQuery(tq: TestQuery): Promise<{
  passed:        boolean;
  resultCount:   number;
  interpretation?: Record<string, unknown>;
  responseTimeMs: number;
  notes:         string[];
}> {
  const res = await fetch(`${BASE_URL}/api/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: tq.query, mode: "natural", page: 1, limit: 20, filters: {} }),
  });

  if (!res.ok) {
    return { passed: false, resultCount: 0, responseTimeMs: 0, notes: [`http ${res.status}`] };
  }

  const data: SearchResult = await res.json();
  const interp = data.aiInterpretation as Record<string, unknown> | undefined;
  const notes: string[] = [];
  let passed = true;

  // check category
  if (tq.expectedCategory) {
    const got = interp?.category as string | undefined;
    if (got?.toLowerCase() !== tq.expectedCategory.toLowerCase()) {
      notes.push(`category: expected "${tq.expectedCategory}", got "${got ?? "none"}"`);
      passed = false;
    }
  }

  // check room
  if (tq.expectedRoom) {
    const got = interp?.room as string | undefined;
    if (got?.toLowerCase() !== tq.expectedRoom.toLowerCase()) {
      notes.push(`room: expected "${tq.expectedRoom}", got "${got ?? "none"}"`);
      passed = false;
    }
  }

  // check price range
  if (tq.expectedMaxPrice !== undefined) {
    const got = interp?.priceMax as number | undefined;
    if (got === undefined || got > tq.expectedMaxPrice * 1.1) {
      notes.push(`priceMax: expected ~${tq.expectedMaxPrice}, got ${got ?? "none"}`);
      passed = false;
    }
  }

  // check that we got at least some results
  if (data.total === 0) {
    notes.push("no results returned");
    passed = false;
  }

  return {
    passed,
    resultCount:    data.total,
    interpretation: interp,
    responseTimeMs: data.responseTimeMs,
    notes,
  };
}

async function main() {
  console.log("running eval against", BASE_URL, "\n");

  let passCount = 0;
  let totalTimeMs = 0;

  for (const tq of TEST_QUERIES) {
    const result = await runQuery(tq);
    totalTimeMs += result.responseTimeMs;

    const status = result.passed ? "✓" : "✗";
    const interp = result.interpretation
      ? Object.entries(result.interpretation)
          .filter(([k]) => k !== "fromCache" && k !== "keywords")
          .map(([k, v]) => `${k}=${v}`)
          .join(", ")
      : "no interpretation";

    console.log(`${status} ${tq.id} | ${result.resultCount} results | ${result.responseTimeMs}ms`);
    console.log(`   query: "${tq.query}"`);
    console.log(`   ai:    ${interp}`);
    if (result.notes.length > 0) {
      result.notes.forEach((n) => console.log(`   ⚠️  ${n}`));
    }
    console.log();

    if (result.passed) passCount++;

    // small delay so we don't hammer the api or eat token budget
    await new Promise((r) => setTimeout(r, 300));
  }

  console.log("━".repeat(50));
  console.log(`passed: ${passCount}/${TEST_QUERIES.length}`);
  console.log(`avg response time: ${Math.round(totalTimeMs / TEST_QUERIES.length)}ms`);
}

main().catch(console.error);
