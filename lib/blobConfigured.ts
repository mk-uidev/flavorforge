/** Blob works with either a read-write token, or (on Vercel) the store id + Vercel's OIDC token. */
export const blobConfigured = () =>
  Boolean(process.env.BLOB_READ_WRITE_TOKEN || (process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN));
