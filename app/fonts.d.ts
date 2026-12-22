// Turbopack turns a font import into its hashed /_next/static/media URL.
declare module '*.woff2' {
  const url: string;
  export default url;
}
