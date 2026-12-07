"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { triggerHaptic } from "@/lib/telegram-webapp";
import type { PrepTopic } from "./types";

interface PrepAssistantProps {
  enabled: boolean;
  topics: PrepTopic[];
  disclaimerText: string;
}

function pluralAnswers(count: number): string {
  const mod100 = count % 100;
  const mod10 = count % 10;
  if (mod100 >= 11 && mod100 <= 14) return `${count} ответов`;
  if (mod10 === 1) return `${count} ответ`;
  if (mod10 >= 2 && mod10 <= 4) return `${count} ответа`;
  return `${count} ответов`;
}

export function PrepAssistant({ enabled, topics, disclaimerText }: PrepAssistantProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const showTopics = enabled && topics.length > 0;

  return (
    <section aria-labelledby={showTopics ? "prep-heading" : undefined} className="mt-6 space-y-3">
      {showTopics && (
        <div className="rounded-[26px] border border-[#26310E]/10 bg-white p-4 shadow-[0_16px_34px_-22px_rgba(31,38,18,0.18)]">
          <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF1D6] text-[#334014]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 id="prep-heading" className="text-[15px] font-semibold text-[#1F2612]">
                Подготовка к сеансу
              </h2>
            </div>
            <span className="text-xs font-medium text-[#4E553D]">{pluralAnswers(topics.length)}</span>
          </div>

          <div className="divide-y divide-[#26310E]/8">
            {topics.map((topic) => {
              const isOpen = openId === topic.id;
              return (
                <div key={topic.id} className="py-1">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => {
                      triggerHaptic("light");
                      setOpenId(isOpen ? null : topic.id);
                    }}
                    className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-1.5 py-2.5 text-left transition hover:bg-[#F4F5EE]"
                  >
                    <span className="text-sm font-semibold text-[#1F2612]">{topic.question}</span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`h-4 w-4 shrink-0 text-[#4E553D] transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[#334014]" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <p className="px-1.5 pb-3 text-xs leading-relaxed text-[#4E553D]">
                          {topic.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <p className="rounded-2xl border border-[#26310E]/8 bg-[#EAECE0] px-4 py-3 text-xs leading-relaxed text-[#36401E]">
        {disclaimerText}
      </p>
    </section>
  );
}
