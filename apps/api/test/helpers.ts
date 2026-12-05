// Builders for the tests: a logged-in customer or admin, and a small catalog.
import argon2 from "argon2";
import request from "supertest";
import { createApp } from "../src/app.ts";
import { Admin } from "../src/modules/auth/admin.model.ts";
import { Category, Pincode, Product } from "../src/modules/catalog/catalog.models.ts";
import { DEFAULT_SETTINGS, SettingsModel } from "../src/modules/settings/settings.model.ts";

const app = createApp();
export const api = () => request(app);

export const PINCODE = "400001";
export const OTHER_PINCODE = "400002";

/** Logs in a customer through the (mocked) Firebase phone login. */
export async function loginUser(phone = "+919876543210") {
  const res = await api()
    .post("/auth/firebase")
    .send({ idToken: `phone:${phone}`, client: "app" });
  if (res.status !== 200) throw new Error(`Login failed: ${JSON.stringify(res.body)}`);
  return {
    token: res.body.accessToken as string,
    refreshToken: res.body.refreshToken as string,
    userId: res.body.user.id as string,
  };
}

const ADMIN_PASSWORD = "admin-password-123";

export async function loginAdmin() {
  if (!(await Admin.exists({ username: "admin" }))) {
    await Admin.create({ username: "admin", passwordHash: await argon2.hash(ADMIN_PASSWORD) });
  }
  const res = await api()
    .post("/admin/auth/login")
    .send({ username: "admin", password: ADMIN_PASSWORD, client: "app" });
  if (res.status !== 200) throw new Error(`Admin login failed: ${JSON.stringify(res.body)}`);
  return { token: res.body.accessToken as string };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

/** The shop with one pincode, one category, and products with stock. */
export async function seedShop(settings: Partial<typeof DEFAULT_SETTINGS> = {}) {
  await SettingsModel.create({
    key: "main",
    ...DEFAULT_SETTINGS,
    ...settings,
  });
  await Pincode.create([
    { code: PINCODE, area: "Fort" },
    { code: OTHER_PINCODE, area: "Colaba" },
  ]);
  const category = await Category.create({ name: "Staples", slug: "staples" });

  const rice = await Product.create({
    name: "Basmati Rice",
    slug: "basmati-rice",
    categoryId: category._id,
    pincodes: [PINCODE],
    variants: [
      { label: "1 kg", mrp: 15000, price: 12000, stock: 10 },
      { label: "5 kg", mrp: 70000, price: 60000, stock: 1 },
    ],
  });
  const salt = await Product.create({
    name: "Salt",
    slug: "salt",
    categoryId: category._id,
    pincodes: [PINCODE, OTHER_PINCODE],
    variants: [{ label: "1 kg", mrp: 3000, price: 2800, stock: 5 }],
  });
  await Product.create({
    name: "Sugar",
    slug: "sugar",
    categoryId: category._id,
    pincodes: [OTHER_PINCODE],
    variants: [{ label: "1 kg", mrp: 5000, price: 4500, stock: 5 }],
  });

  return {
    category,
    rice,
    salt,
  };
}

export async function addAddress(token: string) {
  const res = await api()
    .post("/addresses")
    .set(bearer(token))
    .send({
      label: "Home",
      name: "Asha Rao",
      phone: "+919876543210",
      line1: "12 Marine Drive, Flat 3",
      pincode: PINCODE,
      location: { lat: 18.94, lng: 72.82 },
    });
  if (res.status !== 201) throw new Error(`Address failed: ${JSON.stringify(res.body)}`);
  return res.body.id as string;
}
