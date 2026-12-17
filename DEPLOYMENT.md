# Parker’s website: deployment & admin guide

One Node.js app serves everything:

| Path | What it is |
|---|---|
| `/` and all pages | The website (React build in `dist/`, with per-page SEO tags added by the server) |
| `/api/...` | Public API: enquiry forms, blog, social section |
| `/admin` | Admin portal: leads, blog, social & resources, team, activity log |
| `/uploads/...` | Images uploaded from the blog editor |

Stack: Node.js 20+, Express, MySQL/MariaDB, SMTP email (Gmail or Zoho).

---

## Our setup: website on Netlify, backend on our own Windows server

```
Visitor → parkersconsultings.com (Netlify: website files; www redirects to it)
            │  /api/*, /uploads/*, /sitemap.xml are forwarded by Netlify
            ▼
          api.parkersconsultings.com (Cloudflare Tunnel, https)
            ▼
          Windows server: Node.js backend (port 4000) → MySQL
```

If the server is down, the website pages still open (built-in content), but forms, the admin portal,
blog, gallery, branches and uploaded photos need the server.

### A. Windows server (Remote Desktop, PowerShell as Administrator)

1. **Install** (default options): Node.js 20 LTS (nodejs.org), Git for Windows, MySQL 8 (MySQL Installer → Server only; note the root password), and NSSM (nssm.cc; copy `nssm.exe` to `C:\Windows`). IIS and Caddy are **not** needed.
2. **Database**, in *MySQL 8.0 Command Line Client*:
   ```sql
   CREATE DATABASE parkers_website CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'parkers'@'localhost' IDENTIFIED BY 'choose-a-strong-password';
   GRANT ALL PRIVILEGES ON parkers_website.* TO 'parkers'@'localhost';
   ```
3. **Code**:
   ```powershell
   git clone https://github.com/parkerssoft/Parkers.git C:\parkers
   cd C:\parkers
   npm ci
   mkdir C:\parkers-data\uploads, C:\parkers-data\logs
   ```
4. **Settings**: create `C:\parkers\.env` from `.env.example` with `NODE_ENV=production`, `PORT=4000`,
   `TRUST_PROXY=2`, `SITE_URL=https://parkersconsultings.com` (no www, same as the old site), the database user above,
   `UPLOAD_DIR=C:\parkers-data\uploads`, a long random `JWT_SECRET`
   (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) and the SMTP settings
   (Gmail: `smtp.gmail.com`, port 465, full Gmail address as `SMTP_USER`, a Gmail **App Password** as `SMTP_PASS`).
5. **Tables and first admin**:
   ```powershell
   npm run db:migrate
   npm run admin:create -- --email info@parkersconsultings.com --name "Parker's Admin"
   ```
6. **Run as a Windows service** (starts again after a reboot):
   ```powershell
   nssm install ParkersAPI "C:\Program Files\nodejs\node.exe" "server\index.js"
   nssm set ParkersAPI AppDirectory C:\parkers
   nssm set ParkersAPI AppStdout C:\parkers-data\logs\api.log
   nssm set ParkersAPI AppStderr C:\parkers-data\logs\api-error.log
   nssm start ParkersAPI
   ```
   Check: `http://localhost:4000/api/products` on the server shows the product list.

### B. Cloudflare Tunnel (api.parkersconsultings.com)

1. Cloudflare → DNS: delete any existing `api` record.
2. Zero Trust → Networks → Tunnels → **Create a tunnel** → Cloudflared → name `parkers-api` → Windows:
   install cloudflared and run the install command it shows (PowerShell as Administrator).
3. Public hostname: subdomain `api`, domain `parkersconsultings.com`, type **HTTP**, URL `localhost:4000`.
4. Check from any device: `https://api.parkersconsultings.com/api/products`.

No ports need to be opened on the server's firewall.

### C. Netlify (website)

