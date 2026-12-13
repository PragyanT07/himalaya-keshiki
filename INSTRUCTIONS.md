# Himalaya Keshiki — Operator & Curator Instructions

This guide explains how to manage expeditions, website content, photos, bookings, emails, and bulk PDF imports.

---

## 1. Operations & CMS Console (`/thamel-dispatch`)

Open `/thamel-dispatch` directly in your browser (there is intentionally no public link to it on the website) and sign in with your operator username/email and password.

### Password Recovery
- On the login card, click **Forgot Password?** and enter your operator username or email.
- A 1-hour reset link (`/thamel-dispatch?resetToken=...`) is sent via SMTP (or recorded in PostgreSQL `EmailNotificationLog` in local dev without SMTP).
- If locked out with CLI access, run in `backend/`:
  ```bash
  npm run admin:recover -- --username thamel.lead --email dispatch@himalayakeshiki.com --password <NEW_STRONG_PASSWORD>
  ```

### Console Tabs
1. **1. Expeditions, Tours & Flights**
   - **Create Single Offering:** Creates a new `DRAFT` record and immediately opens the Full Dossier Editor.
   - **Edit Full Dossier:** Edit Core Info, At a Glance specs, Highlights, Editorial Sections, Day-by-Day Itinerary, Inclusions/Exclusions, Packing Checklist, and FAQs.
     - Use **Copy EN → JA Defaults** to pre-fill blank Japanese titles before translating.
     - Use **Preview Live Page ↗** to view a `DRAFT` route in a new tab while logged in (unauthenticated visitors receive `404` for drafts).
     - Click **Save as Draft** to keep unpublished, or **Publish Live** to make visible to all visitors.
   - **Duplicate:** Clones any expedition/tour/flight into a new `DRAFT` copy (`<Title> (Copy)`).
   - **Delete:** Permanently removes an offering after confirmation.
2. **2. Home Page & Global Sections**
   - **Site Default Language & Currency (PostgreSQL):** Set the default language (`日本語 (ja)` / `English (en)`) and currency (`¥ JPY` / `$ USD`) for first-time visitors. Visitors can still switch manually via the top bar.
   - Edit text and metrics for **Hero**, **About Us**, **Field Standards**, **Custom Banner**, and **Footer Contact**.
3. **3. Himalayan Journal (Blogs)**
   - Create, edit, publish/draft, or delete journal articles, and link each article to a related expedition slug.
4. **4. Home FAQs**
   - Create, reorder, edit, or delete homepage FAQ items in Japanese and English.
5. **5. Bookings & Inquiries**
   - View incoming reservation inquiries (`HK-2027-XXXX`) and update status (`Pending`, `Flight Held`, `Confirmed`, `Cancelled`). Updating to `Flight Held` or `Confirmed` automatically triggers a status email to the guest.
6. **6. Guides & Reviews**
   - Update lead guide profiles and approve, hide, or delete submitted trekker reviews.
7. **7. Email Logs**
   - Inspect all outgoing transactional emails (`BOOKING_CONFIRMATION`, `DISPATCH_INQUIRY_ALERT`, `BOOKING_STATUS_UPDATE`, `REVIEW_MODERATION_ALERT`, `NEWSLETTER_WELCOME`, `OPERATOR_PASSWORD_RESET`).
8. **Operator Account**
   - Update your username, email, or password, and (for `ADMIN`) create or manage `STAFF` accounts.

### Full Catalog Backup
- Click **Export Catalog Backup (.json)** in the top bar of `/thamel-dispatch` to download a complete JSON snapshot of all expeditions, site sections, journal posts, and FAQs.

---

## 2. On-Site Visual Photo Manager (Live Site Overlay)

Whenever you are signed into `/thamel-dispatch` or `/dev-studio` in the same browser session, a floating **Curator Dock** appears in the bottom-left corner of the public website (`/` and `/trek/:slug`):

- **Draft Preview Badge:** Appears automatically when previewing a `DRAFT` dossier.
- **Visual Photo Edit: OFF / ON:**
  - When **OFF**, the website looks 100% identical to what public visitors see.
  - When **ON**, every editable photo slot (Hero cover, Expedition cards, Region cards, About Us photo, Museum Photo Archive plates, Journal covers, Dossier gallery slides, and Lead Guide portrait) displays a **Change Photo** or **Manage Gallery (N)** button.
- **Inside the Photo Slot Manager Modal:**
  - Drag and drop `JPEG`, `PNG`, `WEBP`, or `AVIF` images (up to `15 MB`). Images are automatically EXIF-rotated, resized (`2000px` for hero/gallery, `1200px` for cards/avatars), and converted to `.webp` on the server.
  - Or paste an external `https://` image URL.
  - For multi-photo expedition galleries, reorder slides (`←` / `→`), set any slide as the expedition **Cover**, or delete individual slides (unreferenced local `/uploads/` files are cleaned up from disk automatically).
- **Important:** Always click **Sign Out** in `/thamel-dispatch` or `/dev-studio` when finished so the Curator Dock disappears.

---

## 3. Stealth Dev Bulk Studio (`/dev-studio`)

Open `/dev-studio` to batch-import up to **60 PDF files** (`<= 25 MB` each) at once.

1. **Unlock:** Sign in with your `DEV_STUDIO_ID` and password configured in `backend/.env`. (Use `npm run dev:recover` in `backend/` if you need to reset it.)
2. **Drag & Drop PDFs:**
   - Duplicate files in your selection or matching already-staged dossier slugs are automatically filtered out with a clear notice banner.
   - Non-PDFs, encrypted PDFs, blank scans, and unrelated documents (e.g., report cards, transcripts, resumes) are rejected per-file without breaking the rest of the batch.
   - Files containing website copy rather than an expedition are routed separately as `Site Page Content`.
   - Expeditions whose slug already exists in PostgreSQL are tagged **Already in Database (Will Update on Commit)**—enable **Skip Existing** if you only want to insert new offerings.
3. **Queue & Staging Controls:**
   - Use **×** to remove an individual file, or **Clear All** to reset the upload queue / staged previews cleanly.
4. **Commit:** Click **Commit Valid File(s) to PostgreSQL** to save all valid items. Each imported dossier automatically receives Japanese localized titles, seasonal badges, and summaries.

---

## 4. Clean Boot / Resetting Demo Data

To wipe all bookings, reviews, subscribers, expeditions, journal posts, FAQs, and temporary uploads while keeping your `ADMIN` operator account, `SiteSection` placeholders, and `SiteSettings`:
```bash
cd backend
npx tsx scripts/wipe-demo.ts --confirm
```
