import { CommandBox } from "@/components/command-box";
import DitherWaveBackground from "@/components/dither-wave-background";
import { HomeCtas } from "@/components/home-ctas";
import { PageTransition } from "@/components/page-transition";
import { ROUTES } from "@/constants/routes";
import { BreadcrumbJsonLd } from "@/seo/json-ld";

export const dynamic = "force-static";
export const revalidate = false;

export default function IndexPage() {
  return (
    <>
      <BreadcrumbJsonLd items={[{ name: "Home", path: ROUTES.HOME }]} />
      <div className="pointer-events-none fixed inset-0 z-0 opacity-55 dark:opacity-50">
        <DitherWaveBackground />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_45%,var(--background)_0%,transparent_100%)] opacity-85"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-b from-background/50 via-transparent to-background/85"
        />
      </div>
      <PageTransition>
        <section className="container-wrapper relative z-10 flex min-h-[calc(100svh-var(--header-height)-var(--footer-height))] items-center">
          <div className="container flex flex-col items-center gap-5 py-16 text-center md:py-20 lg:py-24">
            <h1 className="max-w-4xl bg-linear-to-b from-foreground via-foreground to-foreground/65 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl md:text-6xl">
              ShiftCN
            </h1>

            <p className="max-w-xl text-base text-muted-foreground sm:text-lg">
              Polished, physics-driven components for building modern React
              interfaces — ready to copy or install via shadcn CLI.
            </p>

            <CommandBox className="mt-2 w-full max-w-xl border border-border/70 bg-code/85 shadow-lg backdrop-blur-md" />

            <HomeCtas className="mt-2" />
          </div>
        </section>
      </PageTransition>
    </>
  );
}
