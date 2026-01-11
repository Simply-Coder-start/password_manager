/**
 * DOM Utils for Onevault Content Script
 * Helpers for React/Angular compatible input filling.
 */

/**
 * reliableFillInput
 * Triggers native setters and events to ensure modern frameworks detect the change.
 * @param input The input element
 * @param value The value to set
 */
export function reliableFillInput(input: HTMLInputElement, value: string) {
    // 1. Set Native Value (bypassing React overrides)
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value"
    )?.set;

    if (nativeInputValueSetter) {
        nativeInputValueSetter.call(input, value);
    } else {
        input.value = value;
    }

    // 2. Dispatch Events
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));

    // 3. Helper for some edge cases like 'blur'
    input.dispatchEvent(new Event('blur', { bubbles: true }));
}

/**
 * getVisibility
 * Checks if an element is truly visible (not hidden by CSS)
 */
export function isVisible(elem: HTMLElement): boolean {
    if (!(elem instanceof Element)) return false;
    const style = getComputedStyle(elem);
    if (style.display === 'none') return false;
    if (style.visibility !== 'visible') return false;
    if (style.opacity === '0') return false;
    if (elem.offsetWidth + elem.offsetHeight + elem.getClientRects().length === 0) return false;
    return true;
}

/**
 * findFormInputs
 * Returns relevant inputs from a form
 */
export function findFormInputs(form: HTMLFormElement) {
    const inputs = Array.from(form.querySelectorAll('input'));
    return {
        username: inputs.find(i => isUsernameField(i)),
        password: inputs.find(i => i.type === 'password')
    };
}

function isUsernameField(input: HTMLInputElement): boolean {
    if (input.type === 'hidden' || input.type === 'submit' || input.type === 'checkbox') return false;
    if (input.type === 'password') return false;

    const name = (input.name || '').toLowerCase();
    const id = (input.id || '').toLowerCase();
    const type = (input.type || '').toLowerCase();

    if (type === 'email') return true;
    if (name.includes('user') || name.includes('login') || name.includes('email')) return true;
    if (id.includes('user') || id.includes('login') || id.includes('email')) return true;

    return false;
}
