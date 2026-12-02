import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { uploadPrivateFile, validateUploadFile } from "@/lib/storage";

export async function POST(req: Request) {
  try {
    const authUser = await requireAuth();

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const scope = (formData.get("scope") as string) || "requests";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Role check for upload scope
    if (scope === "requests" && authUser.role !== "CLIENT" && authUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only clients can upload Request Room media." },
        { status: 403 }
      );
    }
    if (
      (scope === "proposals" || scope === "portfolios") &&
      authUser.role !== "STUDENT" &&
      authUser.role !== "ADMIN"
    ) {
      return NextResponse.json(
        { error: "Only students can upload proposal or portfolio files." },
        { status: 403 }
      );
    }

    const validation = validateUploadFile(file.type, file.size);
    if (!validation.valid || !validation.mediaType) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const prefix =
      scope === "proposals"
        ? "proposals"
        : scope === "portfolios"
        ? "portfolios"
        : "requests";

    const uploaded = await uploadPrivateFile({
      buffer,
      fileName: file.name,
      mimeType: file.type,
      prefix,
    });

    return NextResponse.json(
      {
        fileName: file.name,
        storageKey: uploaded.storageKey,
        mimeType: file.type,
        mediaType: validation.mediaType,
        sizeBytes: file.size,
      },
      { status: 201 }
    );
  } catch (error: any) {
    const status = error.message === "Unauthorized" ? 401 : 500;
    return NextResponse.json(
      { error: error.message || "Upload failed" },
      { status }
    );
  }
}
