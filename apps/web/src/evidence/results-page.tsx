import { ArrowUpRight, CheckCircle2, CircleAlert, Clock3 } from "lucide-react";
import type { buildResults } from "../../../../scripts/results";
import { PageHeader } from "../ui/page-header";
import { Card } from "../ui/primitives";

declare const __PB_RESULTS__: ReturnType<typeof buildResults>;

export default function ResultsPage() {
  return (
    <div className="app-shell">
      <PageHeader />
      <main className="mx-auto w-full max-w-5xl px-5 py-10 sm:py-14">
        <h1 className="text-heading font-semibold tracking-tight">
          Performance results
        </h1>
        <p className="mt-3 max-w-2xl text-muted">
          Phone and laptop measurements, local browser tests and a Lighthouse
          audit. Each result links to its source.
        </p>
        {[...new Set(__PB_RESULTS__.map((row) => row.section))].map(
          (heading) => {
            return (
              <section key={heading} className="mt-9">
                <h2 className="mb-3 text-xl font-semibold">{heading}</h2>
                <Card className="divide-y divide-line">
                  {__PB_RESULTS__
                    .filter((row) => row.section === heading)
                    .map((row) => {
                      const missed =
                        row.goal !== null &&
                        (row.direction === "≤"
                          ? row.value > row.goal
                          : row.value < row.goal);
                      const Icon = missed
                        ? CircleAlert
                        : row.estimated
                          ? Clock3
                          : CheckCircle2;
                      return (
                        <article
                          key={row.name}
                          className="grid gap-2 p-5 sm:grid-cols-[1fr_11rem_10rem] sm:items-center sm:gap-6 sm:px-6"
                        >
                          <div>
                            <h3 className="font-semibold">{row.name}</h3>
                            <p className="mt-1 text-sm text-muted">
                              {row.method}
                            </p>
                            <p className="mt-2 text-xs text-muted">
                              {row.device} · <time>{row.date}</time>
                            </p>
                          </div>
                          <div className="flex items-center justify-between sm:contents">
                            <div>
                              <p className="text-2xl font-semibold tabular-nums">
                                {row.estimated ? "≈ " : ""}
                                {Number(row.value.toFixed(3))}{" "}
                                <span className="text-sm font-medium text-muted">
                                  {row.unit}
                                </span>
                              </p>
                              {row.goal !== null && (
                                <p
                                  className={
                                    "flex items-center gap-1 text-sm " +
                                    (missed ? "text-danger" : "text-muted")
                                  }
                                >
                                  <Icon className="size-4" aria-hidden="true" />
                                  {missed ? "Missed" : "Target"} {row.direction}{" "}
                                  {row.goal}{" "}
                                  {row.unit === "/ 100" ? "" : row.unit}
                                </p>
                              )}
                            </div>
                            <a
                              aria-label={"View source for " + row.name}
                              className="inline-flex min-h-touch items-center gap-1 justify-self-end text-sm font-medium text-accent-ink underline underline-offset-4"
                              href={
                                "https://github.com/Suman-Rajak/Phone-Bridge/blob/main/" +
                                row.source
                              }
                            >
                              Source{" "}
                              <ArrowUpRight
                                className="size-4"
                                aria-hidden="true"
                              />
                            </a>
                          </div>
                        </article>
                      );
                    })}
                </Card>
              </section>
            );
          },
        )}
      </main>
    </div>
  );
}
