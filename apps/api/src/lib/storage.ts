// Uploaded images, kept in MinIO. It speaks Amazon's S3 protocol, so the client is Amazon's.
import {
  CreateBucketCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  NoSuchKey,
  NotFound,
  PutObjectCommand,
  paginateListObjectsV2,
  S3Client,
} from "@aws-sdk/client-s3";
import { config } from "../config.ts";

const Bucket = config.MINIO_BUCKET;

const s3 = new S3Client({
  endpoint: config.MINIO_URL,
  region: "us-east-1", // MinIO ignores it, but the client needs one
  forcePathStyle: true, // http://minio:9000/bucket, not http://bucket.minio:9000
  credentials: { accessKeyId: config.MINIO_USER, secretAccessKey: config.MINIO_PASSWORD },
  // Without these a request waits forever for a MinIO that doesn't answer.
  requestHandler: { connectionTimeout: 2000, requestTimeout: 10_000, throwOnRequestTimeout: true },
});

/** Checks that MinIO is up and the login works, and creates the bucket the first time. */
export async function connectStorage(): Promise<void> {
  try {
    await s3.send(new HeadBucketCommand({ Bucket }));
  } catch (err) {
    if (!(err instanceof NotFound)) throw err;
    await s3.send(new CreateBucketCommand({ Bucket }));
  }
}

export async function putFile(key: string, body: Buffer, contentType: string): Promise<void> {
  await s3.send(new PutObjectCommand({ Bucket, Key: key, Body: body, ContentType: contentType }));
}

/** The file's content, or undefined if there is no such file. */
export async function getFile(key: string): Promise<Buffer | undefined> {
  try {
    const { Body } = await s3.send(new GetObjectCommand({ Bucket, Key: key }));
    return Body && Buffer.from(await Body.transformToByteArray());
  } catch (err) {
    if (err instanceof NoSuchKey) return undefined;
    throw err;
  }
}

export async function fileExists(key: string): Promise<boolean> {
  try {
    await s3.send(new HeadObjectCommand({ Bucket, Key: key }));
    return true;
  } catch (err) {
    if (err instanceof NotFound) return false;
    throw err;
  }
}

/** Deletes every file whose key starts with `prefix`; "" empties the bucket. */
export async function deleteFiles(prefix: string): Promise<void> {
  for await (const page of paginateListObjectsV2({ client: s3 }, { Bucket, Prefix: prefix })) {
    const Objects = (page.Contents ?? []).map(({ Key }) => ({ Key }));
    if (!Objects.length) continue;
    const { Errors } = await s3.send(
      new DeleteObjectsCommand({ Bucket, Delete: { Objects, Quiet: true } }),
    );
    if (Errors?.length) throw new Error(`Couldn't delete ${Errors[0]?.Key}: ${Errors[0]?.Message}`);
  }
}
