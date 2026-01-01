// db.js
import { supabase } from "./supabaseClient.js";

export async function getUserId() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user?.id ?? null;
}

/**
 * Wymaga tabeli profiles (id uuid PK). Tworzy wiersz, jeśli go nie ma.
 */
export async function ensureProfileRow() {
  const userId = await getUserId();
  if (!userId) return null;

  // sprawdź czy istnieje
  const { data: existing, error: selErr } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", userId)
    .maybeSingle();

  if (selErr) throw selErr;
  if (existing?.id) return existing.id;

  // jeśli nie ma, wstaw
  const { error: insErr } = await supabase
    .from("profiles")
    .insert({ id: userId });

  if (insErr) throw insErr;
  return userId;
}

export async function getMacroTargets() {
  const userId = await getUserId();
  if (!userId) return null;

  const { data, error } = await supabase
    .from("macro_targets")
    .select("kcal, protein_g, fat_g, carbs_g")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data; // null jeśli brak
}

export async function saveMacroTargets({ kcal, protein_g, fat_g, carbs_g }) {
  const userId = await getUserId();
  if (!userId) throw new Error("Brak użytkownika");

  // upewnij się, że profiles istnieje (nie zawsze konieczne, ale bezpieczne)
  await ensureProfileRow();

  const payload = {
    user_id: userId,
    kcal: Number(kcal),
    protein_g: Number(protein_g),
    fat_g: Number(fat_g),
    carbs_g: Number(carbs_g),
  };

  const { error } = await supabase
    .from("macro_targets")
    .upsert(payload, { onConflict: "user_id" });

  if (error) throw error;
}
