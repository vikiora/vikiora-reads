# Vikiora Digital Bookshelf

Build a responsive ebook store web app (mobile-first, also works on tablet and desktop). Brand: vikiora Publications. Only ebooks, sold as PDF. Buyers read online in the app and cannot download.

AUTH

- Sign in with Google or Apple only. No passwords.

- Two roles: buyer and admin. Only admin can access the admin area.

PUBLIC STORE

- Home page listing books, with category and subcategory navigation.

- Search box that searches title, description, category, subcategory and tags.

- Category pages, subcategory pages and tag pages, each with its own clean URL.

- Each book has its own page at /book/[slug] with cover, description, category, tags, a free preview of the first pages, and the price.

- Show the price in the visitor's currency, detected by country. Show the original price crossed out next to the selling price. Show "plus applicable tax" under the price.

PRICING

- For each book the admin enters: India selling price (INR) and India original price (INR); US selling price (USD) and US original price (USD).

- India visitors see the INR price.

- All other countries: convert the USD selling price and the USD original price into the local currency using a daily-updated exchange rate, then round to a friendly price ending (for example 14.99 or 8.99). Put the rounding rule in one setting in the admin area.

- Optional per-country multiplier in admin settings (default 100%).

- Do not calculate tax in the app. Tax is added at checkout by the payment provider.

CHECKOUT AND PAYMENT

- India visitors: offer UPI through Razorpay.

- All other visitors: use Dodo Payments hosted checkout (Dodo is the merchant of record and adds tax).

- Create a payment-provider layer so the two providers are easy to swap.

- After successful payment, a webhook marks the book as purchased for that user, then redirects the buyer to a thank-you page with a button "Start reading".

- Verify webhook signatures. Never unlock a book from the browser redirect alone.

- Leave API keys as placeholders for me to add in secrets.

BUYER LIBRARY

- "My Library" page (login required) listing purchased books.

READER (online only)

- Render PDF pages in the browser. Never expose a download link or the raw PDF file.

- Store PDFs in private storage. Serve pages only to logged-in buyers who purchased the book, using short-lived signed access.

- Disable right-click, print and save shortcuts in the reader. Add a faint watermark with the buyer's email on each page.

- The cover image is page 0. The first PDF page is page 1. Show the cover without a number, and start the page counter at 1.

- Remember the last page read: save it to the user's account in the database, and keep a local copy for fast loading.

- When a buyer opens a book they have read before, show a sticky note at the top: "You left off on page X. Continue?" with two buttons: Continue and Start from beginning. Each book keeps its own saved page.

- Zoom controls and a dark mode toggle. Smooth swipe or scroll on mobile.

ADMIN AREA

- Upload form: PDF file and cover image as two separate uploads. Validate file types and show a cover preview.

- Fit the cover to the same proportions as the PDF pages and merge it in as page 0 when publishing.

- Fields: title, description, category, subcategory, tags. Category, subcategory and tags are typed in during upload; if a new one is typed, create it. Suggest existing tags while typing to avoid duplicates.

- Fields: the four prices described above, and how many pages are free in the preview.

- SEO fields (meta title, meta description, keywords) auto-filled from the title, description and tags, and editable.

- Save as draft, then publish. Book URL slug generated from the title.

- Screen to rename and merge categories, subcategories and tags.

- Screen to view orders.

SEO

- Unique title tag and meta description per page, Open Graph tags, Book structured data (JSON-LD) on each book page, and an auto-generated sitemap.xml and robots.txt.

- Reader pages must be set to noindex.

- Make book, category and tag pages as crawlable as possible, using pre-rendering if available.

DESIGN

- Clean, readable, bookstore feel. Fast loading. Large tap targets on mobile.

Start with the store, auth, admin upload and reader. Add Razorpay and Dodo checkout after that, and ask me before adding anything not listed.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f21f2392-1cb1-4e57-9a26-364234f28e3d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
