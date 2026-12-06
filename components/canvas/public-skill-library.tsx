"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  Search,
  Copy,
  Download,
  ArrowRight,
  Lock,
  X,
} from "lucide-react";
import type { PublicSkill } from "@/lib/public-skills";
import { Markdown } from "./agent-messages";
import { SkillLibrary } from "./skill-library";

export function PublicSkillLibrary({
  skills,
  authenticated,
  initialTab = "public",
}: {
  skills: PublicSkill[];
  authenticated: boolean;
  initialTab?: "public" | "mine";
}) {
  const [tab, setTab] = useState(initialTab);
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";
  const selectedKey = searchParams.get("skill");
  const selected = skills.find((skill) => skill.name === selectedKey);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [detailTab, setDetailTab] = useState<"guide" | "rules" | "example">(
    "guide",
  );
  const [status, setStatus] = useState("");
  const filtered = skills.filter((skill) =>
    `${skill.displayName} ${skill.name} ${skill.description} ${skill.tags.join(" ")}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  useEffect(() => {
    const modal = dialog.current;
    if (!selected || !modal) return;
    const returnFocus =
      opener.current ||
      document.querySelector<HTMLElement>(
        `[data-skill-details="${selected.name}"]`,
      );
    modal.showModal();
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const items = Array.from(
        modal.querySelectorAll<HTMLElement>(
          "button, a[href], input, select, textarea, [tabindex]",
        ),
      ).filter(
        (item) =>
          item.tabIndex >= 0 &&
          !item.hasAttribute("disabled") &&
          item.getClientRects().length > 0,
      );
      const first = items[0],
        last = items[items.length - 1];
      if (!first) {
        event.preventDefault();
        modal.focus();
        return;
      }
      if (
        !modal.contains(document.activeElement) ||
        (event.shiftKey && document.activeElement === first) ||
        (!event.shiftKey && document.activeElement === last)
      ) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener("keydown", trapFocus);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      modal.close();
      document.removeEventListener("keydown", trapFocus);
      document.body.style.overflow = overflow;
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      opener.current = null;
    };
  }, [selected]);
  function openDetails(skill: PublicSkill) {
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setDetailTab("guide");
    setStatus("");
    const url = new URL(window.location.href);
    url.searchParams.set("skill", skill.name);
    window.history.pushState(
      null,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }
  function closeDetails() {
    const url = new URL(window.location.href);
    url.searchParams.delete("skill");
    window.history.replaceState(
      null,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }
  function setQuery(value: string) {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set("q", value);
    else url.searchParams.delete("q");
    window.history.replaceState(
      null,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("已复制，可粘贴到创作输入框中使用");
    } catch {
      setStatus("复制失败，请手动选择文字复制");
    }
  }
  function showMine() {
    if (!authenticated) {
      window.location.assign("/auth/login?next=%2Fskills%3Ftab%3Dmine");
      return;
    }
    setTab("mine");
  }
  return (
    <div className="public-skills-page">
      <header className="public-skills-heading">
        <h1>技能库</h1>
        <p>让灵感，成为一组完整作品。</p>
      </header>
      <div className="public-skills-toolbar">
        <div
          className="public-skills-tabs"
          role="tablist"
          aria-label="技能来源"
        >
          <button
            id="public-skills-tab"
            type="button"
            role="tab"
            aria-selected={tab === "public"}
            aria-controls="public-skills-panel"
            onClick={() => setTab("public")}
          >
            探索
          </button>
          <button
            id="my-skills-tab"
            type="button"
            role="tab"
            aria-selected={tab === "mine"}
            aria-controls="my-skills-panel"
            onClick={showMine}
          >
            我的技能{!authenticated && <Lock size={14} aria-hidden="true" />}
          </button>
        </div>
        {tab === "public" && (
          <label className="public-skills-search">
            <Search size={17} aria-hidden="true" />
            <input
              aria-label="搜索公开技能"
              placeholder="搜索技能名称或用途"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        )}
      </div>
      {tab === "mine" && authenticated ? (
        <div
          role="tabpanel"
          id="my-skills-panel"
          aria-labelledby="my-skills-tab"
        >
          <SkillLibrary />
        </div>
      ) : (
        <div
          role="tabpanel"
          id="public-skills-panel"
          aria-labelledby="public-skills-tab"
        >
          {!filtered.length ? (
            <p className="public-skills-empty" role="status">
              没有找到匹配的技能，试试其他关键词。
            </p>
          ) : (
            <>
              <div className="public-skills-grid" aria-label="公开技能列表">
                {filtered.map((skill) => (
                  <article className="public-skill-card" key={skill.id}>
                    <button
                      className="public-skill-preview"
                      type="button"
                      aria-label={`查看${skill.displayName}详情`}
                      aria-haspopup="dialog"
                      data-skill-details={skill.name}
                      aria-expanded={selected?.id === skill.id}
                      aria-controls="public-skill-detail"
                      onClick={() => {
                        openDetails(skill);
                      }}
                    >
                      {/* Local generated artwork, not a claimed Agent execution result. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={skill.cover}
                        alt={skill.coverAlt}
                        width={960}
                        height={720}
                      />
                      <span className="public-skill-preview-label">
                        效果示意
                      </span>
                      <span className="public-skill-preview-open">
                        查看技能详情
                      </span>
                    </button>
                    <div className="public-skill-card-body">
                      <h2>{skill.displayName}</h2>
                      <p>{skill.tagline}</p>
                      <div className="public-skill-choice-tags">
                        {skill.tags.map((tag) => (
                          <span key={tag}>{tag}</span>
                        ))}
                      </div>
                      <div className="public-skill-card-actions">
                        <button
                          type="button"
                          onClick={() => {
                            openDetails(skill);
                          }}
                          aria-label={`了解${skill.displayName}`}
                        >
                          了解技能
                        </button>
                        <Link
                          className="primary-button"
                          href={`/?skill=${skill.name}`}
                        >
                          使用此技能
                          <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              <p className="public-skills-note">
                查看与下载无需登录，开始创作时登录即可。
              </p>
            </>
          )}
        </div>
      )}
      {selected && (
        <dialog
          ref={dialog}
          className="public-skill-modal"
          aria-labelledby="public-skill-name"
          aria-describedby="public-skill-summary"
          onCancel={(event) => {
            event.preventDefault();
            closeDetails();
          }}
          onClick={(event) => {
            if (event.target !== event.currentTarget) return;
            const rect = event.currentTarget.getBoundingClientRect();
            if (
              event.clientX < rect.left ||
              event.clientX > rect.right ||
              event.clientY < rect.top ||
              event.clientY > rect.bottom
            )
              closeDetails();
          }}
        >
          <div className="public-skill-modal-layout">
            <aside className="public-skill-modal-preview">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selected.cover}
                alt={selected.coverAlt}
                width={1200}
                height={900}
              />
              <span>效果示意</span>
              <h3>{selected.tagline}</h3>
            </aside>
            <article
              id="public-skill-detail"
              className="public-skill-detail"
              aria-labelledby="public-skill-name"
            >
              <div className="public-skill-detail-scroll">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="public-skill-mobile-cover"
                  src={selected.cover}
                  alt={selected.coverAlt}
                  width={1200}
                  height={900}
                />
                <header className="public-skill-detail-header">
                  <BookOpen size={27} aria-hidden="true" />
                  <div>
                    <h2 id="public-skill-name">
                      {selected.displayName}
                      <span>内置公开技能</span>
                    </h2>
                    <p id="public-skill-summary">{selected.description}</p>
                  </div>
                  <button
                    className="public-skill-close"
                    type="button"
                    aria-label="关闭技能详情"
                    onClick={closeDetails}
                    autoFocus
                  >
                    <X size={19} />
                  </button>
                </header>
                <dl className="public-skill-specs">
                  <div>
                    <dt>你提供</dt>
                    <dd>{selected.input}</dd>
                  </div>
                  <div>
                    <dt>它帮助完成</dt>
                    <dd>{selected.output}</dd>
                  </div>
                </dl>
                {selected.caseStudy && (
                  <Link
                    className="public-skill-case"
                    href={`/canvas?projectId=${selected.caseStudy.id}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/public/assets/${selected.caseStudy.cover}/content?preview=1`}
                      alt="SHANXI 品牌宣传海报"
                      width={120}
                      height={80}
                    />
                    <div>
                      <span>真实 Skill 案例</span>
                      <strong>{selected.caseStudy.title}</strong>
                      <p>查看三张作品与生成提示词，免登录体验画布。</p>
                    </div>
                    <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                )}
                <div
                  className="public-skill-detail-tabs"
                  role="tablist"
                  aria-label="技能内容"
                >
                  {(
                    [
                      { key: "guide", label: "使用说明" },
                      { key: "rules", label: "规则正文" },
                      { key: "example", label: "示例指令" },
                    ] as const
                  ).map((item) => (
                    <button
                      type="button"
                      role="tab"
                      id={`skill-${item.key}-tab`}
                      aria-selected={detailTab === item.key}
                      aria-controls="skill-detail-panel"
                      tabIndex={detailTab === item.key ? 0 : -1}
                      key={item.key}
                      onKeyDown={(event) => {
                        const keys = ["guide", "rules", "example"] as const;
                        const index = keys.indexOf(item.key);
                        const target =
                          event.key === "ArrowRight"
                            ? keys[(index + 1) % keys.length]
                            : event.key === "ArrowLeft"
                              ? keys[(index + keys.length - 1) % keys.length]
                              : event.key === "Home"
                                ? keys[0]
                                : event.key === "End"
                                  ? keys[2]
                                  : null;
                        if (!target) return;
                        event.preventDefault();
                        setDetailTab(target);
                        setStatus("");
                        document.getElementById(`skill-${target}-tab`)?.focus();
                      }}
                      onClick={() => {
                        setDetailTab(item.key);
                        setStatus("");
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <div
                  role="tabpanel"
                  id="skill-detail-panel"
                  aria-labelledby={`skill-${detailTab}-tab`}
                >
                  {detailTab === "rules" ? (
                    <div className="public-skill-rules">
                      <Markdown>{selected.body}</Markdown>
                    </div>
                  ) : detailTab === "example" ? (
                    <>
                      <h3>试着给它一个具体任务</h3>
                      <p className="public-skill-description">
                        这个示例先请求方案，不会自动提交生图。
                      </p>
                      <div className="public-skill-example">
                        <p>{selected.example}</p>
                        <button
                          type="button"
                          onClick={() => void copy(selected.example)}
                        >
                          <Copy size={15} aria-hidden="true" />
                          复制示例指令
                        </button>
                      </div>
                      <h3>换成你自己的内容</h3>
                      <div className="public-skill-example">
                        <p>{selected.quickStart}</p>
                        <button
                          type="button"
                          onClick={() => void copy(selected.quickStart)}
                        >
                          <Copy size={15} aria-hidden="true" />
                          复制开始指令
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <h3>它会怎样工作</h3>
                      <ol className="public-skill-workflow">
                        {selected.steps.map((step, index) => (
                          <li key={step}>
                            <span>{index + 1}</span>
                            {step}
                          </li>
                        ))}
                      </ol>
                      <h3>让结果更有方向的关键</h3>
                      <ul className="public-skill-highlights">
                        {selected.highlights.map((text) => (
                          <li key={text}>{text}</li>
                        ))}
                      </ul>
                      <h3>从一个需求开始</h3>
                      <div className="public-skill-example">
                        <p>{selected.example}</p>
                        <button
                          type="button"
                          onClick={() => void copy(selected.example)}
                        >
                          <Copy size={15} aria-hidden="true" />
                          复制示例指令
                        </button>
                      </div>
                    </>
                  )}
                </div>
                <p className="public-skill-copy-status" role="status">
                  {status}
                </p>
              </div>
              <footer className="public-skill-actions">
                <Link
                  className="primary-button"
                  href={`/?skill=${selected.name}`}
                >
                  使用此技能
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <a href={`/api/public/skills/${selected.name}/download`}>
                  <Download size={16} aria-hidden="true" />
                  下载 SKILL.md
                </a>
                <p>
                  无需导入，选用后在创作框描述需求。查看与下载无需登录，生成需要登录。
                </p>
              </footer>
            </article>
          </div>
        </dialog>
      )}
    </div>
  );
}
