// Fills the development database with a sample shop to click around in. Run from the repo root:
//   pnpm db:seed           adds it to an empty database
//   pnpm db:seed --fresh   deletes everything in the development database first
//   pnpm db:seed --banners replaces only the banners, keeping everything else
//   pnpm db:seed --photos  re-makes the sample products' and categories' photos, keeping everything else
// 100 products in 8 categories (the list is in catalog.ts), pincodes 400001 and 400005,
// delivery slots, banners, and settings with UPI and Express on. Never runs in production.
import { readFile, rm } from "node:fs/promises";
import { config, isProduction, mediaDir } from "@ankitmart/api/config.ts";
import { connectDb, disconnectDb } from "@ankitmart/api/lib/db.ts";
import { slugify } from "@ankitmart/api/lib/mongo.ts";
import {
  Banner,
  Category,
  Pincode,
  Product,
  Slot,
} from "@ankitmart/api/modules/catalog/catalog.models.ts";
import { saveImage } from "@ankitmart/api/modules/media/media.service.ts";
import { SettingsModel } from "@ankitmart/api/modules/settings/settings.model.ts";
import mongoose from "mongoose";
import sharp from "sharp";
import type { UploadKind } from "../shared/index.ts";
import { parseCatalog } from "./catalog.ts";
import { shopPhoto } from "./images.ts";
import { CREDITS_FILE, loadPhotos, PHOTOS } from "./photos.ts";
// Every model, so `--fresh` can rebuild all the indexes after emptying the database.
import "@ankitmart/api/modules/admin/admin.models.ts";
import "@ankitmart/api/modules/auth/admin.model.ts";
import "@ankitmart/api/modules/auth/session.model.ts";
import "@ankitmart/api/modules/orders/order.model.ts";
import "@ankitmart/api/modules/users/address.model.ts";
import "@ankitmart/api/modules/users/user.model.ts";

if (isProduction) {
  console.error("The seed script only runs in development.");
  process.exit(1);
}

