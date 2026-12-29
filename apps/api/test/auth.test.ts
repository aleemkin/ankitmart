import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { decodeJwt } from "jose";
import mongoose from "mongoose";
import { describe, expect, test } from "vitest";
import { Admin } from "../src/modules/auth/admin.model.ts";
import { Session } from "../src/modules/auth/session.model.ts";
import { AdminLocation } from "../src/modules/tracking/location.model.ts";
import { User } from "../src/modules/users/user.model.ts";
import { api, bearer, loginAdmin, loginUser } from "./helpers.ts";

describe("customer login", () => {
  test("the first login creates the account and asks for a name", async () => {
    const res = await api()
      .post("/auth/firebase")
      .send({ idToken: "phone:+919876543210", client: "app" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      user: { phone: "+919876543210", name: "" },
      needsName: true,
    });
    expect(res.body.refreshToken).toEqual(expect.any(String));

    await api().patch("/me").set(bearer(res.body.accessToken)).send({ name: "Asha" });
    const again = await loginUser();
    expect(again.userId).toBe(res.body.user.id);
  });

  test("one account per phone number, even from a new Firebase account", async () => {
    const first = await loginUser("+919876543210");
    // Such as after the app is reinstalled: Firebase gives the same number a new id.
    const res = await api()
      .post("/auth/firebase")
      .send({ idToken: "phone:+919876543210:another-firebase-uid", client: "app" });

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(first.userId);
    expect(await User.countDocuments({ phone: "+919876543210" })).toBe(1);
    // A different number is a different customer.
    expect((await loginUser("+919876543211")).userId).not.toBe(first.userId);
  });

  test("the website gets the refresh token as an httpOnly cookie, not in the body", async () => {
    const res = await api()
      .post("/auth/firebase")
      .send({ idToken: "phone:+919876543210", client: "web" });
    const cookie = res.headers["set-cookie"]?.[0] ?? "";

    expect(res.body.refreshToken).toBeUndefined();
    expect(cookie).toMatch(/^am_rt=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);

    const refreshed = await api()
      .post("/auth/refresh")
      .set("Cookie", cookie)
      .send({ client: "web" });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.accessToken).toEqual(expect.any(String));
  });

  test("logging out ends the session at once", async () => {
    const user = await loginUser();
    expect((await api().get("/me").set(bearer(user.token))).status).toBe(200);

    await api().post("/auth/logout").send({ client: "app", refreshToken: user.refreshToken });

    expect((await api().get("/me").set(bearer(user.token))).status).toBe(401);
    const refresh = await api()
      .post("/auth/refresh")
      .send({ client: "app", refreshToken: user.refreshToken });
    expect(refresh.status).toBe(401);
  });

  test("a non-Indian number can't log in", async () => {
    const res = await api()
      .post("/auth/firebase")
      .send({ idToken: "phone:+14155550100", client: "app" });

    expect(res.status).toBe(403);
  });

  test("a blocked customer is logged out and can't log back in", async () => {
    const user = await loginUser();
    const admin = await loginAdmin();

    await api()
      .patch(`/admin/customers/${user.userId}`)
      .set(bearer(admin.token))
      .send({ isBlocked: true });

    expect((await api().get("/me").set(bearer(user.token))).status).toBe(401);
    const login = await api()
      .post("/auth/firebase")
      .send({ idToken: "phone:+919876543210", client: "app" });
    expect(login.status).toBe(403);
    expect(login.body.error.code).toBe("ACCOUNT_BLOCKED");
  });
});

