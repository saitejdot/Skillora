"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function DashboardRedirectPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) {
      router.replace("/login");
      return;
    }
    if (session.user.role === "ADMIN") {
      router.replace("/admin");
    } else if (session.user.role === "STUDENT") {
      router.replace("/dashboard/student");
    } else {
      router.replace("/dashboard/client");
    }
  }, [session, status, router]);

  return (
    <div className="py-20 flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
    </div>
  );
}
