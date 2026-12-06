"use client";
/* eslint-disable @next/next/no-img-element -- Uses existing authorized content endpoints. */
import { useRef } from "react";
import Link from "next/link";
import { BookOpen, ChevronDown, ArrowUpRight } from "lucide-react";
import { caseCreationFor } from "@/lib/case-studies";
import type { Asset } from "@/lib/client-api";
import { imageDisplayUrl } from "@/lib/image-display";

export function revealCaseCreation() {
  const note = document.querySelector<HTMLDetailsElement>(
    "[data-case-creation]",
  );
  if (!note) return;
  note.open = true;
  note.querySelector(".case-creation-body")?.scrollTo({ top: 0 });
  note.querySelector("summary")?.focus({ preventScroll: true });
}

export function CaseCreationNote({
  projectId,
  assets,
  onPreview,
  initiallyOpen = false,
}: {
  projectId: string;
  assets: Asset[];
  onPreview: (asset: Asset) => void;
  initiallyOpen?: boolean;
}) {
  const note = caseCreationFor(projectId);
  const initialOpen = useRef(initiallyOpen);
  if (!note) return null;
  const outputs = note.outputs.flatMap((output) => {
    const asset = assets.find((item) => item.id === output.assetId);
    return asset ? [{ ...output, asset }] : [];
  });
  return (
    <details
      className="case-creation-note"
      data-case-creation
      open={initialOpen.current}
      onToggle={(event) => {
        if (event.currentTarget.open)
          event.currentTarget
            .querySelector(".case-creation-body")
            ?.scrollTo({ top: 0 });
      }}
    >
      <summary>
        <BookOpen size={16} aria-hidden="true" />
        <strong>案例创作说明</strong>
        <span>{note.title}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </summary>
      <div className="case-creation-body">
        <p className="case-creation-intro">{note.introduction}</p>
        <Link
          className="case-creation-skill"
          href={`/skills?skill=${note.skill.slug}`}
        >
          {note.skill.name}
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
        <ol className="case-creation-steps">
          {note.steps.map((step, index) => (
            <li key={step.title}>
              <span>{index + 1}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        {outputs.length > 0 && (
          <section aria-label="案例作品">
            <h3>查看作品</h3>
            <div className="case-creation-outputs">
              {outputs.map((output) => (
                <button
                  type="button"
                  key={output.assetId}
                  aria-label={`查看案例作品：${output.title}`}
                  onClick={() => onPreview(output.asset)}
                >
                  <img
                    src={imageDisplayUrl(output.asset.url)}
                    alt=""
                    width={120}
                    height={80}
                    loading="lazy"
                  />
                  <strong>{output.title}</strong>
                  <span>{output.description}</span>
                </button>
              ))}
            </div>
          </section>
        )}
        <p className="case-creation-source">
          根据实际创作记录整理。生成提示词与参考图可在作品记录中查看。
        </p>
      </div>
    </details>
  );
}
