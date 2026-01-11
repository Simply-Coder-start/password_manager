# Login Page Structure

This folder contains all login-related files and assets, separated from the main dashboard pages.

## Directory Structure

```
login/
├── index.html                    # Login page (moved from root)
├── assets/
│   ├── css/
│   │   └── login.css            # Login-specific styles
│   └── js/
│       └── login-logic.js       # Login-specific JavaScript logic
└── README.md                     # This file
```

## Files Overview

### login/index.html
The main login page. Contains:
- Authentication form (email and password)
- Google Sign-In integration
- Remember Me functionality
- Forgot Password link
- UI components and styling

**Access from:** `./login/index.html` or `/login/`

### login/assets/css/login.css
Login-specific CSS styles that don't belong in other pages:
- Form styling
- Input customization
- Loading states
- Transitions and animations specific to login

### login/assets/js/login-logic.js
Login-specific JavaScript logic:
- Form validation
- Authentication handlers
- Session management
- Remember Me functionality
- Google OAuth integration

## Asset References

The login page references shared assets from the parent `assets/` directory:
- `../assets/js/api.js` - API client
- `../assets/js/mfa-types.js` - MFA type definitions
- `../assets/js/mfa-logic.js` - MFA logic

## Navigation

- **From Login to Dashboard:** `/vault.html`
- **From Dashboard to Login:** `/login/` or `/login/index.html`
- **Back Link:** Points to `../index.html` (homepage)

## Future Improvements

1. **Separate MFA Flow:** Consider creating a dedicated MFA subdirectory
2. **Registration Page:** Could be added as `register/index.html`
3. **Password Reset:** Could be added as `password-reset/index.html`
4. **Shared Auth Module:** Create `assets/js/auth-shared.js` for common auth functions

## Notes

- All paths use relative URLs for portability
- The folder structure keeps authentication pages isolated from the main dashboard
- This makes it easier to maintain, test, and secure the login flow separately
