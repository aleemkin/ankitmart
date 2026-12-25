// Adds the sample shop in shop.json, through the API, just as the admin panel would. It uses no
// other code from this repo, so the API must be running and the admin account must exist:
//   ADMIN_USERNAME=ankit ADMIN_PASSWORD='a long password' pnpm db:seed
//
// In shop.json, a product's sizes are "size": [MRP, price, stock], in rupees. The settings go to the
// API as they are, in paise. The picture of "Fresh Tomatoes" is photos/fresh-tomatoes.webp.
import { readFile } from "node:fs/promises";

const API = process.env.API_URL ?? "http://localhost:4000";
const { ADMIN_USERNAME: username, ADMIN_PASSWORD: password } = process.env;

const read = (file) => readFile(new URL(file, import.meta.url));
const fileName = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

function stop(message) {
  console.error(message);
  process.exit(1);
}

let token;
async function send(method, path, body) {
  const form = body instanceof FormData;
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...(token && { authorization: `Bearer ${token}` }),
      ...(body && !form && { "content-type": "application/json" }),
    },
    body: form ? body : JSON.stringify(body),
  }).catch(() => stop(`Can't reach the API at ${API}. Start it with: pnpm dev`));
  const reply = await res.json();
  if (!res.ok) stop(`${method} ${path} was refused: ${JSON.stringify(reply)}`);
  return reply;
}

async function upload(kind, file) {
  const form = new FormData();
  form.set("file", new Blob([await read(file)], { type: "image/webp" }), "photo.webp");
  return (await send("POST", `/admin/uploads?kind=${kind}`, form)).id;
}

if (!["localhost", "127.0.0.1"].includes(new URL(API).hostname))
  stop("The sample shop is only for an API on this computer, never for the live one.");
if (!username || !password)
  stop("Set ADMIN_USERNAME and ADMIN_PASSWORD, the same as for: pnpm admin:set");

token = (await send("POST", "/admin/auth/login", { client: "app", username, password }))
  .accessToken;
if ((await send("GET", "/admin/products")).items.length > 0)
  stop("The shop already has products, so nothing was added. The README says how to start again.");

const shop = JSON.parse(await read("shop.json"));

await send("PATCH", "/admin/settings", shop.settings);
for (const { pin, ...pincode } of shop.pincodes) {
  await send("POST", "/admin/pincodes", { ...pincode, addToAllProducts: false });
  await send("PATCH", `/admin/pincodes/${pincode.code}`, { pin });
}
for (const slot of shop.slots) await send("POST", "/admin/slots", slot);
for (const [sortOrder, name] of shop.banners.entries()) {
  const imageId = await upload("banner", `banners/${name}.webp`);
  await send("POST", "/admin/banners", { imageId, sortOrder });
}

for (const [sortOrder, { name, products }] of shop.categories.entries()) {
  const imageId = await upload("category", `photos/category-${fileName(name)}.webp`);
  const category = await send("POST", "/admin/categories", { name, imageId, sortOrder });
  const photos = await Promise.all(
    products.map((p) => upload("product", `photos/${fileName(p.name)}.webp`)),
  );
  for (const [index, p] of products.entries()) {
    await send("POST", "/admin/products", {
      name: p.name,
      description: `${p.name}, picked for daily use. Fresh stock, delivered by AnkitMart.`,
      categoryId: category.id,
      imageIds: [photos[index]],
      pincodes: p.pincodes ?? shop.pincodes.map((pincode) => pincode.code),
      isActive: !p.hidden,
      variants: Object.entries(p.sizes).map(([label, [mrp, price, stock]]) => ({
        label,
        mrp: mrp * 100,
        price: price * 100,
        stock,
        isActive: !p.off?.includes(label),
      })),
    });
  }
  console.log(`${name}: ${products.length} products`);
}
console.log("The sample shop is ready.");