1. Netlify → **Add new site → Import from Git** → GitHub → `parkerssoft/Parkers`, branch `main`.
   Build settings come from `netlify.toml` (command `npm run build:netlify`, publish folder `dist`).
2. The build writes `dist/_redirects` from `server/redirects.js`: old WordPress addresses (301),
   forwarding of `/api`, `/uploads` and `/sitemap.xml` to `API_ORIGIN`, and the page fallback.
3. Every push to `main` redeploys the website.
4. After going live, open **Admin → Website settings**: “Your address (as the server sees it)” must be your
   own internet address. If it shows a server address, change `TRUST_PROXY` in the server's `.env` and restart.

### D. Updating the backend later

```powershell
cd C:\parkers
git pull
npm ci
npm run db:migrate
nssm restart ParkersAPI
```

Back up nightly: the database (`mysqldump parkers_website`) and `C:\parkers-data\uploads`.

---

## 1. Run it locally

```bash
npm install
cp .env.example .env          # then edit DB_* (XAMPP: DB_USER=root, empty password)
npm run db:migrate            # creates tables, seeds social cards and 3 starter articles
npm run admin:create -- --email you@parkersconsultings.com --name "Your Name"
```

Then either:

- **Production-like:** `npm run build && npm start`, then open http://localhost:4000
- **While editing code:** run `npm run dev:api` and `npm run dev` in two terminals and open http://localhost:5173 (Vite forwards `/api` to the Node server).

`admin:create` prints a one-time password. Sign in at `/admin` and change it under **My account**. Running it again for the same email resets the password.

---

## 2. Deploy on Hostinger

Node.js apps are available on Hostinger **Business** and **Cloud** web hosting plans (and on VPS).

### a) Database
hPanel → **Databases → MySQL Databases** → create a database and user. Note the database name, user, password and host.

### b) Zoho Mail app password
Zoho Mail → **Settings → Security → App Passwords** → generate one for “Website”. Use it as `SMTP_PASS` (never the real login password).
India data-centre accounts use `smtp.zoho.in`; others use `smtp.zoho.com`.

### c) Create the web app
hPanel → **Websites → Add website → Node.js Web App**, then connect the GitHub repository or upload the project (without `node_modules`, `dist` and `.env`).

| Setting | Value |
|---|---|
| Node version | 20 or newer |
| Install command | `npm install` |
| Build command | `npm run build` |
| Start command / entry | `npm start` (runs `server/index.js`) |

### d) Environment variables
Add every variable from `.env.example` in the app’s **Environment variables** screen:

- `NODE_ENV=production`, `SITE_URL=https://parkersconsultings.com`
- `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` from step a
- `JWT_SECRET`: a long random value: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `LEAD_NOTIFY_TO=info@parkersconsultings.com`
- `UPLOAD_DIR`: a folder **outside** the app directory (e.g. `/home/USER/parkers-uploads`) so redeploys don’t delete uploaded images

### e) First-time setup
Open hPanel’s SSH / terminal in the app directory and run:

```bash
npm run db:migrate
npm run admin:create -- --email you@parkersconsultings.com --name "Your Name"
```

(`db:migrate` is safe to re-run; it never deletes data.)

### f) Check it
- `https://YOUR-DOMAIN/api/health` → `{"ok":true,"db":true}`
- `/admin` → sign in → **Settings → Send a test email** → check info@ (and spam)

---

## 3. Going live without losing Google rankings

1. Test on a temporary subdomain first (e.g. `new.parkersconsultings.com`) with `SITE_URL` set to it.
2. List the current WordPress URLs that get traffic (Google Search Console → Pages, or the WordPress sitemap).
3. Map each old URL to its new page and add **301 redirects** before switching the domain. Do not skip this: without redirects, old links and rankings land on a 404.
4. Point the domain to the new app, set `SITE_URL` to the real domain, and submit `https://parkersconsultings.com/sitemap.xml` in Google Search Console.

---

## 4. Analytics, email and redirects

