import React from "react";
import { PlusCircle, FileSpreadsheet, PhoneCall, ArrowRight } from "lucide-react";
import Link from "next/link";

export function HowItWorks() {
  const steps = [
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

  return (
    <section className="section bg-white">
      <div className="page-container">
        <div className="text-center max-w-2xl mx-auto">
          <span className="eyebrow">Built Around Request Rooms</span>
          <h2 className="section-title mt-3">How Skillora Works</h2>
          <p className="section-subtitle mt-3">
            From posting a requirement to unlocking verified student contact details in three transparent steps.
          </p>
        </div>

        <ol className="relative mt-12 grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
          {/* Connector line between the step markers (desktop) */}
          <div
            className="pointer-events-none absolute left-[16.66%] right-[16.66%] top-[3.125rem] hidden h-px bg-gradient-to-r from-emerald-200 via-emerald-300 to-emerald-200 md:block"
            aria-hidden
          />
          {steps.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.step}
                className="relative surface-card bg-slate-50 p-6 sm:p-7 flex flex-col items-center text-center"
              >
                <div className="relative flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white ring-[6px] ring-emerald-50 shadow-sm">
                  {item.step}
                </div>
                <div className="mt-5 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-700 ring-1 ring-inset ring-slate-200">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">
                  {item.description}
                </p>
              </li>
            );
          })}
        </ol>

        <div className="mt-10 text-center">
          <Link href="/dashboard/client/requests/new" className="link-arrow">
            Create your first Request Room
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
