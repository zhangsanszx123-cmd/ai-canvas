// Curated public summaries, reviewed against this project's actual generation records.
// These are editorial explanations, not generated playback or a public conversation dump.
export const brandIdentityCase = {
  id: "f576ba25-96f5-469f-a955-18f877248cd0",
  cover: "9125067b-f4a2-422f-ba66-2ee952795562",
  title: "山隙 SHANXI｜户外茶饮品牌视觉",
  description:
    "从品牌定位规划主视觉、户外场景与宣传海报，以首张生成图作为参考延展产品形象。",
  category: "agent",
  tags: ["品牌视觉全案", "Skill 创作"],
  tone: "coffee",
} as const;

const shanxiCreation = {
  projectId: brandIdentityCase.id,
  title: "山隙 SHANXI",
  skill: { name: "品牌视觉全案", slug: "brand-identity-suite" },
  introduction: "从一个虚构户外茶饮品牌，制作一组有共同视觉语言的作品。",
  steps: [
    {
      title: "需求",
      text: "面向徒步、露营人群，表达轻便、山野与片刻安静。产品为鼠尾草绿哑光金属茶罐，搭配米白标签。",
    },
    {
      title: "Skill 规划",
      text: "Agent 提出“隙光”与“野径手帐”两个方向。采用“隙光”，以罐盖细缝、窄长光缝和留白串联视觉，分配主视觉、生活场景、海报三种用途。",
    },
    {
      title: "建立主视觉",
      text: "先生成偏置构图的茶罐静物，建立轮廓、鼠尾草绿壳体、米白标签与侧光基准。",
    },
    {
      title: "参考图延展",
      text: "后两张任务实际引用首张主视觉，分别延展为山间拿取场景与 SHANXI 大字海报；保留同款产品，改变构图与表达用途。",
    },
  ],
  outputs: [
    {
      assetId: "7b57502c-36aa-4375-943d-8499f7543241",
      title: "品牌主视觉",
      description: "产品与光线的基准",
    },
    {
      assetId: "7c100f34-801c-4869-ae6e-8afb38a6fac2",
      title: "户外生活场景",
      description: "引用主视觉延展",
    },
    {
      assetId: brandIdentityCase.cover,
      title: "宣传海报",
      description: "引用主视觉延展",
    },
  ],
} as const;

export function caseCreationFor(projectId: string) {
  return projectId === shanxiCreation.projectId ? shanxiCreation : null;
}
