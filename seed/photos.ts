// Real photos for the sample shop, from Wikimedia Commons (free to use, with credit).
// `pnpm db:seed` downloads them once into seed/.cache/photos, with a CREDITS.md listing who took
// each one and under which licence. Without internet it uses generated pictures instead.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Which Commons file shows each product and category ("category:Name"). */
export const PHOTOS: Record<string, string> = {
  "Fresh Tomatoes": "File:Tomato je.jpg",
  Onions: "File:Red Onion on White.JPG",
  Potatoes: "File:Russet potato cultivar with sprouts.jpg",
  Bananas: "File:Bananas white background DS.jpg",
  "Shimla Apples": "File:Wet apple isolated on white.jpg",
  "Green Chillies": "File:Green chilli.jpg",
  "Coriander Leaves": "File:Bunches of coriander leaves.jpg",
  Ginger: "File:Ginger rhizomes.jpg",
  Garlic: "File:Garlic bulbs and cloves.jpg",
  Carrots: "File:Carrot-fb.jpg",
  Cucumber: "File:Cucumber BNC.jpg",
  "Lady Finger": "File:Quiabo.jpg",
  Lemons: "File:Lemon with white background.jpg",
  "Alphonso Mangoes": "File:Mango on a white background.png",
  "Seasonal Strawberries": "File:Garden strawberry (Fragaria × ananassa) single2.jpg",
  "Toned Milk": "File:Milk - olly claxton.jpg",
  "Full Cream Milk": "File:Milk bottle and two doughnuts.jpg",
  "Fresh Paneer": "File:Panir Paneer Indian cheese fresh.jpg",
  Curd: "File:Dahi Bhindi and Poli(Roti) alongside with Tak(Buttermilk).jpg",
  "Salted Butter": "File:Block of butter in butter dish.jpg",
  "Cheese Slices": "File:Osthyvel 20050723 001.jpg",
  "Brown Bread": "File:Breads of Moskovskaya Oblast. img 006.jpg",
  "White Bread": "File:Breads of Moskovskaya Oblast. img 008.jpg",
  "Farm Eggs": "File:6-Pack-Chicken-Eggs.jpg",
  Buttermilk: "File:Buttermilk glass (cropped).jpg",
  "Desi Ghee": "File:Butterschmalz-3.jpg",
  "Pav Buns": "File:Bhaji pav 2.jpg",
  "Basmati Rice": "File:Basmati Rice India, raw.jpg",
  "Sona Masoori Rice": "File:Uncooked ST25 rice on bamboo surface.jpg",
  "Whole Wheat Atta": "File:All-Purpose Flour (4107895947).jpg",
  "Toor Dal": "File:Split pigeon peas.jpg",
  "Moong Dal": "File:Green Moong Dal.jpg",
  "Chana Dal": "File:Chana Ko Dal.jpg",
  "Masoor Dal": "File:Red lentils Gogreen.jpg",
  Rajma: "File:Kidney beans 2.jpg",
  "Kabuli Chana": "File:Ordinary chickpeas in a ceramic bowl.jpg",
  Poha: "File:Flattened Rice (Poha) (49684434042).jpg",
  "Sooji Rava": "File:Sa semolina far.jpg",
  Besan: "File:Gram flour AvL.jpg",
  Sugar: "File:Sugar on a blue plate (close up).jpg",
  "Iodised Salt": "File:Salt shaker on white background.jpg",
  "Sunflower Oil": "File:Sunflower oil.jpg",
  "Mustard Oil": "File:Dune Aura Mustard oil bottle picture.jpg",
  "Groundnut Oil": "File:Peanut oil bottle.jpg",
  "Turmeric Powder": "File:Kunyit Bubuk.jpg",
  "Red Chilli Powder": "File:辣椒cayennepepper.png",
  "Coriander Powder": "File:Coriander Powder.jpg",
  "Garam Masala": "File:Cinnamomum verum spices.jpg",
  "Cumin Seeds": "File:Dried cumin seeds.jpg",
  "Mustard Seeds": "File:Mustard seeds 02.jpg",
  "Kitchen King Masala": "File:Garam Masala 1.jpg",
  "Tea Masala": "File:Amomum subulatum MHNT.BOT.2021.17.28.jpg",
  Hing: "File:Asafoetida resin (Iran).jpg",
  "Salted Potato Chips": "File:Potato-Chips.jpg",
  "Masala Potato Chips": "File:Potato Chips.jpg",
  "Marie Biscuits": "File:Packet of Monte Carlo Biscuits.jpg",
  "Glucose Biscuits": "File:Packet of Monte Carlo Biscuits.jpg",
  "Cream Biscuits": "File:Single Monte Carlo Biscuit (intact).jpg",
  "Aloo Bhujia":
    "File:Bikaneri bhujia in West Bengal, India, photographed by Yogabrata Chakraborty, on March 11, 2023.jpg",
  "Moong Dal Namkeen": "File:Bombaymix.jpg",
  "Roasted Peanuts": "File:Peanuts (1).png",
  "Instant Noodles": "File:Indomie Soto Spesial.jpg",
  Cornflakes: "File:Light gray ceramic bowl of honey cereals (4268971800).jpg",
  "Rolled Oats": "File:Rolled oats 2.jpg",
  "Dark Chocolate": "File:Malagos Chocolate white bg.jpg",
  "Peanut Butter": "File:Peanut butter glass 3.jpg",
  "Mixed Fruit Jam": "File:Jam jar, Kazakhstan.jpg",
  "Masala Chai Tea": "File:Assam-Tee SFTGFOP1.jpg",
  "Green Tea": "File:Maofeng green tea.jpg",
  "Instant Coffee": "File:Coffee bean transparent.png",
  "Filter Coffee": "File:Spilled coffee beans (Unsplash).jpg",
  "Mango Drink": "File:Himbukberry Seabuckthorn Pulp Juice.png",
  "Orange Juice": "File:Orange juice 1 edit1.jpg",
  Cola: "File:15-09-26-RalfR-WLC-0098 - Coca-Cola glass bottle (Germany).jpg",
  "Lemon Soda": "File:Lemonade 2.jpg",
  "Mineral Water": "File:Свалява 1.5 л.jpg",
  "Coconut Water": "File:Tender coconut image.jpg",
  "Rose Sharbat": "File:The Pop Shoppe, Cream Soda, Canada (reverse), 2026-03-05.jpg",
  "Malt Health Drink": "File:0732Cuisine food of Bulacan Baliuag 30.jpg",
  "Bathing Soap": "File:Клеопатра 150гр.jpg",
  Shampoo: "File:Shampoo Bottle made of PLA-Blend Bio-Flex.jpg",
  Toothpaste: "File:Toothpasteonbrush.jpg",
  Toothbrush: "File:Oral-B Pro 760 Black Edition 20220921 HOF04779.png",
  "Coconut Hair Oil":
    "File:Coconut oil bottle in the background of coconuts from Kaleeswari Farm.jpg",
  "Hand Wash": "File:Equate Citrus Burst Foaming Antibacterial Hand Wash 7.5 fl oz.png",
  "Face Wash": "File:Dettol products to review.jpg",
  "Talcum Powder": "File:4711 Talcum Puder BW 2025-07-05 17-49-38.jpg",
  "Shaving Cream":
    "File:Shaving software pics 011, Mühle Pinsel Sandalwood shaving cream (383447787).jpg",
  "Sanitary Pads": "File:Sanitary napkin, Carnation, Made in Taiwan.jpg",
  "Body Lotion": "File:Aveeno products on shelf.jpg",
  "Dishwash Liquid": "File:Afwasmiddel Una Aldi.JPG",
  "Dishwash Bar": "File:Savon d'Alep Laurier 12% - 3.jpg",
  "Detergent Powder": "File:Pralni prašek.JPG",
  "Floor Cleaner": "File:Filthy mop water in mop bucket, 7-Eleven.jpg",
  "Toilet Cleaner": "File:ToiletcleanersbyAlofok (4).JPG",
  "Glass Cleaner": "File:Cinnamon sanitizer (capped).jpg",
  "Garbage Bags": "File:Black garbage bag.jpg",
  "Aluminium Foil": "File:Folie 2007.jpg",
  "Kitchen Towels": "File:Roll of Paper Towels.jpg",
  "Mosquito Coils": "File:Mosquito coil.JPG",
  Matchboxes: "File:Match and match labels, 100 years ago.jpg",
  "category:Fruits & Vegetables": "File:Vegetables 2.jpg",
  "category:Dairy & Bread": "File:Різні види молочних продуктів українського виробництва.jpg",
  "category:Staples": "File:Food Portions (Team Nutrition) (20210902-FNS-UNC-0037).jpg",
  "category:Oils & Masalas": "File:Gewuerze 004 2024 08 10.jpg",
  "category:Snacks": "File:SnackfoodRackDF.JPG",
  "category:Beverages": "File:Beverage cans.jpg",
  "category:Personal Care": "File:Vegan toiletries and household products, August 2015.jpg",
  "category:Household":
    "File:Variety of car cleaning and care products in hardware store in Germany.jpg",
};

