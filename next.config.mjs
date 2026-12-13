import { createMDX } from 'fumadocs-mdx/next';
import { fileURLToPath } from 'node:url';

const basePath = process.env.SITE_BASE_PATH || '';

/** @type {import('next').NextConfig} */
const config = {
  output: 'export',
  trailingSlash: true,
  basePath,
  turbopack: { root: fileURLToPath(new URL('.', import.meta.url)) },
  env: { NEXT_PUBLIC_SITE_BASE_PATH: basePath },
};

export default createMDX()(config);
