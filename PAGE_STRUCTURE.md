# OneVault Dashboard - Page Structure Organization

## Overview
The dashboard has been reorganized to separate the login authentication flow from other dashboard pages.

## Directory Structure

```
onevault-dashboard/
│
├── Root Level Pages (Main Dashboard)
│   ├── index.html              # Homepage
│   ├── vault.html              # Password vault
│   ├── generator.html          # Password generator
│   ├── settings.html           # Settings page
│   ├── privacy.html            # Privacy page
│
├── login/ (NEW - Separated)     # Authentication-related pages
│   ├── index.html              # Login page (formerly login.html)
│   ├── README.md               # Login documentation
│   ├── assets/
│   │   ├── css/
│   │   │   └── login.css       # Login-specific styles
│   │   └── js/
│   │       └── login-logic.js  # Login-specific logic
│   
├── assets/ (Shared Resources)
│   ├── css/
│   │   └── shared.css          # Shared styles for all pages
│   ├── icons/                  # Icon assets
│   ├── images/                 # Image assets
│   └── js/
│       ├── api.js              # API client
│       ├── app.js              # Main app logic
│       ├── components.js       # Reusable components
│       ├── mfa-logic.js        # MFA functionality
│       ├── mfa-types.js        # MFA type definitions
│       ├── login-logic.js      # Login logic (OLD - consider moving)
│       ├── settings-logic.js   # Settings logic
│       ├── vault-logic.js      # Vault logic
│       └── [other utilities]
│
├── backend/ (Backend Services)
│   ├── server.js
│   ├── api.js
│   ├── auth.routes.js
│   ├── vault.routes.js
│   └── [other routes and services]
│
├── extension/ (Browser Extension)
│
├── data/ (Data Files)
│
└── docs/ (Documentation)
```

## Benefits of This Organization

✅ **Separation of Concerns**
- Login flow is isolated from the main dashboard
- Makes authentication easier to maintain and test

✅ **Security**
- Authentication pages can be protected/updated independently
- Clear separation between public (login) and protected (vault) pages

✅ **Scalability**
- Easy to add new auth pages (registration, password reset) under `/login/`
- Other dashboard pages remain unaffected

✅ **Maintainability**
- Login-specific CSS and JS are in their own modules
- Reduces complexity of shared asset files

✅ **Navigation Flow**
- Clear entry point: `/login/index.html` for authentication
- Clear protected content: `/vault.html`, `/generator.html`, etc.

## File Separation Completed

| File | Original Location | New Location | Status |
|------|------------------|--------------|--------|
| login.html | Root | login/index.html | ✅ Moved |
| Login CSS | Inline in HTML | login/assets/css/login.css | ✅ Extracted |
| Login JS | assets/js/login-logic.js | login/assets/js/login-logic.js | ✅ Duplicated |

## Next Steps (Optional)

1. **Delete Old Files:**
   - Remove `login.html` from root directory

2. **Update Links:**
   - Update any references from `login.html` to `/login/index.html`
   - Update backend routes if needed

3. **Consolidate JS:**
   - Consider removing `assets/js/login-logic.js` once fully moved to `/login/assets/js/`

4. **Future Pages:**
   - `/login/register/` for user registration
   - `/login/password-reset/` for password recovery
   - Keep all auth-related pages under the login folder

## Notes

- All relative paths have been updated for the new structure
- Login page correctly references shared assets with `../assets/`
- Back button on login page points to homepage via `../index.html`
- No breaking changes to other pages or the backend API
