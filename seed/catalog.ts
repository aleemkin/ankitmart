// The sample shop that `pnpm db:seed` adds. One product per line:
//   Name | size: MRP/price/stock, size: MRP/price/stock | notes
// Only every third product keeps its MRP above the price (on offer); the rest sell at MRP.
// Prices are in rupees. Notes, all optional:
//   only 400005   sold only in that pincode
//   off 10 kg     that size is switched off (not on sale)
//   hidden        the product is switched off (not in the shop)
// A line starting with "#" starts a category: # Name | colour of its pictures

const CATALOG = `
# Fruits & Vegetables | #16a34a
Fresh Tomatoes | 500 g: 30/24/40, 1 kg: 58/45/25
Onions | 1 kg: 45/38/50, 2 kg: 88/72/20
Potatoes | 1 kg: 40/32/60, 3 kg: 115/90/15
Bananas | 6 pcs: 50/42/30, 12 pcs: 98/80/12
Shimla Apples | 4 pcs: 160/139/18
Green Chillies | 100 g: 15/12/35
Coriander Leaves | 1 bunch: 20/15/25
Ginger | 250 g: 40/34/20
Garlic | 250 g: 70/60/22
Carrots | 500 g: 35/29/18
Cucumber | 500 g: 30/25/16
Lady Finger | 500 g: 40/34/14
Lemons | 6 pcs: 30/25/30
Alphonso Mangoes | 6 pcs: 600/499/8 | only 400005
Seasonal Strawberries | 200 g: 120/99/10 | hidden

# Dairy & Bread | #0284c7
Toned Milk | 500 ml: 28/28/80, 1 L: 56/54/40
Full Cream Milk | 500 ml: 34/34/50
Fresh Paneer | 200 g: 95/85/15, 500 g: 230/205/6
Curd | 400 g: 40/36/0
Salted Butter | 100 g: 58/56/25, 500 g: 285/270/8
Cheese Slices | 200 g: 150/135/12
Brown Bread | 400 g: 50/45/3
White Bread | 400 g: 40/38/20
Farm Eggs | 6 pcs: 48/42/30, 12 pcs: 94/82/15
Buttermilk | 500 ml: 25/22/20
Desi Ghee | 500 ml: 340/310/10, 1 L: 660/599/5
Pav Buns | 6 pcs: 30/28/18

# Staples | #b45309
Basmati Rice | 1 kg: 150/120/30, 5 kg: 700/599/8, 10 kg: 1350/1149/3 | off 10 kg
Sona Masoori Rice | 5 kg: 420/365/12
Whole Wheat Atta | 5 kg: 280/245/20, 10 kg: 540/469/6
Toor Dal | 1 kg: 180/159/25
Moong Dal | 1 kg: 160/139/18
Chana Dal | 1 kg: 110/95/22
Masoor Dal | 1 kg: 130/112/16
Rajma | 500 g: 95/85/14
Kabuli Chana | 500 g: 90/78/15
Poha | 500 g: 50/42/20
Sooji Rava | 500 g: 40/35/18
Besan | 500 g: 65/56/16
Sugar | 1 kg: 50/46/40, 5 kg: 245/225/10
Iodised Salt | 1 kg: 28/25/50

# Oils & Masalas | #c2410c
Sunflower Oil | 1 L: 165/142/18, 5 L: 790/685/4
Mustard Oil | 1 L: 180/158/14
Groundnut Oil | 1 L: 210/189/10
Turmeric Powder | 100 g: 35/30/30, 200 g: 68/58/15
Red Chilli Powder | 100 g: 45/39/28
Coriander Powder | 100 g: 32/28/25
Garam Masala | 100 g: 85/76/20
Cumin Seeds | 100 g: 70/62/22
Mustard Seeds | 100 g: 25/22/25
Kitchen King Masala | 100 g: 80/72/15
Tea Masala | 50 g: 60/55/12
Hing | 50 g: 95/88/10

# Snacks | #db2777
Salted Potato Chips | 52 g: 20/20/50, 150 g: 60/55/20
Masala Potato Chips | 52 g: 20/20/45
Marie Biscuits | 250 g: 35/30/40
Glucose Biscuits | 250 g: 30/27/45
Cream Biscuits | 120 g: 30/28/35
Aloo Bhujia | 200 g: 55/50/30, 400 g: 105/95/12
Moong Dal Namkeen | 200 g: 50/45/25
Roasted Peanuts | 200 g: 60/52/18
Instant Noodles | 70 g: 14/14/60, 4 pack: 56/52/20
Cornflakes | 475 g: 210/185/10
Rolled Oats | 1 kg: 199/175/12
Dark Chocolate | 100 g: 120/110/15
Peanut Butter | 340 g: 220/189/8
Mixed Fruit Jam | 500 g: 160/145/10

# Beverages | #7c3aed
Masala Chai Tea | 250 g: 140/125/22, 500 g: 270/239/10
Green Tea | 25 bags: 175/155/14
Instant Coffee | 100 g: 320/289/10
Filter Coffee | 200 g: 180/165/12 | only 400001
Mango Drink | 600 ml: 40/38/30
Orange Juice | 1 L: 120/105/15
Cola | 750 ml: 40/40/35, 2 L: 95/90/15
Lemon Soda | 600 ml: 35/33/25
Mineral Water | 1 L: 20/20/60
Coconut Water | 200 ml: 50/45/20
Rose Sharbat | 750 ml: 170/155/8
Malt Health Drink | 500 g: 290/265/10

# Personal Care | #0891b2
Bathing Soap | 4 x 100 g: 160/140/20
Shampoo | 180 ml: 160/145/15, 340 ml: 290/259/8
Toothpaste | 150 g: 110/99/25
Toothbrush | 2 pcs: 80/70/20
Coconut Hair Oil | 250 ml: 120/108/18
Hand Wash | 200 ml: 99/89/20
Face Wash | 100 ml: 175/159/12
Talcum Powder | 300 g: 210/189/10
Shaving Cream | 70 g: 85/78/12
Sanitary Pads | 15 pcs: 185/169/14
Body Lotion | 400 ml: 350/315/8

# Household | #0f766e
Dishwash Liquid | 500 ml: 110/99/25
Dishwash Bar | 3 x 200 g: 60/54/30
Detergent Powder | 1 kg: 135/118/30, 4 kg: 520/455/8
Floor Cleaner | 1 L: 190/169/15
Toilet Cleaner | 500 ml: 99/89/18
Glass Cleaner | 500 ml: 115/99/12
Garbage Bags | 30 pcs: 120/105/20
Aluminium Foil | 9 m: 99/89/15
Kitchen Towels | 2 rolls: 150/135/12
Mosquito Coils | 10 pcs: 45/42/20
Matchboxes | 10 boxes: 20/20/40
`;

