import { Suspense } from "react";
import { pageUser } from "@/lib/session";
import { HomeShell } from "@/components/canvas/home-shell";
import { SkillLibrary } from "@/components/canvas/skill-library";
import { RouteLoading } from "@/components/canvas/route-loading";
async function Content() {
  const user = await pageUser();
  return (
    <HomeShell name={user.name} active="skills">
      <SkillLibrary />
    </HomeShell>
  );
}
export default function SkillsPage() {
  return (
    <Suspense fallback={<RouteLoading label="正在打开技能库…" />}>
      <Content />
    </Suspense>
  );
}
