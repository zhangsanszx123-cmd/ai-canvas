"use client";
import { useRef, useState } from "react";
import { Composer } from "./composer";
import { Showcase } from "./showcase";
import type { ShowcaseCase } from "@/lib/showcase";
import { api, type Asset, type Skill } from "@/lib/client-api";
import type { GenerationInput } from "@/lib/models";
export function CreativeHome({
  authenticated = true,
  cases = [],
  initialSkill = null,
}: {
  authenticated?: boolean;
  cases?: ShowcaseCase[];
  initialSkill?: Skill | null;
}) {
  const pending = useRef<{ payload: string; key: string } | null>(null);
  const projectRequest = useRef<Promise<string> | null>(null);
  const [projectId, setProjectId] = useState<string>();
  function ensureProject() {
    if (!authenticated) {
      window.location.assign("/auth/login");
      return Promise.reject(new Error("请先登录后创作"));
    }
    if (!projectRequest.current)
      projectRequest.current = api<{ id: string }>("projects", {
        method: "POST",
        body: "{}",
      })
        .then((project) => {
          setProjectId(project.id);
          return project.id;
        })
        .catch((error) => {
          projectRequest.current = null;
          throw error;
        });
    return projectRequest.current;
  }
  async function sendAgent(
    prompt: string,
    attachments: Asset[],
    skill?: Skill | null,
  ) {
    const id = await ensureProject();
    await api(`projects/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name: prompt.slice(0, 20) }),
    });
    sessionStorage.setItem(
      `agent-start:${id}`,
      JSON.stringify({ prompt, attachments, skill }),
    );
    window.location.assign(`/canvas?projectId=${id}`);
  }
  async function send(input: GenerationInput) {
    const payload = JSON.stringify(input);
    if (pending.current?.payload !== payload)
      pending.current = { payload, key: crypto.randomUUID() };
    const id = await ensureProject();
    await api(`projects/${id}/generations`, {
      method: "POST",
      headers: { "Idempotency-Key": pending.current!.key },
      body: payload,
    });
    await api(`projects/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name: input.prompt.slice(0, 20) }),
    });
    window.location.assign(`/canvas?projectId=${id}`);
  }
  return (
    <>
      <section className="gallery-hero" aria-labelledby="gallery-title">
        <div className="gallery-intro">
          <h1 id="gallery-title">
            <span>AI Canvas</span>
            <span>让创作更简单</span>
          </h1>
          <p>描述你的想法，让 Agent 规划，或直接开始生图。</p>
        </div>
        <div className="gallery-creation" id="create">
          <div className="home-composer">
            <Composer
              key={initialSkill?.id || "default"}
              initialSkill={initialSkill}
              publicSkillsOnly={!authenticated}
              projectId={projectId}
              ensureProject={ensureProject}
              onSend={send}
              onAgentSend={sendAgent}
            />
          </div>
          <span className="keyboard-hint">⌘ / Ctrl + Enter 发送</span>
        </div>
      </section>
      <Showcase cases={cases} />
      <footer className="flex justify-center py-4" aria-label="网站备案信息">
        <a
          href="https://beian.miit.gov.cn/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center rounded text-sm font-semibold text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
        >
          皖ICP备2026045230号-1
        </a>
      </footer>
    </>
  );
}
