// The deck's blocks and the Modeling App's charts expect a browser when they are imported. The tests read the slide
// list and render slides to text, so stand-ins for the globals those imports touch are enough. Call `fakeBrowser()`
// before importing `../slides`.

/** Stands in for `document`: every property and every call gives the same object back, so feature checks at import pass. */
const anything: unknown = new Proxy(function () {}, {
    get: (_target, key) => (key === Symbol.toPrimitive ? () => '' : anything),
    apply: () => anything,
    has: () => true,
});

export const fakeBrowser = () => {
    const browser = globalThis as Record<string, unknown>;
    browser.Element ??= class {};
    browser.HTMLElement ??= class {};
    browser.localStorage ??= { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };
    browser.sessionStorage ??= browser.localStorage;
    browser.document ??= anything;
};
