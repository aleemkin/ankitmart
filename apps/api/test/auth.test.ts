import { describe, expect, test } from "vitest";
import { User } from "../src/modules/users/user.model.ts";
import { api, bearer, loginUser } from "./helpers.ts";

describe("customer login", () => {
  test("the first login creates the account", async () => {
    const res = await api()
      .post("/auth/firebase")
      .send({ idToken: "phone:+919876543210", client: "app" });

    expect(res.status).toBe(200);
    expect(res.body.user.phone).toBe("+919876543210");
    expect(res.body.refreshToken).toEqual(expect.any(String));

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
});
