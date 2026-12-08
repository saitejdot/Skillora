"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function RequestsRedirectPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) {
      router.replace("/login");
      return;
    }
    router.replace(
      session.user.role === "STUDENT"
        ? "/dashboard/student/requests"
        : "/dashboard/client/requests"
    );
  }, [session, status, router]);

  return (
    <div className="py-20 flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
    </div>
  );
}
