import { Suspense } from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { HomeShell } from "@/components/canvas/home-shell";
import { PublicSkillLibrary } from "@/components/canvas/public-skill-library";
import { publicSkills } from "@/lib/public-skills";
import { RouteLoading } from "@/components/canvas/route-loading";
type SkillSearch = Promise<{ tab?: string }>;
async function Content({ searchParams }: { searchParams: SkillSearch }) {
  const session = await auth.api.getSession({ headers: await headers() });
  const query = await searchParams;
  return (
    <HomeShell name={session?.user.name} active="skills">
      <PublicSkillLibrary
        skills={publicSkills()}
        authenticated={Boolean(session)}
        initialTab={session && query.tab === "mine" ? "mine" : "public"}
      />
    </HomeShell>
  );
}
export default function SkillsPage({
  searchParams,
}: {
  searchParams: SkillSearch;
}) {
  return (
    <Suspense fallback={<RouteLoading label="正在打开技能库…" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