- **Google Analytics 4** (`G-S8XLVPTPV0`, the property the WordPress site already uses) records page views and a `generate_lead` event for every enquiry. In GA4, mark `generate_lead` as a key event to see conversions. To add Google Ads or Meta Pixel conversion tracking, set `VITE_GOOGLE_ADS_ID` + `VITE_GOOGLE_ADS_LEAD_LABEL` or `VITE_META_PIXEL_ID` before `npm run build`.
- **Email:** use Zoho (`info@`) or the Gmail account WordPress uses today; both options are documented in `.env.example`.
- **Old WordPress URLs** (`/contact-us/`, `/mortgage-loan/`, `/become-a-partner/` …) are 301-redirected to the new pages; the list is in `server/redirects.js`. The sitemap at `/sitemap.xml` is generated live and includes every published article.

## 5. Using the admin portal

- **Leads & Enquiries:** every form on the site lands here (and is emailed to info@). Filter by status, product, form or date; open a lead to call or WhatsApp, set status, assign a team member and add notes; **Export CSV** for Excel.
- **Blog:** write in the editor (toolbar for headings, bold, lists, links and images), preview, then **Publish**. A future publish date schedules the article. Fill the SEO title and meta description for better Google results.
- **Social & Resources:** the cards in the home page “Useful Resources & Social Media” section. Paste a YouTube link for videos, or a post/page link for the other tabs; reorder, hide or edit. Changes go live immediately.
- **Live Update:** the scrolling messages strip at the top of every page. Add, edit, reorder, hide or delete messages; each can link to a page. Changes go live immediately.
- **Gallery:** drag in several photos at once (they are resized automatically), set an album and captions, reorder, hide or delete. The first 3 photos show in the home page “Photo Gallery” tab; all photos are on /gallery.
- **Leadership & Companies:** add, edit, reorder, hide or remove team members (photo, name, designation, bio) shown on About Us and /team, and choose the section each person appears under (Founders, Core Committee, Key Leaders); choose who appears in the Managing Director spotlight; edit the MD message and highlights; edit the footer “Group of Companies” list.
- **Products:** every loan and insurance product: card text, menu line, page banner, key facts, guide sections, eligibility, documents, FAQs, partner banks/insurers, EMI calculator range and the Google title/description. Add new products (they get their own page), reorder, hide or (admins) delete them.
- **Testimonials:** add, edit, reorder, hide or remove the customer stories in the home page “Real Stories” carousel (name, role, city, product badge, star rating, optional photo).
- **Branches:** the office directory on the DSA page (state, city, pincode, type, contact person, email, address; phone numbers are never shown). A switch at the top hides or shows the whole section. Search and filter by state, add/edit/hide/delete, export to CSV, and (admins) import a CSV — your branch spreadsheet saved as CSV works as-is, choosing either “add” or “replace the whole list”.
- **Website settings → Language menu:** one switch shows or hides the language menu (Hindi, Marathi, Gujarati, Bengali, Punjabi, Tamil, Telugu, Kannada, Malayalam, Odia). Pages are translated automatically by Google Translate, which is loaded only when a visitor picks a language.
- **Website settings → Zonal offices:** add, edit or remove the offices listed below the corporate office in the “Our presence” section (Home and About Us).
- **Website settings → Company figures:** founding year, years, cities, states, branches, partner banks, insurers, rating, borrowers and DSA partners, used everywhere on the site; change them once here.
- **Admin users:** Administrators manage everything; Editors manage leads, blog, social cards, gallery and leadership.
- **Activity log:** who changed what, and when.

## 6. Security notes

- Passwords are hashed (bcrypt); admin sessions are HTTP-only cookies; state-changing admin requests require an anti-CSRF header; sign-in and enquiry forms are rate-limited; a hidden honeypot field drops spam bots.
- Blog HTML is sanitised on the server when saved.
- Keep `.env` out of Git (already in `.gitignore`). Take regular MySQL backups from hPanel.
