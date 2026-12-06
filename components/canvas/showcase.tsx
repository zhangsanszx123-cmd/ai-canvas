"use client";
/* eslint-disable @next/next/no-img-element -- Authorized public images use our content routes. */
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MousePointer2, Sparkles } from "lucide-react";
import { imageDisplayUrl } from "@/lib/image-display";
import type { ShowcaseCase } from "@/lib/showcase";

function CaseCard({
  item,
  featured,
}: {
  item: ShowcaseCase;
  featured: boolean;
}) {
  return (
    <Link
      className={`showcase-card ${featured ? "featured" : ""}`}
      href={`/canvas?projectId=${item.id}`}
      aria-label={`体验案例：${item.title}`}
    >
      <div className={`showcase-art showcase-tone-${item.tone}`}>
        <img
          src={imageDisplayUrl(item.coverUrl)}
          alt={item.title}
          loading={featured ? "eager" : "lazy"}
          decoding="async"
        />
        <span className="showcase-entry">
          <MousePointer2 size={14} aria-hidden="true" />
          进入画布体验
        </span>
      </div>
      <div className="showcase-card-heading">
        <h3>{item.title}</h3>
        <ArrowUpRight size={20} aria-hidden="true" />
      </div>
      <p>{item.description}</p>
      <div className="showcase-tags">
        {item.category === "agent" && (
          <span className="showcase-agent">
            <Sparkles size={12} aria-hidden="true" />
            Agent 创作
          </span>
        )}
        {item.tags.map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
    </Link>
  );
}

export function Showcase({ cases }: { cases: ShowcaseCase[] }) {
  const [filter, setFilter] = useState<"all" | "agent" | "image">("all");
  // Keep two lead cards and three smaller cards, independent of category totals.
  const leads = cases.filter((item) => item.category === "agent").slice(0, 2);
  const matches = (item: ShowcaseCase) =>
    filter === "all" || item.category === filter;
  const featured = leads.filter(matches);
  const visual = cases.filter(
    (item) => !leads.some((lead) => lead.id === item.id) && matches(item),
  );
  return (
    <section
      className="showcase"
      id="showcase"
      aria-labelledby="showcase-heading"
    >
      <div className="showcase-heading">
        <div>
          <h2 id="showcase-heading">精选案例</h2>
          <p>无需登录，走进真实的创作过程</p>
        </div>
      </div>
      <div className="showcase-controls">
        <div className="showcase-filters" role="group" aria-label="筛选案例">
          {(
            [
              { value: "all", label: "全部作品" },
              { value: "agent", label: "Agent 创作" },
              { value: "image", label: "生图探索" },
            ] as const
          ).map((option) => (
            <button
              type="button"
              key={option.value}
              aria-pressed={filter === option.value}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <span className="showcase-guest-note">
          <MousePointer2 size={14} aria-hidden="true" />
          免登录浏览，自由体验画布
        </span>
      </div>
      {cases.length === 0 ? (
        <p className="showcase-empty">
          案例正在整理中，先到项目库探索更多作品。
        </p>
      ) : (
        <div aria-live="polite" aria-atomic="false">
          {featured.length > 0 && (
            <div className="showcase-featured">
              {featured.map((item) => (
                <CaseCard key={item.id} item={item} featured />
              ))}
            </div>
          )}
          {visual.length > 0 && (
            <div className="showcase-visual">
              {visual.map((item) => (
                <CaseCard key={item.id} item={item} featured={false} />
              ))}
            </div>
          )}
        </div>
      )}
      <div className="showcase-footnote">
        <MousePointer2 size={20} aria-hidden="true" />
        <p>
          <strong>不止看成图，也能亲手试一试。</strong>
          <span>
            查看提示词、放大细节、移动图片。体验中的布局调整不会改变原作品。
          </span>
        </p>
      </div>
    </section>
  );
}
