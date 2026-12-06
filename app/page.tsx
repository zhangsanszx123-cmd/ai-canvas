import { Suspense } from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { HomeShell } from "@/components/canvas/home-shell";
import { CreativeHome } from "@/components/canvas/home";
import { RouteLoading } from "@/components/canvas/route-loading";
import { showcaseCases } from "@/lib/showcase";
import { publicSkillOptions } from "@/lib/public-skills";
type HomeSearch = Promise<{ skill?: string }>;
async function HomeContent({ searchParams }: { searchParams: HomeSearch }) {
  const [session, cases] = await Promise.all([
    auth.api.getSession({ headers: await headers() }),
    showcaseCases(),
  ]);
  const query = await searchParams;
  const initialSkill =
    publicSkillOptions().find((skill) => skill.name === query.skill) || null;
  return (
    <HomeShell name={session?.user.name}>
      <CreativeHome
        authenticated={Boolean(session)}
        cases={cases}
        initialSkill={initialSkill}
      />
    </HomeShell>
  );
}
export default function Home({ searchParams }: { searchParams: HomeSearch }) {
  return (
    <Suspense fallback={<RouteLoading label="正在打开首页…" />}>
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}
