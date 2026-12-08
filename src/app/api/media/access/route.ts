import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import {
  fileNameFromStorageKey,
  getPrivateFileBuffer,
  getShortLivedSignedUrl,
  guessMimeType,
} from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const authUser = await requireAuth();
    const { searchParams } = new URL(req.url);
    const key = searchParams.get("key")?.trim();
    const mode = searchParams.get("mode") || "stream"; // "stream" | "url"

    if (!key || key.includes("..")) {
      return NextResponse.json({ error: "Invalid file key" }, { status: 400 });
    }

    let authorized = authUser.role === "ADMIN";
    let fileName = "file";
    let mimeType = "application/octet-stream";

    // College ID cards: only the student who uploaded it and admins.
    // Checked on its own so no other record type can grant access to it.
    const isVerificationKey = key.startsWith("verifications/");
    if (isVerificationKey) {
      fileName = fileNameFromStorageKey(key);
      mimeType = guessMimeType(key);
      // Keys are namespaced "verifications/<ownerUserId>/..." at upload time,
      // and /api/user/verification only accepts the student's own keys.
      if (key.startsWith(`verifications/${authUser.id}/`)) {
        authorized = true;
      }
    }

    // Check RequestMedia authorization
    const reqMedia = isVerificationKey ? null : await prisma.requestMedia.findFirst({
      where: { storageKey: key },
      include: {
        requestRoom: {
          include: { invites: { select: { studentProfileId: true } } },
        },
      },
    });

    if (reqMedia) {
      fileName = reqMedia.fileName;
      mimeType = reqMedia.mimeType;
      const room = reqMedia.requestRoom;

      if (
        authUser.role === "CLIENT" &&
        authUser.clientProfileId === room.clientProfileId
      ) {
        authorized = true;
      } else if (authUser.role === "STUDENT" && authUser.studentProfileId) {
        if (room.participationMode === "ALL_PROVIDERS") {
          authorized = true;
        } else if (
          room.invites.some((i) => i.studentProfileId === authUser.studentProfileId)
        ) {
          authorized = true;
        }
      }
    }

    // Check ProposalAttachment authorization
    if (!isVerificationKey && !reqMedia) {
      const propAtt = await prisma.proposalAttachment.findFirst({
        where: { storageKey: key },
        include: {
          proposal: {
            include: {
              requestRoom: { select: { clientProfileId: true } },
            },
          },
        },
      });

      if (propAtt) {
        fileName = propAtt.fileName;
        mimeType = propAtt.mimeType;

        if (
          authUser.role === "STUDENT" &&
          authUser.studentProfileId === propAtt.proposal.studentProfileId
        ) {
          authorized = true;
        } else if (
          authUser.role === "CLIENT" &&
          authUser.clientProfileId === propAtt.proposal.requestRoom.clientProfileId
        ) {
          authorized = true;
        }
      }
    }

    // Check Portfolio sample authorization (publicly viewable to authenticated users)
    if (!isVerificationKey && !reqMedia && !authorized) {
      const portfolio = await prisma.portfolio.findFirst({
        where: { sampleStorageKey: key },
      });
      if (portfolio) {
        authorized = true;
      }
    }

    if (!authorized) {
      return NextResponse.json(
        { error: "Forbidden: You are not authorized to access this private file." },
        { status: 403 }
      );
    }

    if (mode === "url") {
      const signed = await getShortLivedSignedUrl(key, 120);
      if (signed) {
        return NextResponse.json({ url: signed, expiresInSeconds: 120 });
      }
      return NextResponse.json({
        url: `/api/media/access?key=${encodeURIComponent(key)}`,
      });
    }

    const fileObj = await getPrivateFileBuffer(key);
    if (!fileObj) {
      return NextResponse.json({ error: "File not found in storage" }, { status: 404 });
    }

    const totalSize = fileObj.buffer.length;
    const rangeHeader = req.headers.get("range");
    const resolvedType = fileObj.contentType || mimeType;

    // Support HTTP Range streaming for protected video playback
    if (rangeHeader) {
      const parts = rangeHeader.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : totalSize - 1;
      const chunk = fileObj.buffer.subarray(start, end + 1);

      return new NextResponse(new Uint8Array(chunk), {
        status: 206,
        headers: {
          "Content-Range": `bytes ${start}-${end}/${totalSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": chunk.length.toString(),
          "Content-Type": resolvedType,
          "Cache-Control": "private, no-store",
        },
      });
    }

    return new NextResponse(new Uint8Array(fileObj.buffer), {
      status: 200,
      headers: {
        "Content-Type": resolvedType,
        "Content-Length": totalSize.toString(),
        "Accept-Ranges": "bytes",
        "Content-Disposition": `inline; filename="${encodeURIComponent(fileName)}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error: any) {
    const status = error.message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
