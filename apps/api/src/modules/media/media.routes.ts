import express, { Router } from "express";
import { z } from "zod";
import { UploadKind, UploadResult } from "#shared";
import { mediaDir } from "../../config.ts";
import { defineRoute } from "../../lib/route.ts";
import { previewUrl, saveImage } from "./media.service.ts";

export const mediaRouter = Router();

// Every image file has a new name, so browsers and the app can keep it for a year.
mediaRouter.use(
  "/media",
  express.static(mediaDir, {
    maxAge: "365d",
    immutable: true,
    index: false,
    dotfiles: "deny",
    fallthrough: true,
  }),
);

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
    const id = await saveImage(query.kind, (file as NonNullable<typeof file>).buffer);
    return { id, url: previewUrl(query.kind, id) };
  },
});
