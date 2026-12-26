/** Opening the app with `?demo` shows sample data. */
export const isDemo = new URLSearchParams(globalThis.location?.search).has('demo')
