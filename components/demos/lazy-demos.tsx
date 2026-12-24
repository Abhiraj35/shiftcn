"use client";

import dynamic from "next/dynamic";

const DemoFallback = () => <div aria-hidden="true" className="h-10 w-full" />;

const loadActionButtonDemo = async () => {
  const mod = await import("@/components/demos/action-button-demo");
  return mod.ActionButtonDemo;
};

const loadButtonDemo = async () => {
  const mod = await import("@/components/demos/button-demo");
  return mod.ButtonDemo;
};

const loadHoldToConfirmDemo = async () => {
  const mod = await import("@/components/demos/hold-to-confirm-demo");
  return mod.HoldToConfirmDemo;
};

const loadInkThemeToggleDemo = async () => {
  const mod = await import("@/components/demos/ink-theme-toggle-demo");
  return mod.InkThemeToggleDemo;
};

const loadPixelToastDemo = async () => {
  const mod = await import("@/components/demos/pixel-toast-demo");
  return mod.PixelToastDemo;
};

const loadPricingToggleDemo = async () => {
  const mod = await import("@/components/demos/pricing-toggle-demo");
  return mod.PricingToggleDemo;
};

const loadSegmentedControlDemo = async () => {
  const mod = await import("@/components/demos/segmented-control-demo");
  return mod.SegmentedControlDemo;
};

const loadSocialLinksDemo = async () => {
  const mod = await import("@/components/demos/social-links-demo");
  return mod.SocialLinksDemo;
};

const loadTechTextDemo = async () => {
  const mod = await import("@/components/demos/tech-text-demo");
  return mod.TechTextDemo;
};

/**
 * Code-split demo components. MDX pages (and the MDX component map) reference
 * these wrappers instead of importing each demo eagerly, so demo code only
 * loads on pages that actually render a demo — never on the marketing pages.
 */
export const ActionButtonDemo = dynamic(loadActionButtonDemo, {
  loading: DemoFallback,
  ssr: false,
});

export const ButtonDemo = dynamic(loadButtonDemo, {
  loading: DemoFallback,
  ssr: false,
});

export const HoldToConfirmDemo = dynamic(loadHoldToConfirmDemo, {
  loading: DemoFallback,
  ssr: false,
});

export const InkThemeToggleDemo = dynamic(loadInkThemeToggleDemo, {
  loading: DemoFallback,
  ssr: false,
});

export const PixelToastDemo = dynamic(loadPixelToastDemo, {
  loading: DemoFallback,
  ssr: false,
});

export const PricingToggleDemo = dynamic(loadPricingToggleDemo, {
  loading: DemoFallback,
  ssr: false,
});

export const SegmentedControlDemo = dynamic(loadSegmentedControlDemo, {
  loading: DemoFallback,
  ssr: false,
});

export const SocialLinksDemo = dynamic(loadSocialLinksDemo, {
  loading: DemoFallback,
  ssr: false,
});

export const TechTextDemo = dynamic(loadTechTextDemo, {
  loading: DemoFallback,
  ssr: false,
});
