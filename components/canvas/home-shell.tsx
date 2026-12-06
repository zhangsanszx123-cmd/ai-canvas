"use client";
import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Home,
  FolderOpen,
  BookOpen,
  Plus,
  LogOut,
  Menu,
  X,
  LoaderCircle,
} from "lucide-react";
import { Brand } from "./brand";
import { authClient } from "@/lib/auth-client";
import { api } from "@/lib/client-api";

export function HomeShell({
  children,
  name,
  active = "home",
}: {
  children: ReactNode;
  name?: string;
  active?: "home" | "projects" | "skills";
}) {
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const menuButton = useRef<HTMLButtonElement>(null);
  async function createProject() {
    if (!name) {
      window.location.assign("/auth/login");
      return;
    }
    if (creating) return;
    setCreating(true);
    setError("");
    try {
      const project = await api<{ id: string }>("projects", {
        method: "POST",
        body: "{}",
      });
      window.location.assign(`/canvas?projectId=${project.id}`);
    } catch {
      setError("暂时无法新建项目，请重试");
      setCreating(false);
    }
  }
  return (
    <div className="home-layout">
      <aside
        className={`home-sidebar${open ? " is-open" : ""}`}
        id="home-navigation"
        aria-label="创作导航"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setOpen(false);
            menuButton.current?.focus();
          }
        }}
      >
        <Link className="sidebar-brand" href="/" aria-label="返回创作首页">
          <Brand />
        </Link>
        <button
          type="button"
          className="sidebar-create"
          aria-label="新建画布项目"
          onClick={() => void createProject()}
          disabled={creating}
        >
          {creating ? (
            <LoaderCircle size={17} className="spin" aria-hidden="true" />
          ) : (
            <Plus size={18} aria-hidden="true" />
          )}
          {creating ? "正在新建…" : "新建项目"}
        </button>
        <nav
          className="sidebar-links"
          aria-label="主导航"
          onClick={() => setOpen(false)}
        >
          <Link href="/" aria-current={active === "home" ? "page" : undefined}>
            <Home size={19} aria-hidden="true" />
            首页
          </Link>
          <Link
            href="/projects"
            aria-current={active === "projects" ? "page" : undefined}
          >
            <FolderOpen size={19} aria-hidden="true" />
            {name ? "我的项目" : "全部项目"}
          </Link>
          <Link
            href="/skills"
            aria-current={active === "skills" ? "page" : undefined}
          >
            <BookOpen size={19} aria-hidden="true" />
            技能库
          </Link>
        </nav>
        <div className="sidebar-account">
          {error && (
            <p className="sidebar-error" role="alert">
              {error}
            </p>
          )}
          {name ? (
            <>
              <div className="sidebar-user">
                <span className="avatar">{name.slice(0, 1).toUpperCase()}</span>
                <span title={name}>{name}</span>
                <button
                  type="button"
                  aria-label="退出登录"
                  onClick={async () => {
                    try {
                      await authClient.signOut();
                      window.location.assign("/");
                    } catch {
                      setError("退出失败，请重试");
                    }
                  }}
                >
                  <LogOut size={18} aria-hidden="true" />
                </button>
              </div>
              <p>你的个人创作空间</p>
            </>
          ) : (
            <>
              <div className="sidebar-auth">
                <Link href="/auth/login">登录</Link>
                <span aria-hidden="true">/</span>
                <Link href="/auth/sign-up">注册</Link>
              </div>
              <p>浏览案例无需登录</p>
            </>
          )}
        </div>
      </aside>
      <div className="home-main">
        <header className="home-mobile-header">
          <Link href="/" aria-label="返回创作首页">
            <Brand />
          </Link>
          <button
            type="button"
            ref={menuButton}
            aria-label={open ? "收起导航" : "打开导航"}
            aria-expanded={open}
            aria-controls="home-navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </header>
        <main className="gallery-content">{children}</main>
      </div>
    </div>
  );
}
