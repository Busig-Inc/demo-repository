// Both HTML entry points share the same public directory on Pages.
const nested = /\/gas-v3\/(index\.html)?$/.test(globalThis.location?.pathname || '')
export const resourceRoot = nested ? '../resources/' : './resources/'
