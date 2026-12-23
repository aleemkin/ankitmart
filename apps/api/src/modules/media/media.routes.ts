import { Router } from "express";
import { z } from "zod";
import { UploadKind, UploadResult } from "#shared";
import { notFound } from "../../lib/errors.ts";
import { defineRoute } from "../../lib/route.ts";
import { getFile } from "../../lib/storage.ts";
import { previewUrl, saveImage } from "./media.service.ts";

export const mediaRouter = Router();

// Every image file has a new name, so browsers and the app can keep it for a year.
mediaRouter.get(/^\/media\/([a-z_]+\/[\w-]+\.webp)$/, async (req, res) => {
  const image = await getFile(req.params[0] as string);
  if (!image) throw notFound("Image");
  res.set("Cache-Control", "public, max-age=31536000, immutable").type("webp").send(image);
});

defineRoute(mediaRouter, {
  method: "post",
  path: "/admin/uploads",
  summary: "Upload an image (JPEG, PNG or WebP, up to 10 MB). Returns its id to save in a form",
  tags: ["Admin: catalog"],
  auth: "admin",
  query: z.object({ kind: UploadKind }),
  upload: "file",
  response: UploadResult,
  status: 201,
  handler: async ({ query, file }) => {
    // `upload` already refused a request without a file.
    const id = await saveImage(query.kind, file as Buffer);
    return { id, url: previewUrl(query.kind, id) };
  },
});