const fresh = process.argv.includes("--fresh");
const host = new URL(config.MONGO_URL.replace(/^mongodb(\+srv)?:\/\//, "http://")).hostname;
if (fresh && !["localhost", "127.0.0.1", "[::1]"].includes(host)) {
  console.error(`--fresh only empties a database on this computer, not on ${host}.`);
  process.exit(1);
}

const escapeXml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** A simple picture: a coloured card with the product's name, like a label. */
async function picture(kind: UploadKind, title: string, color: string, width = 960, height = 960) {
  const words = title.split(" ");
  const half = Math.ceil(words.length / 2);
  const rows =
    width === height && words.length > 1
      ? [words.slice(0, half).join(" "), words.slice(half).join(" ")]
      : [title];
  // Fit the longest line inside the card (a bold sans-serif letter is about 0.6 em wide).
  const longest = Math.max(...rows.map((row) => row.length));
  const size = Math.round(Math.min((width * 0.72) / (longest * 0.6), height / (rows.length * 3.2)));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="#ffffff"/>
    <rect x="${width * 0.08}" y="${height * 0.08}" width="${width * 0.84}" height="${height * 0.84}" rx="${Math.min(width, height) * 0.08}" fill="${color}"/>
    ${rows
      .map(
        (row, i) =>
          `<text x="50%" y="${height / 2 + (i - (rows.length - 1) / 2) * size * 1.2}" font-family="sans-serif" font-weight="700" font-size="${size}" fill="#ffffff" text-anchor="middle" dominant-baseline="middle">${escapeXml(row)}</text>`,
      )
      .join("")}
  </svg>`;
  return saveImage(kind, await sharp(Buffer.from(svg)).png().toBuffer());
}

/** A sample photo, prepared as described in images.ts, then saved like an upload. */
async function photo(kind: UploadKind, buffer: Buffer, width: number, height: number) {
  return saveImage(kind, await shopPhoto(buffer, width, height));
}

/** Every sample product's and category's photo from Commons, by its key (see photos.ts). */
async function samplePhotos() {
  const keys = [
    ...catalog.products.map((p) => p.name),
    ...catalog.categories.map((c) => `category:${c.name}`),
  ];
  const photos = await loadPhotos(
    keys.flatMap((key) => PHOTOS[key] ?? []),
    960,
  );
  return (key: string) => {
    const title = PHOTOS[key];
    return title ? photos.get(title) : undefined;
  };
}

/**
 * `--photos`: gives the sample products and categories (found by slug) freshly prepared photos,
 * leaving orders, customers and everything else alone. Old image files stay, so past orders
 * still show theirs.
 */
async function replacePhotos() {
  const photoOf = await samplePhotos();
  let count = 0;
  for (const c of catalog.categories) {
    const real = photoOf(`category:${c.name}`);
    if (!real) continue;
    const imageId = await photo("category", real, 512, 512);
    count += (await Category.updateOne({ slug: slugify(c.name) }, { $set: { imageId } }))
      .modifiedCount;
  }
  for (const p of catalog.products) {
    const real = photoOf(p.name);
    if (!real) continue;
    const imageId = await photo("product", real, 960, 960);
    count += (await Product.updateOne({ slug: slugify(p.name) }, { $set: { imageIds: [imageId] } }))
      .modifiedCount;
  }
  console.log(`Replaced ${count} photos; everything else is unchanged.`);
}

/**
 * The demo banners: designed images in banners/, each a Commons photo (credited in
 * CREDITS.md) with its headline in the website's fonts. Each opens its category.
 */
const BANNERS = [
  { file: "vegetables", title: "Fresh vegetables for every meal", category: "fruits-vegetables" },
  { file: "staples", title: "Monthly staples in one order", category: "staples" },
  { file: "household", title: "Home cleaning essentials", category: "household" },
];

async function addBanners() {
  const image = (name: string) => readFile(new URL(`./banners/${name}.jpg`, import.meta.url));
  for (const [index, banner] of BANNERS.entries()) {
    await Banner.create({
      title: banner.title,
      mobileImageId: await saveImage("banner_mobile", await image(`${banner.file}-mobile`)),
      desktopImageId: await saveImage("banner_desktop", await image(`${banner.file}-desktop`)),
      link: { type: "category", value: banner.category },
      sortOrder: index,
    });
  }
}

const catalog = parseCatalog();

await connectDb();
try {
  if (fresh) {
    await mongoose.connection.dropDatabase();
    await rm(mediaDir, { recursive: true, force: true });
    await mongoose.connection.syncIndexes();
    console.log("Emptied the development database and its images.");
  }

  if (process.argv.includes("--banners")) {
    await Banner.deleteMany({});
    await addBanners();
    console.log(`Replaced the banners with the ${BANNERS.length} demo banners.`);
  } else if (process.argv.includes("--photos")) {
    await replacePhotos();
  } else if (await Product.exists({})) {
    console.log("The database already has products, so nothing was added.");
    console.log("To start again with the sample shop: pnpm db:seed --fresh");
  } else {
    await SettingsModel.updateOne(
      { key: "main" },
      {
        $set: {
          shopName: "AnkitMart",
          upiVpa: "ankitmart@okaxis",
          codEnabled: true,
          upiEnabled: true,
          expressEnabled: true,
          minOrderValue: 9900,
          deliveryFee: 2000,
          expressFee: 3000,
          storeOpen: true,
        },
      },
      { upsert: true },
    );
    const pincodes = ["400001", "400005"];
    await Pincode.create([
      // Pinned on the map, so "Detect my location" can match a phone's position to them.
      { code: "400001", area: "Fort", pin: { lat: 18.9322, lng: 72.8347 } },
      { code: "400005", area: "Colaba", pin: { lat: 18.9067, lng: 72.8147 } },
    ]);
    await Slot.create([
      { label: "7–9 AM", startTime: "07:00" },
      { label: "12–2 PM", startTime: "12:00" },
      { label: "5–7 PM", startTime: "17:00" },
      { label: "8–10 PM", startTime: "20:00" },
    ]);

    const photoOf = await samplePhotos();

    const categories = [];
    for (const [index, c] of catalog.categories.entries()) {
      const real = photoOf(`category:${c.name}`);
      const imageId = real
        ? await photo("category", real, 512, 512)
        : await picture("category", c.name.split(" ")[0] ?? c.name, c.color, 256, 256);
      categories.push(
        await Category.create({ name: c.name, slug: slugify(c.name), imageId, sortOrder: index }),
      );
    }

    process.stdout.write(`Adding ${catalog.products.length} products`);
    for (const p of catalog.products) {
      const category = categories[p.category];
      const color = catalog.categories[p.category]?.color ?? "#047857";
      if (!category) continue;
      await Product.create({
        name: p.name,
        slug: slugify(p.name),
        description: `${p.name}, picked for daily use. Fresh stock, delivered by AnkitMart.`,
        categoryId: category._id,
        imageIds: [
          await (photoOf(p.name)
            ? photo("product", photoOf(p.name) as Buffer, 960, 960)
            : picture("product", p.name, color)),
        ],
        pincodes: p.pincodes ?? pincodes,
        isActive: !p.hidden,
        variants: p.variants,
      });
      process.stdout.write(".");
    }
    process.stdout.write("\n");

    await addBanners();

    const shown = catalog.products.filter((p) => !p.hidden);
    const named = (test: (p: (typeof shown)[number]) => boolean) =>
      shown
        .filter(test)
        .map((p) => p.name)
        .join(", ");
    console.log(`
Added ${catalog.categories.length} categories, ${shown.length} products in the shop (and 1 hidden), ${BANNERS.length} banners,
4 delivery slots, and pincodes 400001 (Fort) and 400005 (Colaba). Things to check:
  Out of stock:      ${named((p) => p.variants.some((v) => v.stock === 0))}
  Only a few left:   ${named((p) => p.variants.some((v) => v.stock > 0 && v.stock <= 3 && v.isActive))}
  Only in 400005:    ${named((p) => p.pincodes?.includes("400005") === true && !p.pincodes.includes("400001"))}
  Only in 400001:    ${named((p) => p.pincodes?.includes("400001") === true && !p.pincodes.includes("400005"))}
  A size switched off: Basmati Rice 10 kg
  Hidden product:    Seasonal Strawberries (only the admin panel shows it)
  Minimum order ₹99, delivery fee ₹20, Express ₹30, UPI ID ankitmart@okaxis
${Object.keys(PHOTOS).length ? `\nPhotos: Wikimedia Commons. Who took each one: ${CREDITS_FILE}` : ""}
${fresh ? "\nThe admin account was deleted too. Create it again with pnpm admin:set (see the README)." : ""}`);
  }
} finally {
  await disconnectDb();
}
