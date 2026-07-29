Excel File Setup Guide (slides.xlsx)

Place the Excel workbook at: ./data/slides.xlsx (root-relative to the project)

Sheet 1: "Layouts"
- Columns (header row): layout_id | name | description | fields_json
- layout_id: unique string identifier, e.g. "hero-cover"
- name: display name shown in the UI
- description: short description
- fields_json: JSON string representing an array of FieldDefinition objects. Example:
  [{"name":"title","label":"Slide Title","type":"text"},{"name":"body","label":"Body Content","type":"textarea"},{"name":"heroImg","label":"Main Image URL","type":"image"}]

Sample rows (Layouts sheet):

layout_id | name        | description               | fields_json
----------|-------------|---------------------------|---------------------------------
hero-cover| Hero Cover  | Large title with subtitle | [{"name":"title","label":"Title","type":"text"},{"name":"subtitle","label":"Subtitle","type":"textarea"},{"name":"heroImg","label":"Hero Image","type":"image"}]

two-column| Two Column  | Image left, text right    | [{"name":"heading","label":"Heading","type":"text"},{"name":"body","label":"Body","type":"textarea"},{"name":"image","label":"Image","type":"image"}]


Sheet 2: "SlideStyles"
- Columns (header row): layout_id | field_name | font_family | font_size_px | font_color | text_align | font_weight | line_height | margin_bottom_px | padding_px | letter_spacing_px

Notes:
- layout_id must match a layout_id in the Layouts sheet.
- field_name must match one of the field names in that layout's fields_json array.
- font_size_px, line_height, margin_bottom_px, padding_px, letter_spacing_px are numeric values.
- text_align must be one of: left, center, right, justify
- font_color should be a hex color like #1E293B

Sample rows (SlideStyles sheet):

layout_id | field_name | font_family         | font_size_px | font_color | text_align | font_weight | line_height | margin_bottom_px | padding_px | letter_spacing_px
----------|------------|---------------------|--------------|------------|------------|-------------|-------------|------------------|------------|------------------
hero-cover| title      | Playfair Display    | 48           | #0f172a    | center     | bold        | 1.1         | 12               | 0          | 0
hero-cover| subtitle   | Inter               | 20           | #475569    | center     | normal      | 1.4         | 8                | 0          | 0


How the app uses the Excel file:
- The app reads the "Layouts" sheet to discover available layouts and their fields.
- The app reads the "SlideStyles" sheet and attaches style metadata to layout.field styles by matching layout_id and field_name.
- Changing the Excel file and refreshing the app will update layouts, form fields and inline styles without changing the React code.

Helpful tip: a sample generator is included at scripts/generate-sample-excel.ts. After installing dependencies you can run:

  npm run generate-sample-xlsx

This writes ./data/slides.xlsx with sample layouts and styles.
