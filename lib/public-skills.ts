import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseSkill } from "./skills";
import { brandIdentityCase } from "./case-studies";

const catalog = [
  {
    id: "e397c21d-90aa-4ba5-97de-8e9349421003",
    slug: "brand-identity-suite",
    displayName: "品牌视觉全案",
    tagline: "从品牌想法，延展一套有辨识度的视觉",
    input: "品牌介绍、目标人群与已有品牌素材",
    output: "视觉方向、品牌主视觉、产品场景、宣传海报",
    tags: ["品牌策略", "统一视觉", "成套创作"],
    steps: ["提炼品牌", "确定视觉语言", "建立主视觉", "延展应用", "检查一致性"],
    highlights: [
      "把品牌定位转成具体的配色、字体层级、图形与摄影语言。",
      "先建立主视觉基准，再使用实际参考图延展，避免每张都像不同品牌。",
      "交付视觉概念与图片，不冒充印刷源文件或商标设计服务。",
    ],
    example:
      "为虚构精品咖啡品牌 MIST VALLEY 设计一套面向年轻都市消费者的品牌视觉。品牌关键词是山林、慢生活、手作质感。请先给出两个差异明确的视觉方向并推荐一个，规划品牌主视觉、生活场景和宣传海报三张图，暂不生图。",
    quickStart:
      "请使用品牌视觉全案。品牌是【品牌名称与介绍】，面向【目标人群】，想表达【品牌气质】，已有素材见附件。先规划三张作品的统一视觉与各自用途，再按确定的方向制作。",
    cover: "/skills/brand-identity.webp",
    coverAlt: "咖啡品牌的包装、识别图形、宣传海报与配色组合效果示意",
    caseStudy: brandIdentityCase,
  },
  {
    id: "e397c21d-90aa-4ba5-97de-8e9349421004",
    slug: "ecommerce-product-suite",
    displayName: "电商产品套图",
    tagline: "让一张产品图，讲清外观、细节与用途",
    input: "产品参考图、已确认卖点与展示渠道",
    output: "商品主图、细节图、使用场景、卖点海报方案",
    tags: ["商品主图", "细节展示", "场景营销"],
    steps: [
      "核对产品",
      "分配图组任务",
      "建立商品基准",
      "延伸场景细节",
      "核对卖点",
    ],
    highlights: [
      "主图回答是什么、细节图展示真实材质、场景图说明怎么用。",
      "从原始产品参考延展，锁定轮廓、颜色、配件与标识位置。",
      "只使用用户提供的事实，不编造性能、认证、价格或促销承诺。",
    ],
    example:
      "为附件中的 FIELD 便携音箱规划电商套图。保持产品外观、米白织物网罩和皮提带不变，规划一张干净主图、一张材质细节图、一张露营使用场景。不编造续航、防水参数或优惠价格。先给方案，暂不生图。",
    quickStart:
      "请使用电商产品套图。产品是【产品】，参考图见附件，确认的卖点是【真实卖点】，用于【渠道或版式】。先规划主图、细节图和使用场景三张，说明每张的信息重点。",
    cover: "/skills/ecommerce-images.webp",
    coverAlt: "同款便携音箱的干净主图、织物皮革细节与露营场景效果示意",
    caseStudy: null,
  },
  {
    id: "e397c21d-90aa-4ba5-97de-8e9349421005",
    slug: "creative-poster-series",
    displayName: "创意海报设计",
    tagline: "用构图与文字，让主题成为视觉焦点",
    input: "主题、准确文案、使用场景与参考风格",
    output: "创意概念、版式规划与同主题系列海报",
    tags: ["创意构图", "文字层级", "系列海报"],
    steps: [
      "明确主题",
      "选择视觉概念",
      "设计信息层级",
      "制作系列变体",
      "检查可读性",
    ],
    highlights: [
      "先确定一个视觉隐喻，再安排标题、画面与辅助信息的主次。",
      "系列共享字体气质、配色与图形语言，变化构图而非只换背景色。",
      "控制准确文案与裁切余量，发现文字错误时明确标出。",
    ],
    example:
      "为虚构夜间植物艺术展 NIGHT BLOOM 规划三张系列海报。仅使用标题 NIGHT BLOOM、副标题 ART AFTER DARK 和年份 2026。主色为钴蓝、黑、米白，以花朵摄影和大胆字排形成统一但不同的三种构图。请先说明创意和版式，不要立即生图。",
    quickStart:
      "请使用创意海报设计。主题是【主题】，必须准确出现的文案为【文案】，用于【场景】，希望表达【情绪或风格】。先给三张系列海报的构图方案，保持统一视觉并避免重复版式。",
    cover: "/skills/creative-posters.webp",
    coverAlt: "植物艺术展的钴蓝、黑与米白系列海报效果示意",
    caseStudy: null,
  },
] as const;

export function findPublicSkill(key: string) {
  const meta = catalog.find((item) => item.id === key || item.slug === key);
  if (!meta) return null;
  const parsed = parseSkill(
    readFileSync(
      join(process.cwd(), "docs", "skills", meta.slug, "SKILL.md"),
      "utf8",
    ),
  );
  if (parsed.name !== meta.slug) throw new Error("公开技能名称与目录不一致");
  return { ...meta, ...parsed, scope: "public" as const };
}
export type PublicSkill = NonNullable<ReturnType<typeof findPublicSkill>>;
export function publicSkills() {
  return catalog.map((item) => findPublicSkill(item.id)!);
}
export function publicSkillOptions() {
  return publicSkills().map(
    ({ id, name, displayName, description, scope }) => ({
      id,
      name,
      displayName,
      description,
      scope,
    }),
  );
}
