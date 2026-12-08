import React from "react";
import Link from "next/link";
import { PlusCircle, FileSpreadsheet, PhoneCall, ArrowRight } from "lucide-react";
import type { AppRole } from "@/lib/roles";
import { RequestRoomCta } from "@/components/auth/request-room-cta";

const STEPS = [
  {
    step: "01",
    title: "Browse Talent & Open a Request Room",
    description:
      "Explore verified Indian students across 10 categories. Create a private Request Room with your ₹ INR budget, requirements, and reference files — open to all eligible providers or specific selected students.",
    icon: PlusCircle,
  },
  {
    step: "02",
    title: "Compare Private Proposals",
    description:
      "Eligible students submit confidential proposals detailing their idea, approach, ₹ quotation, and timeline. Competing quotes remain completely hidden from other students.",
    icon: FileSpreadsheet,
  },
  {
    step: "03",
    title: "Select & Unlock Direct Contact",
    description:
      "Accept the student whose approach fits your needs best. Skillora unlocks email and mobile numbers for both parties so you collaborate directly.",
    icon: PhoneCall,
  },
];

export function HowItWorks({ serverRole }: { serverRole?: AppRole | null }) {
  return (
    <section id="how-it-works" className="section scroll-mt-20 bg-white">
      <div className="page-container">
        <div className="section-head">
          <span className="eyebrow eyebrow-star">Built around Request Rooms</span>
          <div>
            <h2 className="section-title max-w-3xl">
              How Skillora works, <span className="display-accent">in three steps.</span>
            </h2>
            <p className="section-subtitle mt-4 max-w-2xl">
              From posting a requirement to unlocking verified student contact details in three transparent steps.
            </p>
          </div>
        </div>

        <ol className="mt-12 grid grid-cols-1 gap-2 rounded-[28px] bg-surface p-2 sm:gap-3 sm:p-3 md:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.step}
                className="flex flex-col rounded-[22px] border border-slate-200/50 bg-white p-6 sm:p-8"
              >
                <div className="flex items-center justify-between">
                  <span className="tag-mono">{`[ step ${item.step} ]`}</span>
                  <span className="icon-tile bg-surface">
                    <Icon className="h-5 w-5" />
                  </span>
                </div>
                <h3 className="mt-10 text-lg font-medium leading-snug tracking-[-0.025em] text-slate-900 sm:text-xl">
                  {item.title}
                </h3>
                <p className="mt-3 text-[13.5px] leading-relaxed text-ink-muted">
                  {item.description}
                </p>
              </li>
            );
          })}
        </ol>

        <div className="mt-10 flex justify-center">
          <RequestRoomCta serverRole={serverRole} dashboardFallbackClassName="link-arrow">
            <Link href="/dashboard/client/requests/new" className="link-arrow">
              Create your first Request Room
              <ArrowRight className="h-4 w-4" />
            </Link>
          </RequestRoomCta>
        </div>
      </div>
    </section>
  );
}
