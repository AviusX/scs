import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

// Bun auto-loads .env.local into process.env, so no manual parsing is needed.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;
const ADMIN_ALLOWED_EMAILS = process.env.ADMIN_ALLOWED_EMAILS;
const ADMIN_INITIAL_PASSWORD = process.env.ADMIN_INITIAL_PASSWORD;

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY. Check .env.local.");
  process.exit(1);
}

const emails = (ADMIN_ALLOWED_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

if (emails.length === 0) {
  console.error("ADMIN_ALLOWED_EMAILS is empty. Check .env.local.");
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function generatePassword(): string {
  return randomBytes(18).toString("base64url");
}

interface ProvisionResult {
  email: string;
  userId: string;
  status: "created" | "existing";
  generatedPassword?: string;
}

async function findUserByEmail(email: string) {
  const perPage = 200;

  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) throw error;

    const found = data.users.find((candidate) => candidate.email?.toLowerCase() === email);
    if (found) return found;

    if (data.users.length < perPage) return null;
  }
}

async function provisionAdmin(email: string): Promise<ProvisionResult> {
  const usesSharedPassword = Boolean(ADMIN_INITIAL_PASSWORD);
  const password = ADMIN_INITIAL_PASSWORD ?? generatePassword();

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  let userId: string;
  let status: ProvisionResult["status"];

  if (createError) {
    const alreadyExists = /already.*registered|already exists/i.test(createError.message);
    if (!alreadyExists) throw createError;

    const existing = await findUserByEmail(email);
    if (!existing) {
      throw new Error(`Supabase reported "${email}" already exists, but it could not be found via listUsers().`);
    }

    userId = existing.id;
    status = "existing";
  } else {
    if (!created.user) throw new Error(`createUser() for ${email} returned no user.`);
    userId = created.user.id;
    status = "created";
  }

  const { error: upsertError } = await admin
    .from("profiles")
    .upsert({ id: userId, email, role: "admin" }, { onConflict: "id" });

  if (upsertError) throw upsertError;

  return {
    email,
    userId,
    status,
    generatedPassword: status === "created" && !usesSharedPassword ? password : undefined,
  };
}

async function main() {
  console.log(`Provisioning ${emails.length} admin account(s) for: ${emails.join(", ")}\n`);

  const results: ProvisionResult[] = [];
  const failures: { email: string; message: string }[] = [];

  for (const email of emails) {
    try {
      const result = await provisionAdmin(email);
      results.push(result);
      console.log(`  ✓ ${email} — ${result.status}, role=admin`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push({ email, message });
      console.error(`  ✗ ${email} — failed: ${message}`);
    }
  }

  console.log("\n--- Summary ---");
  console.log(`Succeeded: ${results.length}/${emails.length}`);

  const generated = results.filter((result) => result.generatedPassword);
  if (generated.length > 0) {
    console.log("\nGenerated passwords (save these now, they will not be shown again):");
    for (const result of generated) {
      console.log(`  ${result.email}: ${result.generatedPassword}`);
    }
    console.log("\nAsk each admin to change their password after first login.");
  }

  if (failures.length > 0) {
    console.log(`\nFailed: ${failures.length}/${emails.length}`);
    for (const failure of failures) {
      console.log(`  ${failure.email}: ${failure.message}`);
    }
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("Provisioning failed:", error);
  process.exit(1);
});
