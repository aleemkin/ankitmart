// Builders for the tests: a logged-in customer or admin.
import argon2 from "argon2";
import request from "supertest";
import { createApp } from "../src/app.ts";
import { Admin } from "../src/modules/auth/admin.model.ts";
import { Pincode } from "../src/modules/catalog/catalog.models.ts";

const app = createApp();
export const api = () => request(app);

export const PINCODE = "400001";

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

/** The shop with one pincode. */
export async function seedShop() {
  await Pincode.create({ code: PINCODE, area: "Fort" });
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
