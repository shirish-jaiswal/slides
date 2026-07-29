PPT Slide Builder (Next.js + TypeScript + Tailwind)

This project is an Excel-driven slide builder. Layouts and field styles are defined in data/slides.xlsx and read at runtime by the server utility at lib/excelLoader.ts.

Quick start:

1. Install dependencies
   npm install

2. (Optional) Generate sample slides.xlsx
   npm run generate-sample-xlsx

3. Run dev server
   npm run dev

Notes:
- The app uses Next.js App Router. The UI is in app/page.tsx which reads layouts server-side and renders the client components.
- To modify layouts or styles: edit ./data/slides.xlsx (two sheets: "Layouts" and "SlideStyles") as described in docs/EXCEL_SETUP.md
- Layouts will be detected on server render. After updating slides.xlsx, refresh the browser to pick up changes.
