import { access } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, test } from "vitest";
import { mediaDir } from "../src/config.ts";
import { api, bearer, loginAdmin } from "./helpers.ts";

describe("admin catalog", () => {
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
