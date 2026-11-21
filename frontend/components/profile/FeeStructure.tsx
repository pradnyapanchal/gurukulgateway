"use client";

import { Fragment, useState, useEffect, useMemo, type ReactNode } from "react";
import Reveal from "@/components/home/Reveal";
import type { ListedSchool } from "@/components/schools/types";
import { feeGroups, feeSummary, formatINR, SESSIONS } from "./data";
import { AnimatedNumber } from "./motion";
import { IconChevronDown, IconDownload, IconInfo } from "./ProfileIcons";
import { useToast } from "./Toast";
import { OUTLINE_BTN, PANEL, PanelHeading, SECTION, SUBTITLE_TOP } from "./ui";

const COLS = "px-[1.1rem] py-3.5";
const DEFAULT_FEES_NOTE =
  "Fees shown are approximate for {session}. Please confirm the latest schedule with the school.";

export default function FeeStructure({
  school,
}: Readonly<{ school: ListedSchool }>) {
  const say = useToast();
  const [session, setSession] = useState<string>("2027-2028");
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [dynamicFees, setDynamicFees] = useState<any[] | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored =
        localStorage.getItem(`school_class_fees_${school.id}`) ||
        localStorage.getItem(`school_class_fees_${school.slug}`);
      if (stored) {
        setDynamicFees(JSON.parse(stored));
      }
    } catch {}

    const handleSync = () => {
      try {
        const stored =
          localStorage.getItem(`school_class_fees_${school.id}`) ||
          localStorage.getItem(`school_class_fees_${school.slug}`);
        if (stored) {
          setDynamicFees(JSON.parse(stored));
        }
      } catch {}
    };

    window.addEventListener("gurukul_school_fees_changed", handleSync);
    return () => window.removeEventListener("gurukul_school_fees_changed", handleSync);
  }, [school.id, school.slug]);

  const effectiveSchool = useMemo<ListedSchool>(() => {
    if (dynamicFees && Array.isArray(dynamicFees) && dynamicFees.length > 0) {
      return {
        ...school,
        classFees: dynamicFees.map((f: any) => ({
          session: f.session || session,
          cls: f.className || f.cls,
          annualFee: Number(f.annualFee) || 0,
          monthlyFee: Number(f.monthlyFee) || Math.round((Number(f.annualFee) || 0) / 12),
          oneTimeFee: Number(f.oneTimeFee) || 0,
          applyBy: f.applyBy || "",
          open: f.open !== false,
          minAge: f.minAge || "",
          ageAsOn: f.ageAsOn || "",
        })),
      };
    }
    return school;
  }, [school, dynamicFees, session]);

  const groups = feeGroups(effectiveSchool, session);
  const sum = feeSummary(effectiveSchool);
  const onRequest = effectiveSchool.feeMax === 0;
  const monthlyOnce = effectiveSchool.feeMin === effectiveSchool.feeMax && !onRequest;
  const yearlyOnce = monthlyOnce;
  const feesNote = (effectiveSchool.feesNote?.trim() || DEFAULT_FEES_NOTE).replaceAll(
    "{session}",
    session,
  );

  /** Saves the fee table as a spreadsheet-friendly CSV. */
  const download = () => {
    const lines = ["Class,Monthly fee (INR),Yearly fee (INR)"];
    for (const g of groups)
      for (const r of g.rows)
        lines.push(
          `${r.cls},${onRequest ? "On request" : r.monthly},${onRequest ? "On request" : r.yearly}`,
        );
    const url = URL.createObjectURL(
      new Blob([lines.join("\n")], { type: "text/csv" }),
    );
    const a = Object.assign(document.createElement("a"), {
      href: url,
      download: `${school.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-fees-${session}.csv`,
    });
    a.click();
    URL.revokeObjectURL(url);
    say("Fee table downloaded");
  };

  const stat = (label: string, node: ReactNode) => (
    <div className="bg-white px-5 py-3.5 transition-colors duration-200 hover:bg-[#fafbff]">
      <dt className="text-[0.796rem] font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 text-[1.305rem] font-bold leading-tight text-[#0e1f4d]">
        {node}
      </dd>
    </div>
  );

  return (
    <section id="fee-structure" className={SECTION}>
      <Reveal>
        <div className={PANEL}>
          <PanelHeading
            icon={
              <span className="text-[0.989rem] font-bold leading-none">₹</span>
            }
            title="Fee Structure"
            tint="#fdf1d2"
            color="#c9871a"
          />
          <p className={SUBTITLE_TOP}>
            What the school charges, class by class. Confirm the latest figures
            with the school.
          </p>

          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <label className="block">
              <span className="block text-[0.83rem] text-slate-600">
                Academic session
              </span>
              <select
                value={session}
                onChange={(e) => setSession(e.target.value)}
                className="mt-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[0.87rem] font-medium text-[#0e1f4d] transition hover:border-[#3441d6] focus:border-[#3441d6] focus:outline-none focus:ring-4 focus:ring-[#3441d6]/15"
              >
                {SESSIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={download}
              className={`${OUTLINE_BTN} btn-shine btn-shine-dark flex items-center gap-2.5`}
            >
              <IconDownload className="h-[1.15rem] w-[1.15rem]" />
              Download fees
            </button>
          </div>

          <dl className="mt-5 grid overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-3 sm:gap-px">
            {school.type === "Boarding School" ?
              <>
                {stat(
                  "Annual fee (boarding)",
                  yearlyOnce ?
                    <AnimatedNumber value={school.feeMax} format="inr" />
                  : sum.yearly,
                )}
                {stat(
                  "Approx. monthly",
                  monthlyOnce ?
                    <AnimatedNumber
                      value={groups[0]?.rows[0]?.monthly ?? 0}
                      format="inr"
                    />
                  : sum.monthly,
                )}
              </>
            : <>
                {stat(
                  "Monthly fee",
                  monthlyOnce ?
                    <AnimatedNumber
                      value={groups[0]?.rows[0]?.monthly ?? 0}
                      format="inr"
                    />
                  : sum.monthly,
                )}
                {stat(
                  "Approx. yearly",
                  yearlyOnce ?
                    <AnimatedNumber value={school.feeMax} format="inr" />
                  : sum.yearly,
                )}
              </>
            }
            {stat(
              "Classes covered",
              <AnimatedNumber value={sum.classes} format="plain" />,
            )}
          </dl>

          <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[40rem] table-fixed border-collapse">
              <colgroup>
                <col className="w-[28%]" />
                <col className="w-[21%]" />
                <col className="w-[21%]" />
                <col className="w-[30%]" />
              </colgroup>
              <thead className="bg-[#eaf1fe] text-[0.796rem] font-semibold uppercase tracking-wide text-slate-700">
                <tr>
                  <th scope="col" className={`${COLS} text-left`}>
                    Class
                  </th>
                  <th scope="col" className={`${COLS} text-right`}>
                    Monthly
                  </th>
                  <th scope="col" className={`${COLS} text-right`}>
                    Yearly
                  </th>
                  <th scope="col" className={`${COLS} text-right`}>
                    Fee heads
                  </th>
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => (
                  <Fragment key={g.label}>
                    <tr className="bg-[#f3f6fc]">
                      <th
                        colSpan={4}
                        scope="colgroup"
                        className="px-[1.1rem] py-2 text-left text-[0.762rem] font-semibold uppercase tracking-wide text-slate-500"
                      >
                        {g.label}
                      </th>
                    </tr>
                    {g.rows.map((r) => {
                      const open = openRow === r.cls;
                      return (
                        <Fragment key={r.cls}>
                          <tr className="border-t border-slate-200 transition-colors hover:bg-[#fafbff]">
                            <th
                              scope="row"
                              className="px-[1.1rem] py-3 text-left text-[0.91rem] font-bold text-[#0e1f4d]"
                            >
                              {r.cls}
                            </th>
                            <td className="px-[1.1rem] py-3 text-right text-[0.91rem] text-slate-800">
                              {onRequest ? "On request" : formatINR(r.monthly)}
                            </td>
                            <td className="px-[1.1rem] py-3 text-right text-[0.91rem] text-slate-800">
                              {onRequest ? "On request" : formatINR(r.yearly)}
                            </td>
                            <td className="px-[1.1rem] py-3 text-right">
                              <button
                                type="button"
                                aria-expanded={open}
                                onClick={() => setOpenRow(open ? null : r.cls)}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1 text-[0.83rem] font-semibold text-[#3441d6] transition duration-200 hover:border-[#3441d6] hover:bg-[#f3f5ff] active:scale-95"
                              >
                                Details
                                <IconChevronDown
                                  className={`h-3.5 w-3.5 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
                                />
                              </button>
                            </td>
                          </tr>
                          <tr aria-hidden={!open}>
                            <td colSpan={4} className="p-0">
                              <div
                                className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                              >
                                <div className="min-h-0 overflow-hidden">
                                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-slate-200 bg-[#fafbff] px-[1.1rem] py-3">
                                    <p className="text-[0.807rem] text-slate-600">
                                      The itemised fee heads for {r.cls} are
                                      shared by the school.
                                    </p>
                                    <button
                                      type="button"
                                      tabIndex={open ? 0 : -1}
                                      onClick={() =>
                                        say(
                                          `We'll ask ${school.name} for the ${r.cls} fee heads`,
                                        )
                                      }
                                      className="rounded-lg bg-[#3441d6] px-4 py-1.5 text-[0.83rem] font-semibold text-white transition duration-200 hover:bg-[#2a35b8] active:scale-95"
                                    >
                                      Request fee heads
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        </Fragment>
                      );
                    })}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* <p className="mt-4 flex items-center gap-3 rounded-lg border border-[#f1dd96] bg-[#fff8dc] px-4 py-3 text-[0.807rem] text-[#6b4a05]">
            <IconInfo className="h-[1.1rem] w-[1.1rem] shrink-0 text-[#c9871a]" />
            Fees shown are approximate for {session}. Please confirm the latest schedule with the school.
          </p> */}

          <p className="mt-4 flex items-center gap-3 whitespace-pre-line rounded-lg border border-[#f1dd96] bg-[#fff8dc] px-4 py-3 text-[0.807rem] text-[#6b4a05]">
            <IconInfo className="h-[1.1rem] w-[1.1rem] shrink-0 text-[#c9871a]" />
            {feesNote}
          </p>
        </div>
      </Reveal>
    </section>
  );
}
