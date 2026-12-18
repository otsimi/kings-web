import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import ts from 'typescript';

// ==========================================
// PROJECT CONFIGURATION
// ==========================================

const projectRoot = process.cwd();

const configPath = resolve(
    projectRoot,
    'src/app/core/services/constants/seo.config.ts'
  );

const outputDirectory = resolve(
  projectRoot,
  'public'
);

const outputPath = resolve(
  outputDirectory,
  'sitemap.xml'
);

// ==========================================
// XML ESCAPING
// ==========================================

function escapeXml(value) {

  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

}

// ==========================================
// VALIDATE SITE URL
// ==========================================

function validateSiteUrl(value) {

  if (typeof value !== 'string' || !value.trim()) {

    throw new Error(
      'Configure SEO_CONFIG.siteUrl before generating the sitemap.'
    );

  }

  const url = new URL(value);

  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash ||
    url.port ||
    url.hostname === 'localhost' ||
    url.hostname.endsWith('.localhost') ||
    url.hostname === '127.0.0.1' ||
    url.hostname === '[::1]'
  ) {

    throw new Error(
      'The sitemap requires a valid production HTTPS origin.'
    );

  }

  return url.origin;

}

// ==========================================
// GENERATE SITEMAP
// ==========================================

async function generateSitemap() {

  const source = await readFile(
    configPath,
    'utf8'
  );

  const compiled = ts.transpileModule(source, {

    compilerOptions: {

      target: ts.ScriptTarget.ES2022,

      module: ts.ModuleKind.ESNext

    }

  });

  const moduleUrl =
    'data:text/javascript;base64,' +
    Buffer.from(compiled.outputText).toString('base64');

  const {
    SEO_CONFIG,
    SEO_PAGE_METADATA
  } = await import(moduleUrl);

  const siteUrl = validateSiteUrl(
    SEO_CONFIG.siteUrl
  );

  const urls = new Set();

  for (const metadata of Object.values(
    SEO_PAGE_METADATA
  )) {

    if (
      metadata.indexable !== true ||
      !metadata.canonicalPath
    ) {
      continue;
    }

    const path = metadata.canonicalPath;

    if (
      !path.startsWith('/') ||
      path.startsWith('//')
    ) {

      throw new Error(
        `Invalid canonical path: ${path}`
      );

    }

    const url = new URL(path, siteUrl);

    if (
      url.origin !== siteUrl ||
      url.search ||
      url.hash
    ) {

      throw new Error(
        `Invalid sitemap URL: ${url.href}`
      );

    }

    urls.add(url.href);

  }

  if (!urls.size) {

    throw new Error(
      'No indexable pages were found.'
    );

  }

  const entries = [...urls].map(url =>

    `  <url>\n    <loc>${escapeXml(url)}</loc>\n  </url>`

  );

  const sitemap = [

    '<?xml version="1.0" encoding="UTF-8"?>',

    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',

    ...entries,

    '</urlset>',

    ''

  ].join('\n');

  await mkdir(outputDirectory, {
    recursive: true
  });

  await writeFile(
    outputPath,
    sitemap,
    'utf8'
  );

  console.log('Sitemap generated successfully.');
  console.log(`Indexable URLs: ${urls.size}`);
  console.log(`Output: ${outputPath}`);

}

generateSitemap().catch(error => {

  console.error(
    'Sitemap generation failed:',
    error.message
  );

  process.exitCode = 1;

});