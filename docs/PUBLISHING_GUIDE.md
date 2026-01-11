# 🚀 Onevault Publishing Guide

This guide covers how to deploy the **Onevault Web Application** and publish the **Onevault Chrome Extension** to the Web Store.

---

##  PART 1: Deploying the Web Application
Your extension needs a live backend to talk to (it cannot talk to `localhost` for real users).

### 1. Database (PostgreSQL)
Since we are currently using a mock in-memory array, you must set up a real database.
- **Recommended**: [Supabase](https://supabase.com) (Free Tier) or [Neon](https://neon.tech).
- **Action**: Create a project, get the `DATABASE_URL`, and run the `backend/schema.sql` script to create tables.

### 2. Backend (Node.js API)
You need to host the `backend/` folder.
- **Recommended**: [Render](https://render.com) or [Railway](https://railway.app).
- **Steps**:
  1. Push your code to GitHub.
  2. Connect repository to Render/Railway.
  3. Set Environment Variables:
     - `PORT`: `3000` (or let host assign)
     - `DATABASE_URL`: (From Step 1)
     - `JWT_SECRET`: (Generate a long random string)
     - `ENCRYPTION_KEY`: (32-byte hex string)
- **Result**: You will get a URL like `https://onevault-api.onrender.com`.

### 3. Frontend (Dashboard)
Host the HTML/JS files (`index.html`, `login.html`, `assets/`).
- **Recommended**: [Vercel](https://vercel.com) or [Netlify](https://netlify.com).
- **Steps**:
  1. Import GitHub repo.
  2. Set Build Command: *(None/Empty)*.
  3. Set Output Directory: `./` (Root).
  4. **CRITICAL**: Update `assets/js/*.js` files to point to your **Production Backend URL** instead of `localhost:3000`.

---

## PART 2: Preparing the Extension
The Chrome Web Store accepts a `.zip` file of your extension.

### 1. Update API URL
In `extension/background.ts`, change:
```typescript
const API_BASE = 'https://your-production-backend.com/api/v1/extension';
```

### 2. Compile TypeScript
Browsers cannot run `.ts` files directly. You must compile them to `.js`.
```bash
# If you haven't set up a build process yet, you can use tsc
cd extension
tsc background.ts content.ts --target ES2020 --moduleResolution node
```
*Note: You may need to create a simple `tsconfig.json`.*

### 3. Package
1. Ensure `manifest.json`, `icons/`, `background.js`, `content.js`, and `assets/` are in the folder.
2. Select all files inside `extension/` -> Right Click -> **Compress to ZIP**.

---

## PART 3: Chrome Web Store Submission

### 1. Developer Account
- Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/dev/dashboard).
- Pay the **$5 one-time registration fee**.

### 2. Create Item
- Click **"New Item"** and upload the `.zip` file from Part 2.

### 3. Store Listing (Crucial for Approval)
- **Description**: clearly explain *what* the extension does. Mention "Zero-Knowledge Encryption".
- **Screenshots**: Upload at least 1 screenshot of the autofill UI and 1 of the popup.
- **Category**: "Productivity" or "Workflow".

### 4. Domain Verification
To make your extension look official (and to prevent "Unverified" warnings):
1. Buy a domain (e.g., `onevault.app`).
2. Verify it in [Google Search Console](https://search.google.com/search-console).
3. In the Web Store Dashboard, link this verified domain.

### 5. Privacy Policy
**Mandatory** for Manifest V3.
- You must host a Privacy Policy page (e.g., `onevault.app/privacy`).
- It must state:
  - What data you collect (Encrypted Vault Data).
  - That you DO NOT sell user data.
  - That the Master Password is never sent to the server.

### 6. Submit for Review
- Click **"Submit for Review"**.
- Review time: usually **24-48 hours**.

---

## checklist for Launch 🚀
- [ ] Backend is running on HTTPS (Production).
- [ ] Database is persistent (PostgreSQL).
- [ ] Frontend API URLs updated to HTTPS.
- [ ] Extension API URL updated to HTTPS.
- [ ] Privacy Policy created and hosted.
- [ ] Developer Account paid ($5).
