// Sends the JSON-LD each page serves to schema.org's validator.
//
// A script, not a test: it needs the network. Google's own tool only takes a
// public URL, so run this after deploying.
//
//   node scripts/validate-jsonld.mjs https://tunjadescuentos.vercel.app /tunja /tunja/oferta/DgMEih_MyXH-0

const base = process.argv[2];

if (base === undefined) {
  console.error(
    "Usage: node scripts/validate-jsonld.mjs <base-url> [path...]",
  );
  process.exit(1);
}

// Offer and restaurant ids only the deployment knows, so they come as arguments.
const paths = process.argv.slice(3);
const targets =
  paths.length > 0
    ? paths
    : ["/", "/tunja", "/tunja/proximas-ofertas", "/tunja/restaurantes"];

function blocksIn(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((match) => match[1].replace(/\\u003c/g, "<"));
}

function errorsIn(json) {
  const found = [];
  const walk = (node) => {
    if (node === null || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(walk);
    if (Array.isArray(node.errors)) {
      found.push(...node.errors.map((error) => error.message ?? JSON.stringify(error)));
    }
    for (const value of Object.values(node)) walk(value);
  };
  walk(json);
  return found;
}

async function validate(json) {
  const response = await fetch("https://validator.schema.org/validate", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body:
      "html=" +
      encodeURIComponent(
        `<html><head><script type="application/ld+json">${json}</script></head><body></body></html>`,
      ),
  });

  if (response.status === 429) {
    throw new Error(
      "the validator is rate-limiting this network; wait a few minutes and try again, or check one page at a time",
    );
  }

  if (!response.ok) {
    throw new Error(`validator answered ${response.status}`);
  }

  const raw = (await response.text()).replace(/^\)\]\}'\n?/, "");
  return errorsIn(JSON.parse(raw));
}

let failed = false;
let checked = 0;

for (const path of targets) {
  const response = await fetch(base + path);
  const html = await response.text();
  const blocks = blocksIn(html);

  if (blocks.length === 0) {
    continue;
  }

  for (const block of blocks) {
    const type = JSON.parse(block)["@type"] ?? "unknown";
    const errors = await validate(block);
    checked += 1;
    console.log(
      `${errors.length === 0 ? "ok  " : "FAIL"} ${path} (${type})${
        errors.length === 0 ? "" : `\n     ${errors.join("\n     ")}`
      }`,
    );
    if (errors.length > 0) {
      failed = true;
    }
  }
}

if (checked === 0) {
  console.error(
    `No JSON-LD found under ${base}. The sitemap and list pages only emit it when they have items.`,
  );
  process.exit(1);
}

console.log(`\n${checked} block(s) validated against schema.org.`);
process.exit(failed ? 1 : 0);