interface SeedVariant {
  label: string;
  /** Paise. */
  mrp: number;
  /** Paise. */
  price: number;
  stock: number;
  isActive: boolean;
}

interface SeedProduct {
  category: number;
  name: string;
  variants: SeedVariant[];
  /** Pincodes it's sold in; undefined means every seeded pincode. */
  pincodes?: string[];
  hidden: boolean;
}

interface SeedCatalog {
  categories: { name: string; color: string }[];
  products: SeedProduct[];
}

/** Reads the list above. A line it can't read stops the seed with that line in the message. */
export function parseCatalog(text: string = CATALOG): SeedCatalog {
  const categories: SeedCatalog["categories"] = [];
  const products: SeedProduct[] = [];

  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line
      .replace(/^#\s*/, "")
      .split("|")
      .map((p) => p.trim());

    if (line.startsWith("#")) {
      const [name, color] = parts;
      if (!name || !color?.startsWith("#"))
        throw new Error(`Can't read the category line: ${line}`);
      categories.push({ name, color });
      continue;
    }

    const [name, sizes, notes = ""] = parts;
    if (!name || !sizes || categories.length === 0)
      throw new Error(`Can't read the product line: ${line}`);
    const off = notes.match(/off (.+)/)?.[1]?.trim();
    const only = notes
      .match(/only ([\d ]+)/)?.[1]
      ?.trim()
      .split(/\s+/);

    const variants = sizes.split(",").map((size) => {
      const match = size.trim().match(/^(.+):\s*(\d+)\/(\d+)\/(\d+)$/);
      if (!match) throw new Error(`Can't read the size "${size.trim()}" in: ${line}`);
      const [, label = "", mrp = "0", price = "0", stock = "0"] = match;
      return {
        label: label.trim(),
        mrp: Number(mrp) * 100,
        price: Number(price) * 100,
        stock: Number(stock),
        isActive: label.trim() !== off,
      };
    });

    // Only every third product is on offer, like a real shop; the rest sell at MRP.
    if (products.length % 3 !== 0) for (const v of variants) v.mrp = v.price;
    products.push({
      category: categories.length - 1,
      name,
      variants,
      ...(only && { pincodes: only }),
      hidden: /\bhidden\b/.test(notes),
    });
  }
  return { categories, products };
}
