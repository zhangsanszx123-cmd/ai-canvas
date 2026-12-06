import { strict as assert } from "node:assert";
import { getDb } from "../lib/db";
import { publicAssetUrl } from "../lib/public-projects";

// Run the real authorization SQL against CTE fixtures: no writes, schema changes
// or access to business records, even when sharing the production database.
async function main() {
  const db = getDb();
  const originalQuery = db.query;
  const query = db.query.bind(db);
  const id = (n: number) =>
    `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const owner = id(1),
    other = id(2),
    project = id(3),
    elsewhere = id(4),
    deleted = id(5),
    task = id(6);
  const result = id(10),
    reference = id(11),
    orphan = id(12),
    foreignProject = id(13),
    foreignOwner = id(14),
    markdown = id(15),
    deletedImage = id(16);
  const assets = [
    result,
    reference,
    orphan,
    foreignProject,
    foreignOwner,
    markdown,
    deletedImage,
  ].map((asset) => ({
    id: asset,
    owner_id: asset === foreignOwner ? other : owner,
    project_id:
      asset === foreignProject
        ? elsewhere
        : asset === deletedImage
          ? deleted
          : project,
    mime: asset === markdown ? "text/markdown" : "image/png",
    object_key: `${asset}.png`,
    preview_object_key: null,
  }));
  const fixtureValues = [
    assets,
    [
      { id: project, owner_id: owner, deleted_at: null },
      { id: elsewhere, owner_id: owner, deleted_at: null },
      { id: deleted, owner_id: owner, deleted_at: "2026-01-01T00:00:00Z" },
    ],
    [
      {
        id: task,
        owner_id: owner,
        project_id: project,
        reference_asset_id: reference,
        reference_asset_ids: [
          reference,
          foreignProject,
          foreignOwner,
          markdown,
        ],
      },
    ],
    [{ task_id: task, project_id: project, asset_id: result }],
  ].map((rows) => JSON.stringify(rows));
  const fixtures = `WITH
    ac_assets AS (SELECT * FROM jsonb_to_recordset($2::jsonb) AS a(id uuid,owner_id uuid,project_id uuid,mime text,object_key text,preview_object_key text)),
    ac_projects AS (SELECT * FROM jsonb_to_recordset($3::jsonb) AS p(id uuid,owner_id uuid,deleted_at timestamptz)),
    ac_tasks AS (SELECT * FROM jsonb_to_recordset($4::jsonb) AS t(id uuid,owner_id uuid,project_id uuid,reference_asset_id uuid,reference_asset_ids jsonb)),
    ac_nodes AS (SELECT * FROM jsonb_to_recordset($5::jsonb) AS n(task_id uuid,project_id uuid,asset_id uuid))`;
  db.query = (async (sql: string, values: unknown[]) =>
    query(`${fixtures} ${sql}`, [
      ...values,
      ...fixtureValues,
    ])) as typeof db.query;
  try {
    for (const allowed of [result, reference])
      assert.equal(
        new URL(await publicAssetUrl(allowed, false)).protocol,
        "https:",
      );
    for (const denied of [
      orphan,
      foreignProject,
      foreignOwner,
      markdown,
      deletedImage,
    ])
      await assert.rejects(publicAssetUrl(denied, false), { status: 404 });
    // Removing the public result also revokes its reference-image access.
    fixtureValues[3] = "[]";
    await assert.rejects(publicAssetUrl(reference, false), { status: 404 });
    console.log(
      "PASS public result/reference reads; deny orphan, foreign project/owner, Markdown, deleted project and removed-result references",
    );
  } finally {
    db.query = originalQuery;
    await db.end();
  }
}
void main();