// Wikimedia asks automated clients to say who they are, and to go slowly.
const USER_AGENT = "AnkitMart-dev-seed/1.0 (sample data for local development)";
const API = "https://commons.wikimedia.org/w/api.php";
const cacheDir = fileURLToPath(new URL("./.cache/photos", import.meta.url));
/** Who took each sample photo, written next to the downloaded photos. */
export const CREDITS_FILE = path.join(cacheDir, "CREDITS.md");

interface Credit {
  title: string;
  author: string;
  license: string;
  page: string;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const fileFor = (title: string) =>
  path.join(cacheDir, `${createHash("sha1").update(title).digest("hex").slice(0, 16)}.jpg`);
const strip = (html = "") =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

async function get(url: string): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(30_000),
    });
    if (res.status !== 429 || attempt === 5) return res;
    await sleep(Number(res.headers.get("retry-after") ?? 0) * 1000 || 5000 * attempt);
  }
}

/**
 * The photos for these Commons files, from the cache or downloaded now. A photo that can't be
 * fetched is left out; the seed then draws a picture instead.
 */
export async function loadPhotos(titles: string[], width: number): Promise<Map<string, Buffer>> {
  await mkdir(cacheDir, { recursive: true });
  const creditsFile = path.join(cacheDir, "credits.json");
  const credits: Record<string, Credit> = JSON.parse(
    await readFile(creditsFile, "utf8").catch(() => "{}"),
  );
  const photos = new Map<string, Buffer>();
  const missing: string[] = [];
  for (const title of new Set(titles)) {
    const cached = await readFile(fileFor(title)).catch(() => null);
    if (cached) photos.set(title, cached);
    else missing.push(title);
  }
  if (missing.length === 0) return photos;

  process.stdout.write(`Downloading ${missing.length} photos from Wikimedia Commons`);
  try {
    for (let i = 0; i < missing.length; i += 50) {
      const batch = missing.slice(i, i + 50);
      const params = new URLSearchParams({
        action: "query",
        format: "json",
        formatversion: "2",
        titles: batch.join("|"),
        prop: "imageinfo",
        iiprop: "url|extmetadata",
        // Commons scales photos down to this width, never up.
        iiurlwidth: String(width),
        iiextmetadatafilter: "LicenseShortName|Artist",
      });
      const res = await get(`${API}?${params}`);
      if (!res.ok) throw new Error(`Commons answered ${res.status}`);
      const data = (await res.json()) as {
        query?: { pages?: { title: string; imageinfo?: Record<string, unknown>[] }[] };
      };
      for (const page of data.query?.pages ?? []) {
        const info = page.imageinfo?.[0] as
          | {
              url: string;
              thumburl?: string;
              descriptionurl: string;
              extmetadata?: Record<string, { value?: string }>;
            }
          | undefined;
        if (!info) continue;
        const image = await get(info.thumburl ?? info.url);
        if (!image.ok) continue;
        const buffer = Buffer.from(await image.arrayBuffer());
        await writeFile(fileFor(page.title), buffer);
        photos.set(page.title, buffer);
        credits[page.title] = {
          title: page.title,
          author: strip(info.extmetadata?.Artist?.value) || "Unknown",
          license: info.extmetadata?.LicenseShortName?.value ?? "See the file page",
          page: info.descriptionurl,
        };
        process.stdout.write(".");
        await sleep(400);
      }
    }
  } catch (err) {
    console.log(
      `\nCouldn't download every photo (${(err as Error).message}). Using pictures instead.`,
    );
  }
  process.stdout.write("\n");

  await writeFile(creditsFile, JSON.stringify(credits, null, 1));
  const lines = Object.values(credits)
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((c) => `- [${c.title.replace(/^File:/, "")}](${c.page}) by ${c.author}, ${c.license}`);
  await writeFile(
    CREDITS_FILE,
    `# Sample shop photos\n\nFrom Wikimedia Commons, used for local development only.\n\n${lines.join("\n")}\n`,
  );
  return photos;
}
