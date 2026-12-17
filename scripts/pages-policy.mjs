// Used only at build time; the browser receives the endpoint, not the origin input.
export function pagesRecordsEndpoint(origin) {
  if (typeof origin !== 'string' || !/^https:\/\/[a-z0-9-]{1,63}\.trycloudflare\.com$(?![\s\S])/.test(origin)) return '';
  return `${origin}/api/records`;
}

export function pagesContentSecurityPolicy(endpoint) {
  return `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src ${endpoint || "'none'"}; base-uri 'none'; form-action 'none'; object-src 'none'`;
}
