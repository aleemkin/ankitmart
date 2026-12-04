import { access } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, test } from "vitest";
import { mediaDir } from "../src/config.ts";
import { api, bearer, loginAdmin, PINCODE, seedShop } from "./helpers.ts";

describe("browsing", () => {
  test("pincode check", async () => {
    await seedShop();

    expect((await api().get(`/pincodes/check/${PINCODE}`)).body).toEqual({
      code: PINCODE,
      serviceable: true,
      area: "Fort",
    });
    expect((await api().get("/pincodes/check/110001")).body.serviceable).toBe(false);
    // The list of served areas, for picking a location by name.
    const areas = (await api().get("/pincodes")).body.items as { code: string }[];
    expect(areas.map((a) => a.code)).toContain(PINCODE);
    expect((await api().get("/pincodes/check/12")).status).toBe(400);
  });
});

describe("admin catalog", () => {
  test("a pincode can be added once", async () => {
    const admin = await loginAdmin();

    const res = await api()
      .post("/admin/pincodes")
      .set(bearer(admin.token))
      .send({ code: "400005", area: "Nariman Point" });
    const duplicate = await api()
      .post("/admin/pincodes")
      .set(bearer(admin.token))
      .send({ code: "400005", area: "Again" });

    expect(res.status).toBe(201);
    expect(duplicate.status).toBe(409);
  });

  test("a pincode pinned on the map is offered for Detect my location", async () => {
    await seedShop();
    const admin = await loginAdmin();
    const pin = { lat: 18.9322, lng: 72.8347 };

    const res = await api()
      .patch(`/admin/pincodes/${PINCODE}`)
      .set(bearer(admin.token))
      .send({ pin });
    const bad = await api()
      .patch(`/admin/pincodes/${PINCODE}`)
      .set(bearer(admin.token))
      .send({ pin: { lat: 200, lng: 0 } });
    const areas = (await api().get("/pincodes")).body.items as { code: string; pin: unknown }[];

    expect(res.status).toBe(200);
    expect(res.body.pin).toEqual(pin);
    expect(bad.status).toBe(400);
    expect(areas.find((a) => a.code === PINCODE)?.pin).toEqual(pin);
  });

  test("uploaded images are resized, saved as WebP and served with long caching", async () => {
    const admin = await loginAdmin();
    const photo = await sharp({
      create: { width: 1200, height: 800, channels: 3, background: "#ff8800" },
    })
      .jpeg()
      .toBuffer();

    const res = await api()
      .post("/admin/uploads?kind=product")
      .set(bearer(admin.token))
      .attach("file", photo, { filename: "rice.jpg", contentType: "image/jpeg" });

    expect(res.status).toBe(201);
    expect(res.body.id).toMatch(/^product\/[0-9a-f-]{36}$/);
    const small = path.join(mediaDir, `${res.body.id}-sm.webp`);
    await access(small);
    expect((await sharp(small).metadata()).width).toBe(320);

    const served = await api().get(`/media/${res.body.id}-lg.webp`);
    expect(served.status).toBe(200);
    expect(served.headers["cache-control"]).toBe("public, max-age=31536000, immutable");
  });

  test("files that aren't images are refused", async () => {
    const admin = await loginAdmin();

    const res = await api()
      .post("/admin/uploads?kind=product")
      .set(bearer(admin.token))
      .attach("file", Buffer.from("hello"), { filename: "a.txt", contentType: "text/plain" });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe("Please choose a JPEG, PNG or WebP image");
  });
});
