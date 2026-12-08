import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

export type AllowedMediaCategory = "IMAGE" | "VIDEO" | "DOCUMENT" | "OTHER";

const ALLOWED_MIME_TYPES: Record<string, AllowedMediaCategory> = {
  "image/jpeg": "IMAGE",
  "image/png": "IMAGE",
  "image/webp": "IMAGE",
  "image/gif": "IMAGE",
  "video/mp4": "VIDEO",
  "video/webm": "VIDEO",
  "video/quicktime": "VIDEO",
  "application/pdf": "DOCUMENT",
  "text/plain": "DOCUMENT",
  "application/msword": "DOCUMENT",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCUMENT",
  "application/zip": "DOCUMENT",
};

const MAX_BYTES_BY_CATEGORY: Record<AllowedMediaCategory, number> = {
  IMAGE: 10 * 1024 * 1024, // 10 MB
  DOCUMENT: 15 * 1024 * 1024, // 15 MB
  VIDEO: 50 * 1024 * 1024, // 50 MB
  OTHER: 10 * 1024 * 1024,
};

const LOCAL_STORAGE_ROOT = path.join(process.cwd(), ".private-uploads");

function getS3Config() {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  const region = process.env.AWS_REGION || "us-east-1";
  const bucket = process.env.AWS_S3_BUCKET || "assets";

  if (!accessKeyId || !secretAccessKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Private object storage is not configured for production.");
    }
    return null;
  }

  return {
    bucket,
    client: new S3Client({
      region,
      endpoint: endpoint || undefined,
      forcePathStyle: true,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    }),
  };
}

export function validateUploadFile(mimeType: string, sizeBytes: number): {
  valid: boolean;
  mediaType?: AllowedMediaCategory;
  error?: string;
} {
  const mediaType = ALLOWED_MIME_TYPES[mimeType];
  if (!mediaType) {
    return {
      valid: false,
      error: `Unsupported file type (${mimeType}). Allowed: JPG, PNG, WebP, MP4, WebM, MOV, PDF, DOC, DOCX, TXT, ZIP.`,
    };
  }

  const maxSize = MAX_BYTES_BY_CATEGORY[mediaType];
  if (sizeBytes <= 0 || sizeBytes > maxSize) {
    return {
      valid: false,
      error: `File exceeds max size limit (${Math.round(maxSize / (1024 * 1024))} MB for ${mediaType.toLowerCase()}).`,
    };
  }

  return { valid: true, mediaType };
}

/** Images and PDFs accepted for a student's college ID card. */
export const VERIFICATION_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  txt: "text/plain",
};

/** Best-effort content type from a storage key's file extension. */
export function guessMimeType(storageKey: string): string {
  const ext = storageKey.split(".").pop()?.toLowerCase() || "";
  return MIME_BY_EXTENSION[ext] || "application/octet-stream";
}

/** Original file name from a storage key ("prefix/[owner/]uuid-name"). */
export function fileNameFromStorageKey(storageKey: string): string {
  const base = storageKey.split("/").pop() || "file";
  return base.replace(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i, "") || "file";
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100);
}

export async function uploadPrivateFile(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  prefix: "requests" | "proposals" | "portfolios" | "verifications";
  /** When set, the key is namespaced to this owner: prefix/ownerId/uuid-name. */
  ownerId?: string;
}): Promise<{ storageKey: string; provider: "s3" | "local" }> {
  const safeName = sanitizeFileName(params.fileName);
  const uniqueId = crypto.randomUUID();
  const ownerSegment = params.ownerId ? `${sanitizeFileName(params.ownerId)}/` : "";
  const storageKey = `${params.prefix}/${ownerSegment}${uniqueId}-${safeName}`;

  const s3Config = getS3Config();
  if (s3Config) {
    try {
      await s3Config.client.send(
        new PutObjectCommand({
          Bucket: s3Config.bucket,
          Key: storageKey,
          Body: params.buffer,
          ContentType: params.mimeType,
        })
      );
      return { storageKey, provider: "s3" };
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      console.warn("S3 private upload failed, falling back to local private store:", err);
    }
  }

  const fullPath = path.join(LOCAL_STORAGE_ROOT, storageKey);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, params.buffer);
  return { storageKey, provider: "local" };
}

export async function getPrivateFileBuffer(storageKey: string): Promise<{
  buffer: Buffer;
  contentType?: string;
} | null> {
  // Prevent path traversal
  const normalizedKey = storageKey.replace(/^\/+/, "");
  if (normalizedKey.includes("..")) {
    throw new Error("Invalid storage key");
  }

  const s3Config = getS3Config();
  if (s3Config) {
    try {
      const res = await s3Config.client.send(
        new GetObjectCommand({
          Bucket: s3Config.bucket,
          Key: normalizedKey,
        })
      );
      if (res.Body) {
        const bytes = await res.Body.transformToByteArray();
        return {
          buffer: Buffer.from(bytes),
          contentType: res.ContentType,
        };
      }
    } catch (err) {
      if (
        process.env.NODE_ENV === "production" &&
        !(err instanceof Error && (err.name === "NoSuchKey" || err.name === "NotFound"))
      ) {
        throw err;
      }
    }
  }

  const localPath = path.join(LOCAL_STORAGE_ROOT, normalizedKey);
  try {
    const buffer = await fs.readFile(localPath);
    return { buffer };
  } catch {
    return null;
  }
}

export async function getShortLivedSignedUrl(
  storageKey: string,
  expiresInSeconds = 120
): Promise<string | null> {
  const s3Config = getS3Config();
  if (!s3Config) return null;

  return getSignedUrl(
    s3Config.client,
    new GetObjectCommand({
      Bucket: s3Config.bucket,
      Key: storageKey.replace(/^\/+/, ""),
    }),
    { expiresIn: expiresInSeconds }
  );
}

export async function deletePrivateFile(storageKey: string): Promise<void> {
  const normalizedKey = storageKey.replace(/^\/+/, "");
  if (normalizedKey.includes("..")) return;

  const s3Config = getS3Config();
  if (s3Config) {
    try {
      await s3Config.client.send(
        new DeleteObjectCommand({
          Bucket: s3Config.bucket,
          Key: normalizedKey,
        })
      );
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
    }
  }

  const localPath = path.join(LOCAL_STORAGE_ROOT, normalizedKey);
  await fs.unlink(localPath).catch(() => {});
}
