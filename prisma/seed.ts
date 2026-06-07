import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const db = new PrismaClient();

// months listed here match the format used in the catalog: "February 17, 2024"
const MONTH_MAP: Record<string, number> = {
  January: 0, February: 1, March: 2, April: 3,
  May: 4, June: 5, July: 6, August: 7,
  September: 8, October: 9, November: 10, December: 11,
};

function parseDate(raw: string): Date {
  // handles "February 17, 2024" and plain iso strings
  const match = raw.match(/^(\w+)\s+(\d+),\s+(\d{4})$/);
  if (match) {
    const [, month, day, year] = match;
    return new Date(Number(year), MONTH_MAP[month] ?? 0, Number(day));
  }
  const d = new Date(raw);
  return isNaN(d.getTime()) ? new Date() : d;
}

function parseCsv(filePath: string): string[][] {
  const raw = fs.readFileSync(filePath, "utf-8");
  return raw
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => {
      // handle quoted fields that may contain commas
      const fields: string[] = [];
      let current = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === "," && !inQuotes) {
          fields.push(current);
          current = "";
        } else {
          current += ch;
        }
      }
      fields.push(current);
      return fields;
    });
}

async function main() {
  const csvPath = path.join(__dirname, "catalog.csv");
  const rows = parseCsv(csvPath);

  const [header, ...dataRows] = rows;
  const idx = (name: string) => header.indexOf(name);

  console.log(`seeding ${dataRows.length} products...`);

  // wipe existing data so we can re-seed cleanly
  await db.product.deleteMany();

  const products = dataRows.map((row) => ({
    productId:     row[idx("product_id")]?.trim() || "",
    skuId:         row[idx("sku_id")]?.trim() || "",
    name:          row[idx("name")]?.trim() || "",
    category:      row[idx("category")]?.trim() || "",
    subcategory:   row[idx("subcategory")]?.trim() || "",
    brand:         row[idx("brand")]?.trim() || "",
    priceInr:      parseFloat(row[idx("price_inr")]) || 0,
    rating:        parseFloat(row[idx("rating")]) || 0,
    reviewCount:   parseInt(row[idx("review_count")], 10) || 0,
    inventoryCount: parseInt(row[idx("inventory_count")], 10) || 0,
    availability:  row[idx("availability")]?.trim() || "out_of_stock",
    isActive:      row[idx("is_active")]?.trim() === "1",
    catalogStatus: row[idx("catalog_status")]?.trim() || "Current",
    color:         row[idx("color")]?.trim() || "",
    material:      row[idx("material")]?.trim() || "",
    room:          row[idx("room")]?.trim() || "",
    style:         row[idx("style")]?.trim() || "",
    unit:          row[idx("unit")]?.trim() || "",
    description:   row[idx("description")]?.trim() || "",
    attributesJson: (() => {
      try { return JSON.parse(row[idx("attributes_json")]); }
      catch { return {}; }
    })(),
    searchKeywords: row[idx("search_keywords")]?.trim() || "",
    createdAt:     parseDate(row[idx("created_at")]?.trim() || ""),
  }));

  // insert in chunks so we don't blow the pg statement size limit
  const chunkSize = 100;
  for (let i = 0; i < products.length; i += chunkSize) {
    await db.product.createMany({ data: products.slice(i, i + chunkSize) });
    process.stdout.write(`  inserted ${Math.min(i + chunkSize, products.length)}/${products.length}\r`);
  }

  console.log("\ndone!");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