describe("admin login", () => {
  test("a wrong password is refused", async () => {
    await loginAdmin();
    const res = await api()
      .post("/admin/auth/login")
      .send({ username: "admin", password: "wrong-password", client: "web" });

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe("Wrong username or password");
  });

  test("capitals in the username don't matter, in the password they do", async () => {
    await loginAdmin();
    const login = (username: string, password: string) =>
      api().post("/admin/auth/login").send({ username, password, client: "app" });
    expect((await login("Admin", "admin-password-123")).body.admin.username).toBe("admin");
    expect((await login("admin", "Admin-password-123")).status).toBe(401);
  });

  test("logging out stops this phone's location sharing, and no other's", async () => {
    await loginAdmin();
    const login = async () =>
      (
        await api()
          .post("/admin/auth/login")
          .send({ username: "admin", password: "admin-password-123", client: "app" })
      ).body as { accessToken: string; refreshToken: string };
    const logout = (phone: { refreshToken: string }) =>
      api().post("/admin/auth/logout").send({ client: "app", refreshToken: phone.refreshToken });
    const [sharing, other] = [await login(), await login()];
    const { sid } = decodeJwt(sharing.accessToken);
    await AdminLocation.create({
      key: "main",
      sessionId: String(sid),
      lat: 18.94,
      lng: 72.82,
      isSharing: true,
    });

    expect((await logout(other)).status).toBe(200);
    expect(await AdminLocation.findOne().lean()).toMatchObject({ isSharing: true });
    expect((await logout(sharing)).status).toBe(200);
    expect(await AdminLocation.findOne().lean()).toMatchObject({ isSharing: false });
  });

  test("customer and admin tokens only open their own routes", async () => {
    const user = await loginUser();
    const admin = await loginAdmin();

    expect((await api().get("/admin/settings").set(bearer(user.token))).status).toBe(401);
    expect((await api().get("/me").set(bearer(admin.token))).status).toBe(401);
    expect((await api().get("/admin/settings").set(bearer(admin.token))).status).toBe(200);
    expect((await api().get("/admin/settings")).status).toBe(401);
  });

  test("the admin's website cookie is separate from the customer's", async () => {
    await loginAdmin();
    const res = await api()
      .post("/admin/auth/login")
      .send({ username: "admin", password: "admin-password-123", client: "web" });
    const cookie = res.headers["set-cookie"]?.[0] ?? "";

    expect(cookie).toMatch(/^am_admin_rt=/);
    const asCustomer = await api()
      .post("/auth/refresh")
      .set("Cookie", cookie.replace("am_admin_rt", "am_rt"))
      .send({ client: "web" });
    expect(asCustomer.status).toBe(401);

    const asAdmin = await api()
      .post("/admin/auth/refresh")
      .set("Cookie", cookie)
      .send({ client: "web" });
    expect(asAdmin.status).toBe(200);
  });
});

describe("the set-admin script", () => {
  const run = (vars: Record<string, string>) => {
    const { host, port, name } = mongoose.connection;
    return promisify(execFile)(
      process.execPath,
      [fileURLToPath(new URL("../src/scripts/set-admin.ts", import.meta.url))],
      {
        env: {
          ...process.env,
          NODE_ENV: "test",
          MONGO_URL: `mongodb://${host}:${port}/${name}?directConnection=true`,
          ADMIN_USERNAME: "ankit",
          ...vars,
        },
      },
    );
  };

  test("a new password logs every phone out, with its messages and its location", async () => {
    await loginAdmin();
    await Admin.updateOne({}, { $set: { fcmTokens: ["token-of-the-lost-phone"] } });
    await AdminLocation.create({ key: "main", lat: 18.94, lng: 72.82, isSharing: true });

    const { stdout } = await run({ ADMIN_PASSWORD: "a-new-password-1" });
    expect(stdout).toContain("Admin updated: ankit. Logged out of 1 device(s).");
    expect(await Session.countDocuments()).toBe(0);
    expect(await Admin.findOne().lean()).toMatchObject({ username: "ankit", fcmTokens: [] });
    expect(await AdminLocation.findOne().lean()).toMatchObject({ isSharing: false });
  });

  test("the password printed in the guide is refused in production", async () => {
    const production = {
      NODE_ENV: "production",
      CORS_ORIGINS: "https://shop.test",
      PUBLIC_API_URL: "https://api.shop.test",
      MINIO_URL: "http://localhost:9000",
      MINIO_PASSWORD: "x".repeat(16),
      JWT_SECRET: "x".repeat(32),
      FIREBASE_PROJECT_ID: "shop",
      GOOGLE_APPLICATION_CREDENTIALS: "/not-read-here",
    };
    for (const ADMIN_PASSWORD of ["a long password", "your own password"]) {
      await expect(run({ ...production, ADMIN_PASSWORD })).rejects.toMatchObject({
        code: 1,
        stderr: expect.stringContaining("Choose your own password.") as string,
      });
    }
    expect(await Admin.countDocuments()).toBe(0);
  });
});
