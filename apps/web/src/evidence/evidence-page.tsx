import report from "../../../../docs/evidence/evidence.json";
import { ButtonLink, Card } from "../ui/primitives";
import { PageHeader } from "../ui/page-header";
const repo = "https://github.com/Suman-Rajak/Phone-Bridge";
export default function EvidencePage() {
  return (
    <div className="app-shell">
      <PageHeader />
      <main className="mx-auto grid w-full max-w-4xl gap-5 px-4 py-8">
        <h1 className="text-heading font-semibold tracking-tight">
          Built with Codex
        </h1>
        <p>
          {report.commits.length} commits in the evidence snapshot.{" "}
          <a href={repo + "/commit/" + report.head}>
            View revision {report.head.slice(0, 7)}
          </a>
        </p>
        {report.stages.map((stage) => (
          <Card key={stage.name} className="p-5">
            <h2>{stage.name}</h2>
            <ul>
              {stage.paths.map((path) => (
                <li key={path}>
                  <a
                    className="inline-flex min-h-touch items-center underline"
                    href={repo + "/tree/" + report.head + "/" + path}
                  >
                    {path}
                  </a>
                </li>
              ))}
            </ul>
            {stage.shas.length > 0 && (
              <details>
                <summary className="min-h-touch cursor-pointer py-3">
                  {stage.shas.length} attributed commits
                </summary>
                <ul>
                  {report.commits
                    .filter((c) => stage.shas.includes(c.sha))
                    .map((c) => {
                      const t: Record<string, string | undefined> = c.trailers;
                      return (
                        <li className="py-2" key={c.sha}>
                          <a
                            className="inline-flex min-h-touch items-center underline"
                            href={repo + "/commit/" + c.sha}
                          >
                            {c.subject}
                          </a>
                          <p className="muted">
                            {t["Codex-Model"]} · {t["Codex-Effort"]} ·{" "}
                            {t["Codex-Surface"]}
                          </p>
                          <p>{t["Codex-Why"]}</p>
                          {t["Codex-Capabilities"] && (
                            <p className="muted">{t["Codex-Capabilities"]}</p>
                          )}
                        </li>
                      );
                    })}
                </ul>
              </details>
            )}
          </Card>
        ))}
        <ButtonLink href={repo + "/blob/main/docs/evidence/EVIDENCE.md"}>
          Open the evidence pack
        </ButtonLink>
      </main>
    </div>
  );
}
