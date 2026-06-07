# Product Search

Search 750 home decor products by typing anything — keywords, filters, or a full sentance like "grey sofa for living room under 25k". Built with Next.js, Postgres, and a bit of AI.

---

## Running it

```bash
# 1. start the database
docker compose up -d

# 2. install dependencies
npm install

# 3. set your api key
cp .env.example .env
# open .env and paste your OPENROUTER_API_KEY

# 4. setup database
npx prisma migrate deploy
npm run db:seed

# 5. add full-text search index (one time only)
docker exec product_search_db psql -U postgres -d product_search -c "
ALTER TABLE products ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english',
      coalesce(name, '') || ' ' ||
      coalesce(description, '') || ' ' ||
      coalesce(search_keywords, '')
    )
  ) STORED;
CREATE INDEX IF NOT EXISTS products_search_vector_gin ON products USING gin(search_vector);
"

# 6. run
npm run dev
# open http://localhost:3000
```

---

## How search works

There are two modes — keyword and AI.

**Keyword mode** is simple. You type "grey sofa", it runs a full-text search on Postgres and returns matching products ranked by relevance. Fast, free, no AI involved.

**AI mode** is for natural language. You type "comfortable sofa for living room under 25k". The app sends that sentance to Gemini, which reads it and extracts structured filters — category, color, room, price etc. Those filters then go straight into Postgres as a normal WHERE query. The AI never touches the product data, it only translates your words into filters.

So the flow is basically:

```
your words → AI → filters → Postgres → products
```

There are two caches to avoid repeat work. First, similar queries ("office chair under 10k" and "show me office chairs below 10000 rupees") are normilized and hashed before hitting the AI — if the hash matches something we've seen before, we skip the API call entirely. Second, if two different queries produce the same filters, we reuse the Postgres result too.

---

## AI usage

We use `**google/gemini-2.5-flash-lite**` via OpenRouter.

The model receives a function-calling schema with our exact category names, room names, colors etc. as allowed values. It cannot return anything outside that list. So "cloth" maps to "Fabric", "couch" maps to "Sofa", typos like "fabrik" still work — the model understands intent, not just exact spelling.

We use function calling instead of asking for plain JSON because the schema enforces valid values at the infra level. No manual validation needed on our side.

**Cost:** roughly $0.000025 per AI call (237 input tokens + ~25 output tokens). At 1000 searches/day with aproxx 65% cache hit rate, thats will be **$0.30/month**. A $1 OpenRouter key lasts about 8 months under normal load.

---

## API

`POST /api/search` — main search endpoint

```json
{
  "query": "grey sofa for living room",
  "mode": "natural",
  "filters": { "priceMax": 25000 },
  "page": 1,
  "limit": 20,
  "sort": "relevance"
}
```

`GET /api/products` — browse with structured filters (no AI)

`GET /api/products/:id` — single product detail