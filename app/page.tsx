import { Suspense } from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { HomeShell } from "@/components/canvas/home-shell";
import { CreativeHome } from "@/components/canvas/home";
import { RouteLoading } from "@/components/canvas/route-loading";
import { showcaseCases } from "@/lib/showcase";
async function HomeContent() {
  const [session, cases] = await Promise.all([
    auth.api.getSession({ headers: await headers() }),
    showcaseCases(),
  ]);
  return (
    <HomeShell name={session?.user.name}>
      <CreativeHome authenticated={Boolean(session)} cases={cases} />
    </HomeShell>
  );
}
export default function Home() {
  return (
    <Suspense fallback={<RouteLoading label="正在打开首页…" />}>
      <HomeContent />
    </Suspense>
  );
}
