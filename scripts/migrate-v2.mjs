import { Pool, neonConfig } from "@neondatabase/serverless";
import fs from "fs";
import ws from "ws";

neonConfig.webSocketConstructor = ws;

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL not found");
  process.exit(1);
}

const OLD_SEED_EMAILS = new Set([
  "alex.rivera@berkeley.edu",
  "sophia.design@stanford.edu",
  "marcus.video@utexas.edu",
  "priya.math@mit.edu",
  "david.photo@nyu.edu",
  "emily.buyer@gmail.com",
]);

async function main() {
  const pool = new Pool({ connectionString: databaseUrl });

  try {
    // Check if migration already ran (StudentProfile table exists)
    const tableCheck = await pool.query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public'
    `);
    const existingTables = new Set(tableCheck.rows.map((r) => r.table_name));

    if (existingTables.has("StudentProfile") && existingTables.has("RequestRoom")) {
      console.log("V2 schema already present in Neon PostgreSQL. Skipping destructive rebuild.");
      return;
    }

    // 1. Preserve non-seed real users and their related data from V1 schema
    let preservedUsers = [];
    let preservedProfiles = [];
    let preservedSkills = [];
    let preservedUserSkills = [];
    let preservedPortfolios = [];
    let preservedVerifications = [];

    if (existingTables.has("User")) {
      const usersRes = await pool.query(`SELECT * FROM "User"`);
      preservedUsers = usersRes.rows.filter((u) => !OLD_SEED_EMAILS.has(u.email));
      const preservedIds = new Set(preservedUsers.map((u) => u.id));

      if (existingTables.has("Profile")) {
        const profRes = await pool.query(`SELECT * FROM "Profile"`);
        preservedProfiles = profRes.rows.filter((p) => preservedIds.has(p.userId));
      }
      if (existingTables.has("Skill")) {
        const skillRes = await pool.query(`SELECT * FROM "Skill"`);
        preservedSkills = skillRes.rows;
      }
      if (existingTables.has("UserSkill")) {
        const usRes = await pool.query(`SELECT * FROM "UserSkill"`);
        preservedUserSkills = usRes.rows.filter((us) => preservedIds.has(us.userId));
      }
      if (existingTables.has("Portfolio")) {
        const portRes = await pool.query(`SELECT * FROM "Portfolio"`);
        preservedPortfolios = portRes.rows.filter((p) => preservedIds.has(p.studentId));
      }
      if (existingTables.has("StudentVerification")) {
        const verRes = await pool.query(`SELECT * FROM "StudentVerification"`);
        preservedVerifications = verRes.rows.filter((v) => preservedIds.has(v.userId));
      }
    }

    console.log(`Preserved ${preservedUsers.length} existing non-demo users (${preservedUsers.map((u) => u.email).join(", ")}).`);

    // 2. Drop legacy V1 tables and enums cleanly in dependency order
    const dropTables = [
      "Report",
      "StudentVerification",
      "Notification",
      "Favourite",
      "Review",
      "Delivery",
      "OrderRequirement",
      "Order",
      "Portfolio",
      "ServiceImage",
      "Service",
      "UserSkill",
      "Skill",
      "Category",
      "Profile",
      "User",
    ];

    for (const tbl of dropTables) {
      if (existingTables.has(tbl)) {
        await pool.query(`DROP TABLE IF EXISTS "${tbl}" CASCADE`);
      }
    }

    const dropEnums = [
      "Role",
      "Mode",
      "VerificationStatus",
      "ServiceStatus",
      "OrderStatus",
      "NotificationType",
      "ParticipationMode",
      "RequestRoomStatus",
      "ProposalStatus",
      "MediaType",
      "MediaVisibility",
      "ProposalAttachmentType",
    ];
    for (const en of dropEnums) {
      await pool.query(`DROP TYPE IF EXISTS "${en}" CASCADE`);
    }

    // 3. Execute V2 DDL from prisma/schema-v2.sql
    const content = fs.readFileSync("prisma/schema-v2.sql", "utf8");
    const cleanContent = content
      .split("\n")
      .map((line) => (line.trim().startsWith("--") ? "" : line))
      .join("\n");

    const statements = cleanContent
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    console.log(`Applying ${statements.length} V2 schema statements...`);
    for (let i = 0; i < statements.length; i++) {
      await pool.query(statements[i]);
    }
    console.log("V2 schema applied successfully!");

    // 4. Restore preserved users and their migrated profiles
    const profileMapByUserId = new Map(preservedProfiles.map((p) => [p.userId, p]));
    const skillIdMap = new Map();

    for (const sk of preservedSkills) {
      const res = await pool.query(
        `INSERT INTO "Skill" ("id", "name", "slug", "isActive", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, true, NOW(), NOW())
         ON CONFLICT ("slug") DO UPDATE SET "name" = EXCLUDED."name"
         RETURNING "id"`,
        [sk.id, sk.name, sk.slug]
      );
      skillIdMap.set(sk.id, res.rows[0].id);
    }

    for (const u of preservedUsers) {
      const mappedRole = u.role === "CUSTOMER" ? "CLIENT" : u.role;
      await pool.query(
        `INSERT INTO "User" ("id", "fullName", "email", "passwordHash", "phone", "role", "isActive", "isVerified", "verificationStatus", "avatar", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, NULL, $5::"Role", $6, $7, $8::"VerificationStatus", $9, $10, NOW())`,
        [
          u.id,
          u.name,
          u.email,
          u.password,
          mappedRole,
          !u.isBlocked,
          Boolean(u.isVerifiedStudent),
          u.verificationStatus || "NOT_SUBMITTED",
          u.avatar,
          u.createdAt,
        ]
      );

      const oldProf = profileMapByUserId.get(u.id);
      if (mappedRole === "STUDENT") {
        const spRes = await pool.query(
          `INSERT INTO "StudentProfile" ("id", "userId", "bio", "university", "degree", "department", "graduationYear", "profileImageUrl", "portfolioUrl", "experience", "githubUrl", "linkedinUrl", "isPublic", "createdAt", "updatedAt")
           VALUES (gen_random_uuid()::text, $1, $2, $3, $4, NULL, NULL, $5, $6, NULL, $7, $8, true, NOW(), NOW())
           RETURNING "id"`,
          [
            u.id,
            oldProf?.bio || null,
            oldProf?.college || null,
            oldProf?.degree || null,
            u.avatar || null,
            oldProf?.websiteUrl || null,
            oldProf?.githubUrl || null,
            oldProf?.linkedinUrl || null,
          ]
        );
        const studentProfileId = spRes.rows[0].id;

        for (const us of preservedUserSkills.filter((x) => x.userId === u.id)) {
          const newSkillId = skillIdMap.get(us.skillId);
          if (newSkillId) {
            await pool.query(
              `INSERT INTO "StudentSkill" ("id", "studentProfileId", "skillId", "createdAt")
               VALUES (gen_random_uuid()::text, $1, $2, NOW())
               ON CONFLICT DO NOTHING`,
              [studentProfileId, newSkillId]
            );
          }
        }

        for (const port of preservedPortfolios.filter((x) => x.studentId === u.id)) {
          await pool.query(
            `INSERT INTO "Portfolio" ("id", "studentProfileId", "title", "description", "imageUrl", "projectUrl", "createdAt", "updatedAt")
             VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
            [port.id, studentProfileId, port.title, port.description, port.imageUrl, port.projectUrl, port.createdAt]
          );
        }
      } else if (mappedRole === "CLIENT") {
        await pool.query(
          `INSERT INTO "ClientProfile" ("id", "userId", "organizationName", "bio", "website", "profileImageUrl", "createdAt", "updatedAt")
           VALUES (gen_random_uuid()::text, $1, NULL, $2, $3, $4, NOW(), NOW())`,
          [u.id, oldProf?.bio || null, oldProf?.websiteUrl || null, u.avatar || null]
        );
      }
    }

    for (const ver of preservedVerifications) {
      await pool.query(
        `INSERT INTO "StudentVerification" ("id", "userId", "college", "studentIdNumber", "idCardUrl", "status", "adminNote", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6::"VerificationStatus", $7, $8, NOW())`,
        [
          ver.id,
          ver.userId,
          ver.college,
          ver.studentIdNumber,
          ver.idCardUrl,
          ver.status,
          ver.adminNote,
          ver.createdAt,
        ]
      );
    }

    const finalTables = await pool.query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    console.log("Final V2 tables:", finalTables.rows.map((r) => r.table_name));
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Migration error:", err);
  process.exit(1);
});
