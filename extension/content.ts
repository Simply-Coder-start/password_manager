/**
 * Onevault Content Script
 * Handles form detection, UI injection, and auto-filling.
 */

// Import not supported directly in Chrome Scripts without generic build/bundler or type="module" in manifest
// We assume a build step bundles this.
// import { reliableFillInput, findFormInputs } from './dom.utils';

// --- CONFIG ---
const ICON_URL = chrome.runtime.getURL("assets/icon16.png"); // Make sure to add this asset

// --- STATE ---
const OBSERVED_INPUTS = new Set<HTMLInputElement>();

// --- OBSERVER ---
const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
        Array.from(mutation.addedNodes).forEach((node) => {
            if (node instanceof HTMLElement) {
                checkForInputs(node);
            }
        });
    });
});

observer.observe(document.body, { childList: true, subtree: true });

// Initial Check
checkForInputs(document.body);

function checkForInputs(root: HTMLElement) {
    const inputs = root.querySelectorAll('input[type="password"]');
    inputs.forEach((input: HTMLInputElement) => {
        if (!OBSERVED_INPUTS.has(input)) {
            attachOnevaultUI(input);
            OBSERVED_INPUTS.add(input);
        }
    });
}

/**
 * attachOnevaultUI
 * Injects the Shadow DOM icon next to the input
 */
function attachOnevaultUI(passwordInput: HTMLInputElement) {
    // Wrapper to position relative to input
    // NOTE: Positioning icons inside inputs is tricky. 
    // We'll calculate position or append a sibling if parent is relative.

    // Simplest robust method: Floating Overlay using absolute positioning tracking the input
    const overlay = document.createElement('div');
    const shadow = overlay.attachShadow({ mode: 'open' });

    // Style
    const style = document.createElement('style');
    style.textContent = `
        .ov-icon {
            width: 20px;
            height: 20px;
            cursor: pointer;
            background-image: url('${ICON_URL}');
            background-size: contain;
            transition: transform 0.1s;
            z-index: 2147483647;
        }
        .ov-icon:hover { transform: scale(1.1); }
    `;
    shadow.appendChild(style);

    const icon = document.createElement('div');
    icon.className = 'ov-icon';
    icon.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openCredentialsDropdown(passwordInput, overlay);
    });
    shadow.appendChild(icon);

    // Mount
    document.body.appendChild(overlay);

    // Positioning Logic (Simple Polling for demo, ideally ResizeObserver)
    const updatePos = () => {
        const rect = passwordInput.getBoundingClientRect();
        // Check visibility
        if (rect.width === 0 || rect.height === 0) {
            overlay.style.display = 'none';
            return;
        }
        overlay.style.display = 'block';
        overlay.style.position = 'absolute';
        overlay.style.top = `${rect.top + window.scrollY + (rect.height / 2) - 10}px`;
        overlay.style.left = `${rect.right + window.scrollX - 30}px`; // Inside right edge
    };

    updatePos();
    window.addEventListener('scroll', updatePos);
    window.addEventListener('resize', updatePos);

    // Cleanup on remove
    // (Complex logic omitted for brevity)
}

/**
 * openCredentialsDropdown
 * Asks background for creds, shows dropdown
 */
function openCredentialsDropdown(targetInput: HTMLInputElement, anchor: HTMLElement) {
    const domain = window.location.hostname;

    chrome.runtime.sendMessage({ type: 'FETCH_CREDENTIALS', domain }, (response) => {
        if (response && Array.isArray(response) && response.length > 0) {
            showDropdownUI(response, anchor, targetInput);
        } else {
            alert("No credentials found for " + domain); // Simple feedback for MVP
        }
    });
}

function showDropdownUI(items: any[], anchor: HTMLElement, targetInput: HTMLInputElement) {
    // Inject dropdown into the EXISTING Shadow DOM of the anchor
    const shadow = anchor.shadowRoot;
    if (!shadow) return;

    let dropdown = shadow.querySelector('.ov-dropdown');
    if (dropdown) dropdown.remove();

    dropdown = document.createElement('div');
    dropdown.className = 'ov-dropdown';
    // Add styles dynamically or assume they are in the style tag above
    // (Adding styles here for clarity)
    const style = document.createElement('style');
    style.textContent += `
        .ov-dropdown {
            position: absolute;
            top: 25px;
            right: 0;
            background: white;
            border: 1px solid #ccc;
            border-radius: 4px;
            box-shadow: 0 4px 10px rgba(0,0,0,0.2);
            width: 200px;
            padding: 5px 0;
            display: flex;
            flex-direction: column;
        }
        .ov-item {
            padding: 8px 12px;
            cursor: pointer;
            font-family: sans-serif;
            font-size: 13px;
            color: #333;
        }
        .ov-item:hover { background: #f0f0f0; }
        .ov-item strong { display: block; }
    `;
    shadow.appendChild(style);

    items.forEach(item => {
        const row = document.createElement('div');
        row.className = 'ov-item';
        row.innerHTML = `<strong>${item.username}</strong>•••••••`;
        row.onclick = () => {
            fillCredentials(targetInput, item.username, item.password);
            dropdown?.remove();
        };
        dropdown?.appendChild(row);
    });

    shadow.querySelector('.ov-icon')?.appendChild(dropdown);
}

function fillCredentials(passwordInput: HTMLInputElement, user: string, pass: string) {
    // Find Username input (simple heuristic: preceding input)
    const inputs = Array.from(document.querySelectorAll('input'));
    const passIdx = inputs.indexOf(passwordInput);
    const userInp = inputs[passIdx - 1]; // Naive check

    if (userInp) {
        // Helper would be: reliableFillInput(userInp, user);
        userInp.value = user;
        userInp.dispatchEvent(new Event('input', { bubbles: true }));
    }

    passwordInput.value = pass;
    passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
}


// --- CAPTURE LOGIC ---
document.addEventListener('submit', (e) => {
    const form = e.target as HTMLFormElement;
    // Extract data
    const inputs = form.querySelectorAll('input');
    // Send to background for "Save?" prompt
    // ... Implementation of Heuristic Capture
});
