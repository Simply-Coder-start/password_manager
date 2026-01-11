# OneVault - Enterprise Password Manager

> **A secure, Zero-Trust credentials management dashboard built for privacy and usability.**

![OneVault Dashboard Banner](https://placehold.co/1200x400?text=OneVault+Dashboard+Preview)

## 🛡️ Project Overview

**OneVault** is a modern, full-stack password management solution designed with security-first architecture. It features a client-side encryption model ("Fortress" logic), a responsive UI, and distinct modules for credential storage, secure password generation, and user settings. 

The application adheres to **Zero-Trust principles**:
*   **Memory Hygiene (MemGuard)**: Sensitive data is masked by default and wiped from memory lock.
*   **Encryption at Rest**: AES-256-GCM encryption for all stored credentials.
*   **Ephemeral Visibility**: Passwords are revealed only on explicit user interaction and auto-hidden after 30 seconds.

## ✨ Key Features

### 🔐 Secure Vault ("Fortress")
*   **Encrypted Storage**: Credentials are stored using industry-standard AES-256-GCM.
*   **MemGuard Visibility**: Passwords are masked (`••••••`) and only revealed temporarily.
*   **Zero-Trust Search**: Client-side fuzzy search that respects memory locking.
*   **Optimistic CRUD**: Fast, responsive UI updates with background synchronization.

### 🛡️ Secure Authentication
*   **Login Flow**: Secure email/password authentication with validation.
*   **Two-Factor Authentication (2FA)**: Integrated 2FA verification flow (Mock implementation).
*   **Google OAuth**: OAuth 2.0 integration for enterprise login (Mock implementation).
*   **Session Management**: Secure token handling with optional persistence.

### ⚡ Generator Engine
*   **Dual-Mode Generation**: Generate strong **Passwords** or realistic **Usernames**.
*   **Customizable Rules**: Toggle logic for length, numbers, symbols, and ambiguity.
*   **Smart History**: Local, session-based history of generated items (masked by default).
*   **Visual Strength**: Real-time syntax highlighting for generated secrets.

### 🎨 Modern UI/UX
*   **Dashboard**: Clean, grid-based layout for high-density information.
*   **Themes**: Built-in support for Light and Dark modes.
*   **Security**: Auto-lock on idle and clipboard hygiene (auto-clear).

---

## 🛠️ Tech Stack

**Frontend**
*   **HTML5 / CSS3**: Custom responsive layout using CSS Grid/Flexbox.
*   **Vanilla JavaScript (ES6+)**: Modular architecture (`App`, `API`, `Components`) without heavy framework overhead for auditability.
*   **Web Components**: Custom elements for icons (`<onevault-icon>`) and layout structure.

**Backend (Node.js)**
*   **Express.js**: RESTful API endpoints.
*   **PostgreSQL**: Relational database for structured data.
*   **Node Crypto**: Native cryptographic primitives for server-side operations.

**Security**
*   **AES-256-GCM**: Authenticated encryption.
*   **PBKDF2**: Key derivation.
*   **CSP/Helmet**: Headers for XSS protection.

---

## 🚀 Getting Started

### Prerequisites
*   Node.js (v18+)
*   Git

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/yourusername/onevault.git
    cd onevault
    ```

2.  **Install Dependencies**
    ```bash
    npm install
    ```

3.  **Environment Configuration**
    Copy the example structure and configure your local secrets (or use the mock mode).
    ```bash
    cp .env.example .env
    ```

4.  **Run the Application**
    
    *   **Frontend Only (Static)**: Open `index.html` in your browser or use Live Server.
    *   **Full Stack (Development)**:
        ```bash
        npm run dev
        ```

---

## 📂 Folder Structure

```
onevault/
├── assets/
│   ├── css/            # Shared styles and variables
│   ├── js/             # Frontend logic modules
│   │   ├── api.js           # Mock API Bridge
│   │   ├── app.js           # Main Application State
│   │   ├── vault-logic.js   # Vault Controller
│   │   ├── login-logic.js   # Authentication & Layout Controller
│   │   ├── generator-engine.js  # Generator Logic
│   │   └── ...
│   └── images/
├── backend/            # Server-side logic
│   ├── server.js       # Entry point
│   ├── vault.routes.js # Vault API implementation
│   ├── auth.routes.js  # Authentication & 2FA API
│   ├── crypto.utils.js # AES-256 utilities
│   └── schema.sql      # Database definitions
├── index.html          # Dashboard Home
├── login.html          # Secure Login Page
├── vault.html          # Vault View
├── generator.html      # Generator Tool
└── package.json
```

---

## 🔒 Security Architecture

**OneVault** is built on the premise that the server should know as little as possible. While this demo version performs server-side encryption for simplicity, the architecture supports a full **Zero-Knowledge** upgrade where decryption occurs exclusively on the client using a derived Master Password Hash.

*   **No Plaintext**: Passwords never leave the `VaultController` in plaintext unless being rendered.
*   **Clipboard Sanitation**: The `UseClipboard` hook monitors visibility and overwrites clipboard data to prevent leaks.
*   **Lock State**: The application has a global global lock state that unmounts sensitive views and clears Javascript heap references to sensitive arrays.

---

## 📝 Future Improvements

*   [ ] **Client-Side Decryption**: Move AES logic entirely to the browser using WebCrypto API.
*   [x] **2FA Integration**: Connect TOTP logic to the login flow (Mocked).
*   [ ] **Browser Extension**: Port the generator engine to a Chrome extension.
*   [ ] **Audit Logging**: Visual audit trail for all password access events.

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
