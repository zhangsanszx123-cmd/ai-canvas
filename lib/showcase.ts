import "server-only";
import { getDb } from "./db";

// Curated examples stay in this order, independent of personal project activity.
const examples = [
  {
    id: "3626d8f0-f73f-48ad-93cf-ecbc60aad7c0",
    cover: "11b22a93-ad16-4320-a1da-730fbbcdd92c",
    title: "最后一盏灯",
    description: "把一个海岛故事，展开成三个连续的电影画面。",
    category: "agent",
    tags: ["故事拆解", "叙事分镜"],
    tone: "ocean",
  },
  {
    id: "9fdda110-917a-4e63-b31a-4b00a03c81d4",
    cover: "ac5a07a9-c530-4d15-aed8-dabf5e25f19c",
    title: "FIELD 户外音箱",
    description: "从产品需求出发，探索自然、材质与品牌表达。",
    category: "agent",
    tags: ["创意策划", "产品视觉"],
    tone: "forest",
  },
  {
    id: "294a7948-2108-41fd-9b52-dfed5556aea7",
    cover: "282795fe-9348-40c5-9524-82a6d9c6c4ac",
    title: "云端邮差",
    description: "让原创角色走进云海，开始一场送信之旅。",
    category: "image",
    tags: ["原创角色", "场景探索"],
    tone: "cloud",
  },
  {
    id: "d17cc6a1-effa-4843-a995-06cc08f14d35",
    cover: "1d9d5f60-17b4-4fc2-b9d1-820e39b1a760",
    title: "琥珀时刻",
    description: "以一瓶香水为起点，探索不同环境中的光与质感。",
    category: "image",
    tags: ["产品摄影", "氛围设计"],
    tone: "amber",
  },
  {
    id: "73948a76-fb44-4604-9dbd-bb06abd70a21",
    cover: "d684ca8d-8285-4d5c-983f-61a8a82bf79f",
    title: "山间来信",
    description: "从一袋咖啡，延伸到完整的品牌视觉探索。",
    category: "image",
    tags: ["包装概念", "品牌视觉"],
    tone: "coffee",
  },
] as const;

export type ShowcaseCase = {
  id: string;
  title: string;
  description: string;
  category: "agent" | "image";
  tags: readonly string[];
  tone: string;
  coverUrl: string;
};

export async function showcaseCases(): Promise<ShowcaseCase[]> {
  const { rows } = await getDb().query<{ id: string; asset_id: string }>(
    `SELECT DISTINCT ON (p.id) p.id,a.id AS asset_id
     FROM ac_projects p JOIN ac_nodes n ON n.project_id=p.id
     JOIN ac_assets a ON a.id=n.asset_id AND a.project_id=p.id AND a.owner_id=p.owner_id
     WHERE p.id=ANY($1::uuid[]) AND p.deleted_at IS NULL
       AND a.mime IN ('image/png','image/jpeg','image/webp')
     ORDER BY p.id,(a.id=ANY($2::uuid[])) DESC,a.created_at DESC,a.id`,
    [examples.map((item) => item.id), examples.map((item) => item.cover)],
  );
  const covers = new Map(rows.map((row) => [row.id, row.asset_id]));
  return examples.flatMap((item) => {
    const assetId = covers.get(item.id);
    const { id, title, description, category, tags, tone } = item;
    return assetId
      ? [
          {
            id,
            title,
            description,
            category,
            tags,
            tone,
            coverUrl: `/api/public/assets/${assetId}/content`,
          },
        ]
      : [];
  });
}
