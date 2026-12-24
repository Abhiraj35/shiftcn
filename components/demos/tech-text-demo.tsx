"use client";

import { useDialKit } from "dialkit";

import TechText from "@/registry/new-york/tech-text";

export const TechTextDemo = () => {
  const controls = useDialKit(
    "Tech Text",
    {
      clickKick: true,
      draggable: true,
      fontSize: [150, 96, 190, 2],
      guides: false,
      intro: {
        default: "none",
        options: ["none", "type", "assemble", "metrics"],
        type: "select",
      },
      reveal: {
        default: "letter",
        options: ["letter", "area", "off"],
        type: "select",
      },
      specks: [15, 0, 30, 1],
      sweep: true,
      text: { default: "ShiftCN", type: "text" },
    },
    { id: "tech-text" }
  );

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="relative h-80 w-full max-w-2xl overflow-hidden rounded-xl border border-border/60 bg-background/60 text-foreground">
        <TechText
          text={controls.text || "ShiftCN"}
          fontSize={controls.fontSize}
          reveal={controls.reveal}
          intro={controls.intro}
          specks={controls.specks}
          clickKick={controls.clickKick}
          draggable={controls.draggable}
          sweep={controls.sweep}
          guides={controls.guides}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Hover the wordmark, drag a letter, or click to kick it.
      </p>
    </div>
  );
};
