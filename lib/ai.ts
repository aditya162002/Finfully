import { db } from "./db";
import { queryHash, filterHash } from "./cache";
import { CATEGORIES, SUBCATEGORIES, ROOMS, COLORS, AVAILABILITY_VALUES, CATALOG_STATUS_VALUES } from "./enums";
import { AI_MODEL, AI_MAX_OUTPUT_TOKENS, AI_CACHE_TTL_HOURS, HIGH_RATING_THRESHOLD, GOOD_RATING_THRESHOLD } from "./constants";
import type { AiInterpretation, ProductFilters } from "./types";

// ──────────────────────────────────────────────────────────────────────────────
// function calling schema — the model is forced to return exactly this shape.
// enum values are enforced by the schema so no manual validation needed.
// built once at module load so it's not recreated on every request.
// ──────────────────────────────────────────────────────────────────────────────
const EXTRACT_TOOL = {
  type: "function" as const,
  function: {
    name: "extract_filters",
    description: "Extract structured product search filters from a natural language query",
    parameters: {
      type: "object",
      properties: {
        category: {
          type: "string",
          enum: [...CATEGORIES],
        },
        subcategory: {
          type: "string",
          enum: [...SUBCATEGORIES],
        },
        room: {
          type: "string",
          enum: [...ROOMS],
        },
        color: {
          type: "string",
          enum: [...COLORS],
        },
        availability: {
          type: "string",
          enum: [...AVAILABILITY_VALUES],
          description: "Only set if user explicitly asks for in-stock or available items",
        },
        catalogStatus: {
          type: "string",
          enum: [...CATALOG_STATUS_VALUES],
          description: "Only set to 'Non Current' if user explicitly says discontinued or non current",
        },
        priceMin: {
          type: "number",
          description: "Minimum price in INR. 10k = 10000",
        },
        priceMax: {
          type: "number",
          description: "Maximum price in INR. 10k = 10000",
        },
        ratingMin: {
          type: "number",
          description: `Minimum rating 0-5. Use ${HIGH_RATING_THRESHOLD} for 'excellent'/'highly rated', ${GOOD_RATING_THRESHOLD} for 'good'/'well rated'`,
        },
        keywords: {
          type: "array",
          items: { type: "string" },
          description: "Descriptive words that don't map to any filter (e.g. comfortable, modern, non-slip)",
        },
      },
      additionalProperties: false,
    },
  },
} as const;

// ──────────────────────────────────────────────────────────────────────────────
// call the openrouter api using function calling
// the model is forced into the schema — no parsing, no validation needed
// ──────────────────────────────────────────────────────────────────────────────
async function callLlm(query: string): Promise<{
  filters: ProductFilters;
  inputTokens: number;
  outputTokens: number;
}> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || apiKey === "sk-or-...") {
    throw new Error("OPENROUTER_API_KEY is not set");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  let response: Response;
  try {
    response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
        "X-Title": "Product Search",
      },
      body: JSON.stringify({
        model: AI_MODEL,
        temperature: 0,
        max_tokens: AI_MAX_OUTPUT_TOKENS,
        messages: [
          {
            role: "system",
            content: "You are a search filter extractor for a home decor product catalog. Extract structured filters from the user's query. Omit any field not clearly mentioned.",
          },
          { role: "user", content: query },
        ],
        tools: [EXTRACT_TOOL],
        tool_choice: { type: "function", function: { name: "extract_filters" } },
      }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`openrouter error ${response.status}: ${err}`);
  }

  const data = await response.json();
  const inputTokens  = data.usage?.prompt_tokens  ?? 0;
  const outputTokens = data.usage?.completion_tokens ?? 0;

  // function calling guarantees valid JSON in arguments — no stripping or try/catch needed
  const args = data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments ?? "{}";
  const parsed = JSON.parse(args) as Record<string, unknown>;

  const filters: ProductFilters = {};
  if (typeof parsed.category      === "string") filters.category      = parsed.category;
  if (typeof parsed.subcategory   === "string") filters.subcategory   = parsed.subcategory;
  if (typeof parsed.room          === "string") filters.room          = parsed.room;
  if (typeof parsed.color         === "string") filters.color         = parsed.color;
  if (typeof parsed.availability  === "string") filters.availability  = parsed.availability;
  if (typeof parsed.catalogStatus === "string") filters.catalogStatus = parsed.catalogStatus;
  if (typeof parsed.priceMin      === "number") filters.priceMin      = parsed.priceMin;
  if (typeof parsed.priceMax      === "number") filters.priceMax      = parsed.priceMax;
  if (typeof parsed.ratingMin     === "number") filters.ratingMin     = parsed.ratingMin;
  if (Array.isArray(parsed.keywords) && parsed.keywords.length > 0) {
    filters.query = (parsed.keywords as string[]).join(" ");
  }

  return { filters, inputTokens, outputTokens };
}

// ──────────────────────────────────────────────────────────────────────────────
// main export: interpret a natural language query
// checks the two-layer cache before calling the llm
// ──────────────────────────────────────────────────────────────────────────────
export async function interpretQuery(rawQuery: string): Promise<AiInterpretation> {
  const qHash = queryHash(rawQuery);

  // layer 1: see if we've already parsed this (or a normalized equivalent) query
  const cached = await db.aiQueryInterpretation.findUnique({
    where: { queryHash: qHash },
  });

  if (cached) {
    const ageHours = (Date.now() - cached.createdAt.getTime()) / (1000 * 60 * 60);
    if (ageHours < AI_CACHE_TTL_HOURS) {
      return { ...(cached.parsedFilters as unknown as AiInterpretation), fromCache: true };
    }
  }

  let filters: ProductFilters;
  let inputTokens = 0;
  let outputTokens = 0;

  try {
    ({ filters, inputTokens, outputTokens } = await callLlm(rawQuery));
  } catch (err) {
    // if the api is down return empty filters so the search still runs with whatever sidebar filters the user set
    console.error("ai parse failed, falling back to filter-only search:", err);
    return { fromCache: false };
  }

  const fHash = filterHash(filters as Record<string, unknown>);

  const interpretation: AiInterpretation = {
    ...filters,
    keywords: filters.query ? filters.query.split(" ") : undefined,
    fromCache: false,
  };

  const parsedFiltersJson = interpretation as unknown as import("@prisma/client").Prisma.InputJsonValue;

  await db.aiQueryInterpretation.upsert({
    where:  { queryHash: qHash },
    create: {
      queryHash:     qHash,
      rawQuery:      rawQuery,
      parsedFilters: parsedFiltersJson,
      filterHash:    fHash,
      model:         AI_MODEL,
      inputTokens,
      outputTokens,
    },
    update: {
      parsedFilters: parsedFiltersJson,
      filterHash:    fHash,
      inputTokens,
      outputTokens,
      createdAt:     new Date(),
    },
  });

  return interpretation;
}
