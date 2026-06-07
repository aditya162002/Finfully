import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Product Search",
  description: "Search home decor products with filters and natural language",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <header className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10">
          <div className="max-w-7xl mx-auto flex items-center gap-3">
            <a href="/" className="text-xl font-bold text-indigo-600 tracking-tight">
              ProductSearch
            </a>
            <span className="text-gray-400 text-sm hidden sm:block">
              home decor catalog
            </span>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 py-6">
          {children}
        </main>
      </body>
    </html>
  );
}
