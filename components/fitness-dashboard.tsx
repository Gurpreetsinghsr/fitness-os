"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent, type InputHTMLAttributes, type SelectHTMLAttributes } from "react";
import {
  Activity, Apple, CalendarDays, Check, ChevronRight, CircleHelp, Dumbbell, Flame,
  Footprints, HeartPulse, Home, LogOut, Menu, Plus, Settings2, Target, Utensils,
  Weight, X, Droplets, Moon, Pill, Sparkles, Smartphone, RefreshCw, TrendingUp
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Tab = "Overview" | "Nutrition" | "Training" | "Body & recovery" | "Settings";
type FoodEntry = { id: string; food_name: string; meal_type: string; calories: number; protein_g: number; carbs_g: number; fat_g: number; quantity: number; serving_unit: string; eaten_at: string };
type Measurement = { id: string; measured_at: string; weight_kg: number | null; waist_cm: number | null; body_fat_pct: number | null };
type SleepLog = { id: string; started_at: string; ended_at: string; quality: string | null };
type Workout = { id: string; title: string; started_at: string; completed_at: string | null; notes: string | null };
type Supplement = { id: string; name: string; brand: string | null; serving_label: string | null; status: string };
type Target = { calorie_target: number | null; protein_g: number | null; carbs_g: number | null; fat_g: number | null; water_ml: number | null; steps: number | null; sleep_minutes: number | null };
type Profile = { display_name: string | null; birth_date: string | null; height_cm: number | null; sex: string | null; activity_level: string | null; goal: string | null };

const inputClass = "fitness-input mt-1.5 w-full rounded-xl border border-[#304036] bg-[#0b100e] px-3 py-2.5 text-sm text-[#f3f7f3] outline-none focus:border-[#b8f36b]";
const panelClass = "fitness-panel rounded-2xl border border-[#24312b] bg-[#111816] p-5 md:p-6";
const navItems: { label: Tab; icon: typeof Home }[] = [
  { label: "Overview", icon: Home }, { label: "Nutrition", icon: Utensils },
  { label: "Training", icon: Dumbbell }, { label: "Body & recovery", icon: HeartPulse },
  { label: "Settings", icon: Settings2 }
];

function localDate(value = new Date()) {
  const y = value.getFullYear();
  const m = String(value.getMonth() + 1).padStart(2, "0");
  const d = String(value.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function localDateTime(value: Date) {
  const shifted = new Date(value.getTime() - value.getTimezoneOffset() * 60000);
  return shifted.toISOString().slice(0, 16);
}
function dayRange() {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}
function formatDate(value?: string | null) {
  return value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
}
function formatTime(value?: string | null) {
  return value ? new Date(value).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : "";
}
function hoursBetween(start: string, end: string) {
  return Math.max(0, (new Date(end).getTime() - new Date(start).getTime()) / 3600000);
}
function Field({ label, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="block min-w-0 text-xs text-[#9aa79f]">{label}<input {...props} className={`${inputClass} ${className ?? ""}`} /></label>;
}
function SelectField({ label, children, className, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; children: React.ReactNode }) {
  return <label className="block min-w-0 text-xs text-[#9aa79f]">{label}<select {...props} className={`${inputClass} ${className ?? ""}`}>{children}</select></label>;
}
function PanelTitle({ title, detail, action }: { title: string; detail?: string; action?: React.ReactNode }) {
  return <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{title}</h2>{detail && <p className="mt-1 text-xs text-[#87958d]">{detail}</p>}</div>{action}</div>;
}
function Metric({ label, value, unit, note, icon: Icon }: { label: string; value: string; unit: string; note: string; icon: typeof Activity }) {
  return <div className="fitness-metric rounded-2xl border border-[#24312b] bg-[#111816] p-4"><div className="flex items-center justify-between text-[#87958d]"><span className="text-xs">{label}</span><Icon size={17}/></div><div className="mt-3 flex items-baseline gap-1"><b className="text-2xl tracking-tight">{value}</b><span className="text-xs text-[#87958d]">{unit}</span></div><div className="mt-2 text-xs text-[#87958d]">{note}</div></div>;
}
function Empty({ children }: { children: React.ReactNode }) {
  return <div className="fitness-empty rounded-xl border border-dashed border-[#304036] px-4 py-5 text-center text-xs leading-5 text-[#87958d]">{children}</div>;
}
function Progress({ label, value, target, unit }: { label: string; value: number; target: number | null | undefined; unit: string }) {
  const hasTarget = typeof target === "number" && target > 0;
  const pct = hasTarget ? Math.min(100, value / (target as number) * 100) : 0;
  return <div><div className="mb-2 flex justify-between gap-3 text-xs"><span className="text-[#aab5ae]">{label}</span><b>{value.toLocaleString("en-IN")} {unit}{hasTarget ? ` / ${Number(target).toLocaleString("en-IN")} ${unit}` : " · no target set"}</b></div><div className="h-2 rounded-full bg-[#29352f]"><div className="h-2 rounded-full bg-[#b8f36b]" style={{ width: `${pct}%` }}/></div></div>;
}

export default function FitnessDashboard() {
  const supabase = useMemo(() => createClient(), []);
  const [tab, setTab] = useState<Tab>("Overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importingHealth, setImportingHealth] = useState(false);
  const [toast, setToast] = useState("");
  const [userId, setUserId] = useState("");
  const [userLabel, setUserLabel] = useState("");
  const [foods, setFoods] = useState<FoodEntry[]>([]);
  const [waterMl, setWaterMl] = useState(0);
  const [steps, setSteps] = useState<number | null>(null);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [supplements, setSupplements] = useState<Supplement[]>([]);
  const [supplementLogIds, setSupplementLogIds] = useState<string[]>([]);
  const [targets, setTargets] = useState<Target | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [draftCount, setDraftCount] = useState(0);
  const [foodForm, setFoodForm] = useState({ food_name: "", meal_type: "lunch", calories: "", protein_g: "", carbs_g: "", fat_g: "", quantity: "1", serving_unit: "serving" });
  const [workoutForm, setWorkoutForm] = useState({ title: "", exercise_name: "", sets: "3", reps: "10", weight_kg: "" });
  const [bodyForm, setBodyForm] = useState({ weight_kg: "", waist_cm: "", body_fat_pct: "", notes: "" });
  const [stepForm, setStepForm] = useState({ log_date: localDate(), steps: "" });
  const [sleepForm, setSleepForm] = useState({ started_at: localDateTime(new Date(Date.now() - 8 * 3600000)), ended_at: localDateTime(new Date()), quality: "" });
  const [supplementForm, setSupplementForm] = useState({ name: "", brand: "", serving_label: "", status: "tracking" });
  const [captureText, setCaptureText] = useState("");
  const [profileForm, setProfileForm] = useState({ display_name: "", birth_date: "", height_cm: "", sex: "", activity_level: "" });
  const [targetForm, setTargetForm] = useState({ calorie_target: "", protein_g: "", carbs_g: "", fat_g: "", water_ml: "", steps: "", sleep_minutes: "" });

  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 4500); };

  const loadData = useCallback(async () => {
    setLoading(true);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { window.location.replace("/login"); return; }
    setUserId(user.id);
    setUserLabel(user.email ?? "");
    const range = dayRange();
    const today = localDate();
    const results = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("daily_targets").select("*").eq("effective_date", today).maybeSingle(),
      supabase.from("food_entries").select("*").gte("eaten_at", range.start).lt("eaten_at", range.end).order("eaten_at", { ascending: false }),
      supabase.from("water_logs").select("amount_ml").gte("logged_at", range.start).lt("logged_at", range.end),
      supabase.from("step_logs").select("steps").eq("log_date", today).maybeSingle(),
      supabase.from("body_measurements").select("id,measured_at,weight_kg,waist_cm,body_fat_pct").order("measured_at", { ascending: false }).limit(30),
      supabase.from("sleep_logs").select("id,started_at,ended_at,quality").order("ended_at", { ascending: false }).limit(7),
      supabase.from("workout_sessions").select("*").order("started_at", { ascending: false }).limit(10),
      supabase.from("supplements").select("*").order("created_at", { ascending: false }),
      supabase.from("supplement_logs").select("supplement_id,status").gte("logged_at", range.start).lt("logged_at", range.end),
      supabase.from("capture_entries").select("id", { count: "exact", head: true }).eq("status", "draft")
    ]);
    const [profileRes, targetRes, foodRes, waterRes, stepRes, measurementRes, sleepRes, workoutRes, supplementRes, supplementLogRes, draftRes] = results;
    const firstError = results.find((result) => result.error)?.error;
    if (firstError) notify("Some records could not be loaded: " + firstError.message);
    const profileRow = (profileRes.data ?? null) as Profile | null;
    const targetRow = (targetRes.data ?? null) as Target | null;
    setProfile(profileRow);
    setTargets(targetRow);
    setFoods((foodRes.data ?? []) as FoodEntry[]);
    setWaterMl((waterRes.data ?? []).reduce((sum: number, row: { amount_ml: number }) => sum + Number(row.amount_ml), 0));
    setSteps(stepRes.data ? Number(stepRes.data.steps) : null);
    setMeasurements((measurementRes.data ?? []) as Measurement[]);
    setSleepLogs((sleepRes.data ?? []) as SleepLog[]);
    setWorkouts((workoutRes.data ?? []) as Workout[]);
    setSupplements((supplementRes.data ?? []) as Supplement[]);
    setSupplementLogIds((supplementLogRes.data ?? []).filter((row: { status: string }) => row.status === "taken").map((row: { supplement_id: string }) => row.supplement_id));
    setDraftCount(draftRes.count ?? 0);
    setProfileForm({
      display_name: profileRow?.display_name ?? "",
      birth_date: profileRow?.birth_date ?? "",
      height_cm: profileRow?.height_cm == null ? "" : String(profileRow.height_cm),
      sex: profileRow?.sex ?? "",
      activity_level: profileRow?.activity_level ?? ""
    });
    setTargetForm({
      calorie_target: targetRow?.calorie_target == null ? "" : String(targetRow.calorie_target),
      protein_g: targetRow?.protein_g == null ? "" : String(targetRow.protein_g),
      carbs_g: targetRow?.carbs_g == null ? "" : String(targetRow.carbs_g),
      fat_g: targetRow?.fat_g == null ? "" : String(targetRow.fat_g),
      water_ml: targetRow?.water_ml == null ? "" : String(targetRow.water_ml),
      steps: targetRow?.steps == null ? "" : String(targetRow.steps),
      sleep_minutes: targetRow?.sleep_minutes == null ? "" : String(targetRow.sleep_minutes)
    });
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void loadData(); }, [loadData]);

  const totals = useMemo(() => foods.reduce((sum, row) => ({
    calories: sum.calories + Number(row.calories ?? 0),
    protein: sum.protein + Number(row.protein_g ?? 0),
    carbs: sum.carbs + Number(row.carbs_g ?? 0),
    fat: sum.fat + Number(row.fat_g ?? 0)
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 }), [foods]);
  const latestMeasurement = measurements[0];
  const latestSleep = sleepLogs[0];
  const latestSleepHours = latestSleep ? hoursBetween(latestSleep.started_at, latestSleep.ended_at) : null;
  const todayWorkouts = workouts.filter((row) => localDate(new Date(row.started_at)) === localDate());

  async function finishSave(action: () => Promise<{ error: { message: string } | null }>, success: string) {
    if (saving) return;
    setSaving(true);
    try {
      const result = await action();
      if (result.error) { notify(result.error.message); return; }
      notify(success);
      await loadData();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Something went wrong while saving.");
    } finally { setSaving(false); }
  }
  async function addWater() {
    if (!userId) return;
    await finishSave(async () => {
      const { error } = await supabase.from("water_logs").insert({ user_id: userId, amount_ml: 300 });
      return { error };
    }, "300 ml water saved.");
  }
  async function saveFood(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !foodForm.food_name.trim()) return;
    await finishSave(async () => {
      const { error } = await supabase.from("food_entries").insert({
        user_id: userId, food_name: foodForm.food_name.trim(), meal_type: foodForm.meal_type,
        calories: Number(foodForm.calories || 0), protein_g: Number(foodForm.protein_g || 0),
        carbs_g: Number(foodForm.carbs_g || 0), fat_g: Number(foodForm.fat_g || 0),
        quantity: Number(foodForm.quantity || 1), serving_unit: foodForm.serving_unit || "serving", source: "manual"
      });
      return { error };
    }, "Food entry saved.");
    setFoodForm({ food_name: "", meal_type: "lunch", calories: "", protein_g: "", carbs_g: "", fat_g: "", quantity: "1", serving_unit: "serving" });
  }
  async function saveWorkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !workoutForm.title.trim() || !workoutForm.exercise_name.trim()) return;
    await finishSave(async () => {
      const startedAt = new Date().toISOString();
      const { data: session, error: sessionError } = await supabase.from("workout_sessions").insert({
        user_id: userId, title: workoutForm.title.trim(), started_at: startedAt, completed_at: new Date().toISOString()
      }).select("id").single();
      if (sessionError || !session) return { error: sessionError ?? { message: "Workout session was not created." } };
      const count = Math.min(20, Math.max(1, Number(workoutForm.sets || 1)));
      const sets = Array.from({ length: count }, (_, index) => ({
        user_id: userId, session_id: session.id, exercise_name: workoutForm.exercise_name.trim(),
        set_number: index + 1, reps: Number(workoutForm.reps || 0) || null,
        weight_kg: workoutForm.weight_kg ? Number(workoutForm.weight_kg) : null
      }));
      const { error } = await supabase.from("workout_sets").insert(sets);
      return { error };
    }, "Workout and sets saved.");
    setWorkoutForm({ title: "", exercise_name: "", sets: "3", reps: "10", weight_kg: "" });
  }
  async function saveMeasurement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || (!bodyForm.weight_kg && !bodyForm.waist_cm && !bodyForm.body_fat_pct)) return;
    await finishSave(async () => {
      const { error } = await supabase.from("body_measurements").insert({
        user_id: userId, weight_kg: bodyForm.weight_kg ? Number(bodyForm.weight_kg) : null,
        waist_cm: bodyForm.waist_cm ? Number(bodyForm.waist_cm) : null,
        body_fat_pct: bodyForm.body_fat_pct ? Number(bodyForm.body_fat_pct) : null, notes: bodyForm.notes || null
      });
      return { error };
    }, "Body measurement saved.");
    setBodyForm({ weight_kg: "", waist_cm: "", body_fat_pct: "", notes: "" });
  }
  async function saveSteps(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !stepForm.steps) return;
    await finishSave(async () => {
      const { error } = await supabase.from("step_logs").upsert({
        user_id: userId, log_date: stepForm.log_date, steps: Number(stepForm.steps), source: "manual"
      }, { onConflict: "user_id,log_date" });
      return { error };
    }, "Step total saved.");
  }
  async function saveSleep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !sleepForm.started_at || !sleepForm.ended_at || new Date(sleepForm.ended_at) <= new Date(sleepForm.started_at)) {
      notify("Enter a valid sleep start and end time."); return;
    }
    await finishSave(async () => {
      const { error } = await supabase.from("sleep_logs").insert({
        user_id: userId, started_at: new Date(sleepForm.started_at).toISOString(),
        ended_at: new Date(sleepForm.ended_at).toISOString(), quality: sleepForm.quality || null
      });
      return { error };
    }, "Sleep record saved.");
  }
  async function saveSupplement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !supplementForm.name.trim()) return;
    await finishSave(async () => {
      const { error } = await supabase.from("supplements").insert({
        user_id: userId, name: supplementForm.name.trim(), brand: supplementForm.brand || null,
        serving_label: supplementForm.serving_label || null, status: supplementForm.status
      });
      return { error };
    }, "Supplement added to your tracker.");
    setSupplementForm({ name: "", brand: "", serving_label: "", status: "tracking" });
  }
  async function logSupplement(supplementId: string) {
    if (!userId) return;
    await finishSave(async () => {
      const { error } = await supabase.from("supplement_logs").insert({
        user_id: userId, supplement_id: supplementId, status: "taken"
      });
      return { error };
    }, "Supplement log saved.");
  }
  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId) return;
    await finishSave(async () => {
      const [profileResult, targetResult] = await Promise.all([
        supabase.from("profiles").upsert({
          id: userId, display_name: profileForm.display_name || null, birth_date: profileForm.birth_date || null,
          height_cm: profileForm.height_cm ? Number(profileForm.height_cm) : null,
          sex: profileForm.sex || null, activity_level: profileForm.activity_level || null
        }, { onConflict: "id" }),
        supabase.from("daily_targets").upsert({
          user_id: userId, effective_date: localDate(),
          calorie_target: targetForm.calorie_target ? Number(targetForm.calorie_target) : null,
          protein_g: targetForm.protein_g ? Number(targetForm.protein_g) : null,
          carbs_g: targetForm.carbs_g ? Number(targetForm.carbs_g) : null,
          fat_g: targetForm.fat_g ? Number(targetForm.fat_g) : null,
          water_ml: targetForm.water_ml ? Number(targetForm.water_ml) : null,
          steps: targetForm.steps ? Number(targetForm.steps) : null,
          sleep_minutes: targetForm.sleep_minutes ? Number(targetForm.sleep_minutes) : null
        }, { onConflict: "user_id,effective_date" })
      ]);
      return { error: profileResult.error ?? targetResult.error };
    }, "Profile and daily targets updated.");
  }
  async function saveCapture(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !captureText.trim()) return;
    await finishSave(async () => {
      const { error } = await supabase.from("capture_entries").insert({
        user_id: userId, entry_text: captureText.trim(), entry_type: "unclassified", status: "draft"
      });
      return { error };
    }, "Private draft saved.");
    setCaptureText("");
  }
  async function importAppleHealth(file: File) {
    if (!userId || !file.name.toLowerCase().endsWith(".xml")) {
      notify("Choose the export.xml file from Apple Health."); return;
    }
    setImportingHealth(true);
    try {
      const xml = await file.text();
      const attributes = (source: string) => {
        const result: Record<string, string> = {};
        for (const match of source.matchAll(/([A-Za-z][A-Za-z0-9]*)="([^"]*)"/g)) {
          result[match[1]] = match[2].replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
        }
        return result;
      };
      const records: Record<string, string>[] = [];
      for (const match of xml.matchAll(/<Record\b([^>]*?)\/?\s*>/g)) records.push(attributes(match[1]));
      const stepTotals = new Map<string, number>();
      const weights: { measured_at: string; weight_kg: number }[] = [];
      const sleepSegments: { start: number; end: number; source: string }[] = [];
      for (const row of records) {
        const type = row.type ?? "";
        const start = row.startDate ? new Date(row.startDate) : null;
        const end = row.endDate ? new Date(row.endDate) : start;
        if (!start || Number.isNaN(start.getTime()) || !end || Number.isNaN(end.getTime())) continue;
        if (type === "HKQuantityTypeIdentifierStepCount") {
          const value = Number(row.value);
          if (Number.isFinite(value) && value >= 0) {
            const date = localDate(start);
            stepTotals.set(date, (stepTotals.get(date) ?? 0) + value);
          }
        } else if (type === "HKQuantityTypeIdentifierBodyMass") {
          const value = Number(row.value);
          if (Number.isFinite(value) && value > 0) {
            const unit = (row.unit ?? "kg").toLowerCase();
            const kg = unit === "lb" || unit === "lbs" ? value * 0.45359237 : unit === "g" ? value / 1000 : value;
            weights.push({ measured_at: start.toISOString(), weight_kg: Number(kg.toFixed(2)) });
          }
        } else if (type === "HKCategoryTypeIdentifierSleepAnalysis" && (row.value ?? "").includes("Asleep")) {
          sleepSegments.push({ start: start.getTime(), end: end.getTime(), source: row.sourceName ?? "" });
        }
      }
      const { data: existingSteps, error: stepReadError } = await supabase.from("step_logs").select("log_date").in("log_date", [...stepTotals.keys()]);
      if (stepReadError) throw stepReadError;
      const existingStepDates = new Set((existingSteps ?? []).map((row: { log_date: string }) => row.log_date));
      const stepRows = [...stepTotals.entries()].filter(([date]) => !existingStepDates.has(date)).map(([log_date, total]) => ({
        user_id: userId, log_date, steps: Math.round(total), source: "apple_health_export"
      }));
      if (stepRows.length) {
        const { error } = await supabase.from("step_logs").upsert(stepRows, { onConflict: "user_id,log_date" });
        if (error) throw error;
      }
      let weightAdded = 0;
      if (weights.length) {
        const min = new Date(Math.min(...weights.map((row) => new Date(row.measured_at).getTime()))).toISOString();
        const max = new Date(Math.max(...weights.map((row) => new Date(row.measured_at).getTime()))).toISOString();
        const { data: existing, error } = await supabase.from("body_measurements").select("measured_at").gte("measured_at", min).lte("measured_at", max);
        if (error) throw error;
        const timestamps = new Set((existing ?? []).map((row: { measured_at: string }) => new Date(row.measured_at).getTime()));
        const rows = weights.filter((row) => !timestamps.has(new Date(row.measured_at).getTime())).map((row) => ({ user_id: userId, ...row, notes: "Imported from Apple Health export" }));
        if (rows.length) {
          const { error: insertError } = await supabase.from("body_measurements").insert(rows);
          if (insertError) throw insertError;
          weightAdded = rows.length;
        }
      }
      sleepSegments.sort((a, b) => a.start - b.start);
      const sleepGroups: { start: number; end: number; source: string }[] = [];
      for (const segment of sleepSegments) {
        const last = sleepGroups[sleepGroups.length - 1];
        if (last && last.source === segment.source && segment.start - last.end <= 30 * 60 * 1000) last.end = Math.max(last.end, segment.end);
        else sleepGroups.push({ ...segment });
      }
      let sleepAdded = 0;
      if (sleepGroups.length) {
        const min = new Date(Math.min(...sleepGroups.map((row) => row.end))).toISOString();
        const max = new Date(Math.max(...sleepGroups.map((row) => row.end))).toISOString();
        const { data: existing, error } = await supabase.from("sleep_logs").select("ended_at").gte("ended_at", min).lte("ended_at", max);
        if (error) throw error;
        const timestamps = new Set((existing ?? []).map((row: { ended_at: string }) => new Date(row.ended_at).getTime()));
        const rows = sleepGroups.filter((row) => row.end > row.start && !timestamps.has(row.end)).map((row) => ({
          user_id: userId, started_at: new Date(row.start).toISOString(), ended_at: new Date(row.end).toISOString(),
          notes: "Imported from Apple Health export"
        }));
        if (rows.length) {
          const { error: insertError } = await supabase.from("sleep_logs").insert(rows);
          if (insertError) throw insertError;
          sleepAdded = rows.length;
        }
      }
      await loadData();
      notify(`Apple Health import complete: ${stepRows.length} step days, ${weightAdded} weight records, ${sleepAdded} sleep sessions added.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Apple Health XML could not be imported.");
    } finally {
      setImportingHealth(false);
    }
  }
  async function signOut() {
    await supabase.auth.signOut();
    window.location.replace("/login");
  }

  const headingDate = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  return <main className="min-h-screen">
    <aside className={`fixed inset-y-0 left-0 z-30 w-[250px] border-r border-[#24312b] bg-[#0d1311] p-5 transition-transform md:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="mb-9 flex items-center justify-between"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-[#b8f36b] text-[#10160d]"><Activity size={20}/></div><div><b className="tracking-tight">FITNESS OS</b><div className="text-[10px] tracking-[.2em] text-[#87958d]">PERSONAL PERFORMANCE</div></div></div><button className="md:hidden" onClick={() => setMobileNav(false)} aria-label="Close navigation"><X/></button></div>
      <div className="mb-3 px-3 text-[10px] font-semibold tracking-[.2em] text-[#65736b]">WORKSPACE</div>
      <nav aria-label="Primary navigation" className="fitness-sidebar-nav space-y-1">{navItems.map(({ label, icon: Icon }) => <button key={label} aria-current={tab === label ? "page" : undefined} onClick={() => { setTab(label); setMobileNav(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${tab === label ? "bg-[#b8f36b] font-semibold text-[#10160d]" : "text-[#aab5ae] hover:bg-[#17211c]"}`}><Icon size={17}/>{label}</button>)}</nav>
      <div className="absolute right-5 bottom-5 left-5 border-t border-[#24312b] pt-4 text-[11px] text-[#65736b]">Private account data · secured by Supabase RLS</div>
    </aside>
    <div className="md:pl-[250px]">
      <header className="sticky top-0 z-20 flex min-h-[70px] items-center justify-between border-b border-[#24312b] bg-[#090d0c]/90 px-5 py-3 backdrop-blur-xl md:px-8">
        <div className="flex items-center gap-3"><button className="md:hidden" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu/></button><div><div className="text-xs text-[#87958d]">{headingDate}</div><div className="text-sm font-semibold">Your health, based on your records.</div></div></div>
        <div className="flex items-center gap-3"><span className="hidden max-w-[180px] truncate text-xs text-[#87958d] sm:block">{profile?.display_name || userLabel}</span><button onClick={() => void loadData()} title="Refresh records" className="rounded-xl border border-[#24312b] p-2 text-[#87958d] hover:text-[#b8f36b]"><RefreshCw size={16}/></button><button onClick={signOut} title="Sign out" className="rounded-xl border border-[#24312b] p-2 text-[#87958d] hover:text-[#b8f36b]"><LogOut size={17}/></button></div>
      </header>
      <div className="fitness-content mx-auto max-w-[1450px] p-5 md:p-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-[.18em] text-[#b8f36b]"><Sparkles size={14}/> PERSONAL HEALTH DASHBOARD</div><h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{tab}</h1><p className="mt-2 text-sm text-[#87958d]">Only your saved records are shown. Empty values mean no record has been logged yet.</p></div><span className="rounded-xl border border-[#304036] px-3 py-2 text-xs text-[#87958d]">{loading ? "Syncing records…" : "Synced from your account"}</span></div>
        {loading ? <div className={panelClass}><div className="flex items-center gap-3 text-sm text-[#87958d]"><RefreshCw size={16} className="animate-spin"/> Loading your private records…</div></div> :
        <>
        {tab === "Overview" && <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Latest weight" value={latestMeasurement?.weight_kg == null ? "—" : Number(latestMeasurement.weight_kg).toFixed(1)} unit="kg" note={latestMeasurement ? `Recorded ${formatDate(latestMeasurement.measured_at)}` : "Add your first measurement"} icon={Weight}/>
            <Metric label="Calories today" value={Math.round(totals.calories).toLocaleString("en-IN")} unit="kcal" note={targets?.calorie_target ? `${Math.max(0, Number(targets.calorie_target) - totals.calories).toFixed(0)} kcal to target` : "Log food and set a target"} icon={Flame}/>
            <Metric label="Steps today" value={steps == null ? "—" : steps.toLocaleString("en-IN")} unit="steps" note={steps == null ? "No step record for today" : targets?.steps ? `${Math.max(0, targets.steps - steps).toLocaleString("en-IN")} to target` : "Set a daily steps target"} icon={Footprints}/>
            <Metric label="Latest sleep" value={latestSleepHours == null ? "—" : latestSleepHours.toFixed(1)} unit="hours" note={latestSleep ? `Ended ${formatDate(latestSleep.ended_at)}` : "No sleep record yet"} icon={Moon}/>
          </div>
          <div className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
            <section className={panelClass}>
              <PanelTitle title="Nutrition today" detail="Calculated from the food entries you have saved." action={<button onClick={() => setTab("Nutrition")} className="text-xs text-[#b8f36b]">Open nutrition <ChevronRight size={13} className="inline"/></button>}/>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">{[
                ["Calories", Math.round(totals.calories), targets?.calorie_target, "kcal"],
                ["Protein", Math.round(totals.protein), targets?.protein_g, "g"],
                ["Carbs", Math.round(totals.carbs), targets?.carbs_g, "g"],
                ["Fat", Math.round(totals.fat), targets?.fat_g, "g"]
              ].map(([label, value, goal, unit]) => <div key={String(label)} className="rounded-xl bg-[#17211c] p-3"><div className="text-xs text-[#87958d]">{label}</div><div className="mt-1 text-xl font-semibold">{Number(value).toLocaleString("en-IN")}<span className="ml-1 text-xs font-normal text-[#87958d]">{unit}</span></div><div className="mt-1 text-[10px] text-[#87958d]">{goal ? `Target ${goal} ${unit}` : "Target not set"}</div></div>)}</div>
              <div className="mt-6"><PanelTitle title="Today's food log" detail={`${foods.length} entries recorded today`}/>{foods.length ? <div className="space-y-2">{foods.map((row) => <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#24312b] p-3"><div><div className="text-sm font-medium">{row.food_name}</div><div className="mt-1 text-xs capitalize text-[#87958d]">{row.meal_type} · {row.quantity} {row.serving_unit}</div></div><div className="text-right text-xs"><b>{Math.round(Number(row.calories))} kcal</b><div className="mt-1 text-[#87958d]">{Number(row.protein_g)}g protein</div></div></div>)}</div> : <Empty>No meals logged today. Add a food entry in Nutrition to see your real calorie and macro totals.</Empty>}</div>
            </section>
            <section className={panelClass}>
              <PanelTitle title="Daily activity" detail="Water, steps and workout records."/>
              <div className="space-y-5"><Progress label="Water" value={waterMl} target={targets?.water_ml} unit="ml"/><div className="flex items-center justify-between"><span className="text-xs text-[#87958d]">Log one glass (300 ml)</span><button onClick={() => void addWater()} disabled={saving} className="rounded-lg border border-[#304036] px-3 py-2 text-xs hover:border-[#b8f36b]">+ Add water</button></div><Progress label="Steps" value={steps ?? 0} target={targets?.steps} unit="steps"/><div className="rounded-xl border border-[#304036] p-3"><div className="flex items-center justify-between"><div><div className="text-sm font-medium">{todayWorkouts.length} workout sessions today</div><div className="mt-1 text-xs text-[#87958d]">{todayWorkouts[0]?.title ?? "No workout recorded today"}</div></div><Dumbbell size={18} className="text-[#b8f36b]"/></div><button onClick={() => setTab("Training")} className="mt-3 text-xs text-[#b8f36b]">Open training →</button></div></div>
            </section>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <section className={panelClass}><PanelTitle title="Recent workouts" detail="Saved training sessions." action={<button onClick={() => setTab("Training")} className="text-xs text-[#b8f36b]">Training →</button>}/>{workouts.length ? <div className="space-y-3">{workouts.slice(0, 5).map((row) => <div key={row.id} className="flex justify-between gap-3 border-b border-[#24312b] pb-3 last:border-0"><div className="text-sm font-medium">{row.title}</div><div className="text-xs text-[#87958d]">{formatDate(row.started_at)}</div></div>)}</div> : <Empty>No workouts recorded yet. Save a session in Training to start your history.</Empty>}</section>
            <section className={panelClass}><PanelTitle title="Supplement tracker" detail="Only supplements you add are listed. This is a log, not a dosing recommendation." action={<button onClick={() => setTab("Body & recovery")} className="text-xs text-[#b8f36b]">Manage →</button>}/>{supplements.length ? <div className="space-y-3">{supplements.map((row) => <div key={row.id} className="flex items-center justify-between gap-3"><div><div className="text-sm font-medium">{row.name}</div><div className="text-xs text-[#87958d]">{row.serving_label || row.brand || row.status}</div></div><span className={`rounded-full px-2.5 py-1 text-[10px] ${row.status === "on_hold" ? "bg-amber-900/30 text-amber-200" : "bg-[#1d2b22] text-[#b8f36b]"}`}>{row.status.replace("_", " ")}</span></div>)}</div> : <Empty>No supplements added. Add only the products you currently want to track.</Empty>}</section>
          </div>
          <section className={panelClass}><PanelTitle title="Quick capture" detail="Save a private note now; classify it later."/><form onSubmit={saveCapture} className="flex flex-col gap-3 sm:flex-row"><input value={captureText} onChange={(e) => setCaptureText(e.target.value)} placeholder="Meal, workout, measurement or habit…" className={inputClass}/><button disabled={saving || !captureText.trim()} className="rounded-xl bg-[#b8f36b] px-4 py-2.5 text-sm font-semibold text-[#10160d] disabled:opacity-50">Save draft</button></form><div className="mt-3 text-[11px] text-[#87958d]">{draftCount} private drafts waiting for review</div></section>
        </div>}
        {tab === "Nutrition" && <div className="grid gap-5 xl:grid-cols-[.85fr_1.15fr]">
          <section className={panelClass}><PanelTitle title="Add food" detail="Enter label values or values from a trusted nutrition source. No calories or macros are guessed."/>
            <form onSubmit={saveFood} className="space-y-4"><Field label="Food / meal item" value={foodForm.food_name} onChange={(e) => setFoodForm({ ...foodForm, food_name: e.target.value })} placeholder="e.g. Paneer bhurji" required/>
              <div className="grid grid-cols-2 gap-3"><SelectField label="Meal" value={foodForm.meal_type} onChange={(e) => setFoodForm({ ...foodForm, meal_type: e.target.value })}><option value="breakfast">Breakfast</option><option value="lunch">Lunch</option><option value="dinner">Dinner</option><option value="snack">Snack</option></SelectField><Field label="Quantity" type="number" min="0.01" step="0.01" value={foodForm.quantity} onChange={(e) => setFoodForm({ ...foodForm, quantity: e.target.value })}/></div>
              <Field label="Serving unit" value={foodForm.serving_unit} onChange={(e) => setFoodForm({ ...foodForm, serving_unit: e.target.value })} placeholder="g, bowl, roti, scoop…"/>
              <div className="grid grid-cols-2 gap-3"><Field label="Calories (kcal)" type="number" min="0" step="1" value={foodForm.calories} onChange={(e) => setFoodForm({ ...foodForm, calories: e.target.value })} placeholder="0"/><Field label="Protein (g)" type="number" min="0" step="0.1" value={foodForm.protein_g} onChange={(e) => setFoodForm({ ...foodForm, protein_g: e.target.value })} placeholder="0"/></div>
              <div className="grid grid-cols-2 gap-3"><Field label="Carbs (g)" type="number" min="0" step="0.1" value={foodForm.carbs_g} onChange={(e) => setFoodForm({ ...foodForm, carbs_g: e.target.value })} placeholder="0"/><Field label="Fat (g)" type="number" min="0" step="0.1" value={foodForm.fat_g} onChange={(e) => setFoodForm({ ...foodForm, fat_g: e.target.value })} placeholder="0"/></div>
              <button disabled={saving || !foodForm.food_name.trim()} className="w-full rounded-xl bg-[#b8f36b] px-4 py-3 text-sm font-semibold text-[#10160d] disabled:opacity-50">Save food entry</button></form>
          </section>
          <section className={panelClass}><PanelTitle title="Today's nutrition" detail="Live totals from your saved food entries."/><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[[Math.round(totals.calories), "kcal", "Calories"],[totals.protein.toFixed(1), "g", "Protein"],[totals.carbs.toFixed(1), "g", "Carbs"],[totals.fat.toFixed(1), "g", "Fat"]].map(([value, unit, label]) => <div key={String(label)} className="rounded-xl bg-[#17211c] p-3"><div className="text-xs text-[#87958d]">{label}</div><div className="mt-2 text-xl font-semibold">{value}<span className="ml-1 text-xs font-normal text-[#87958d]">{unit}</span></div></div>)}</div><div className="mt-5 space-y-2">{foods.length ? foods.map((row) => <div key={row.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#24312b] p-3"><div><div className="text-sm font-medium">{row.food_name}</div><div className="mt-1 text-xs capitalize text-[#87958d]">{row.meal_type} · {row.quantity} {row.serving_unit} · {formatTime(row.eaten_at)}</div></div><div className="text-right text-xs"><b>{Math.round(Number(row.calories))} kcal</b><div className="text-[#87958d]">{row.protein_g}P · {row.carbs_g}C · {row.fat_g}F</div></div></div>) : <Empty>No food entries for today. Your totals will appear here after you save a meal.</Empty>}</div></section>
        </div>}
        {tab === "Training" && <div className="grid gap-5 xl:grid-cols-[.85fr_1.15fr]">
          <section className={panelClass}><PanelTitle title="Log a workout" detail="Create a completed session with one exercise and its set records."/>
            <form onSubmit={saveWorkout} className="space-y-4"><Field label="Workout name" value={workoutForm.title} onChange={(e) => setWorkoutForm({ ...workoutForm, title: e.target.value })} placeholder="e.g. Upper body" required/><Field label="Exercise" value={workoutForm.exercise_name} onChange={(e) => setWorkoutForm({ ...workoutForm, exercise_name: e.target.value })} placeholder="e.g. Bench press" required/><div className="grid grid-cols-3 gap-3"><Field label="Sets" type="number" min="1" max="20" value={workoutForm.sets} onChange={(e) => setWorkoutForm({ ...workoutForm, sets: e.target.value })}/><Field label="Reps / set" type="number" min="0" value={workoutForm.reps} onChange={(e) => setWorkoutForm({ ...workoutForm, reps: e.target.value })}/><Field label="Weight kg" type="number" min="0" step="0.5" value={workoutForm.weight_kg} onChange={(e) => setWorkoutForm({ ...workoutForm, weight_kg: e.target.value })} placeholder="Optional"/></div><button disabled={saving || !workoutForm.title.trim() || !workoutForm.exercise_name.trim()} className="w-full rounded-xl bg-[#b8f36b] px-4 py-3 text-sm font-semibold text-[#10160d] disabled:opacity-50">Save workout session</button></form>
          </section>
          <section className={panelClass}><PanelTitle title="Workout history" detail="Sessions are read from workout_sessions. Exercise sets are stored separately."/>
            {workouts.length ? <div className="space-y-3">{workouts.map((row) => <div key={row.id} className="rounded-xl border border-[#24312b] p-4"><div className="flex flex-wrap justify-between gap-2"><div className="font-medium">{row.title}</div><div className="text-xs text-[#87958d]">{formatDate(row.started_at)}</div></div><div className="mt-1 text-xs text-[#87958d]">{row.completed_at ? "Completed" : "In progress"}{row.notes ? ` · ${row.notes}` : ""}</div></div>)}</div> : <Empty>No workout sessions saved yet. Your history will populate from the form on the left.</Empty>}
          </section>
        </div>}
        {tab === "Body & recovery" && <div className="space-y-5">
          <div className="grid gap-5 xl:grid-cols-2">
            <section className={panelClass}><PanelTitle title="Body measurement" detail="Record weight and optional circumference/body-fat readings."/><form onSubmit={saveMeasurement} className="space-y-4"><div className="grid grid-cols-2 gap-3"><Field label="Weight (kg)" type="number" min="1" max="400" step="0.1" value={bodyForm.weight_kg} onChange={(e) => setBodyForm({ ...bodyForm, weight_kg: e.target.value })} placeholder="e.g. 97.5"/><Field label="Waist (cm)" type="number" min="1" step="0.1" value={bodyForm.waist_cm} onChange={(e) => setBodyForm({ ...bodyForm, waist_cm: e.target.value })}/></div><Field label="Body fat (%)" type="number" min="1" max="80" step="0.1" value={bodyForm.body_fat_pct} onChange={(e) => setBodyForm({ ...bodyForm, body_fat_pct: e.target.value })}/><Field label="Notes" value={bodyForm.notes} onChange={(e) => setBodyForm({ ...bodyForm, notes: e.target.value })} placeholder="Optional context"/><button disabled={saving || (!bodyForm.weight_kg && !bodyForm.waist_cm && !bodyForm.body_fat_pct)} className="w-full rounded-xl bg-[#b8f36b] px-4 py-3 text-sm font-semibold text-[#10160d] disabled:opacity-50">Save measurement</button></form></section>
            <section className={panelClass}><PanelTitle title="Activity & recovery" detail="Enter readings from your phone/watch or record them manually."/><div className="space-y-5"><form onSubmit={saveSteps} className="space-y-3"><div className="grid grid-cols-2 gap-3"><Field label="Date" type="date" value={stepForm.log_date} onChange={(e) => setStepForm({ ...stepForm, log_date: e.target.value })}/><Field label="Steps" type="number" min="0" max="200000" value={stepForm.steps} onChange={(e) => setStepForm({ ...stepForm, steps: e.target.value })} placeholder="Daily total"/></div><button disabled={saving || !stepForm.steps} className="rounded-xl border border-[#304036] px-4 py-2 text-xs hover:border-[#b8f36b]">Save step total</button></form><div className="border-t border-[#24312b]"/><form onSubmit={saveSleep} className="space-y-3"><div className="grid grid-cols-2 gap-3"><Field label="Sleep started" type="datetime-local" value={sleepForm.started_at} onChange={(e) => setSleepForm({ ...sleepForm, started_at: e.target.value })}/><Field label="Woke up" type="datetime-local" value={sleepForm.ended_at} onChange={(e) => setSleepForm({ ...sleepForm, ended_at: e.target.value })}/></div><SelectField label="Sleep quality (optional)" value={sleepForm.quality} onChange={(e) => setSleepForm({ ...sleepForm, quality: e.target.value })}><option value="">Not rated</option><option value="good">Good</option><option value="fair">Fair</option><option value="poor">Poor</option></SelectField><button disabled={saving} className="rounded-xl border border-[#304036] px-4 py-2 text-xs hover:border-[#b8f36b]">Save sleep record</button></form></div></section>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <section className={panelClass}><PanelTitle title="Measurement history" detail="Latest readings in your account."/>{measurements.length ? <div className="space-y-2">{measurements.slice(0, 10).map((row) => <div key={row.id} className="flex items-center justify-between gap-3 border-b border-[#24312b] py-2 last:border-0"><span className="text-xs text-[#87958d]">{formatDate(row.measured_at)}</span><span className="text-sm font-medium">{row.weight_kg == null ? "—" : `${Number(row.weight_kg).toFixed(1)} kg`}</span><span className="text-xs text-[#87958d]">{row.waist_cm == null ? "" : `Waist ${row.waist_cm} cm`}</span></div>)}</div> : <Empty>No measurements saved yet.</Empty>}</section>
            <section className={panelClass}><PanelTitle title="Sleep history" detail="Duration is calculated from your recorded start and end times."/>{sleepLogs.length ? <div className="space-y-2">{sleepLogs.map((row) => <div key={row.id} className="flex items-center justify-between gap-3 border-b border-[#24312b] py-2 last:border-0"><span className="text-xs text-[#87958d]">{formatDate(row.ended_at)}</span><b className="text-sm">{hoursBetween(row.started_at, row.ended_at).toFixed(1)} hrs</b><span className="text-xs capitalize text-[#87958d]">{row.quality || "Not rated"}</span></div>)}</div> : <Empty>No sleep records saved yet.</Empty>}</section>
          </div>
          <section className={panelClass}><PanelTitle title="Supplement records" detail="Add products you already use or want to track. Avoid treating the tracker as a recommendation."/><div className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]"><form onSubmit={saveSupplement} className="space-y-3"><Field label="Supplement name" value={supplementForm.name} onChange={(e) => setSupplementForm({ ...supplementForm, name: e.target.value })} placeholder="Product name" required/><Field label="Brand (optional)" value={supplementForm.brand} onChange={(e) => setSupplementForm({ ...supplementForm, brand: e.target.value })}/><Field label="Label serving (optional)" value={supplementForm.serving_label} onChange={(e) => setSupplementForm({ ...supplementForm, serving_label: e.target.value })} placeholder="As written on packaging"/><SelectField label="Tracking status" value={supplementForm.status} onChange={(e) => setSupplementForm({ ...supplementForm, status: e.target.value })}><option value="tracking">Tracking</option><option value="on_hold">On hold</option><option value="discontinued">Discontinued</option></SelectField><button disabled={saving || !supplementForm.name.trim()} className="rounded-xl bg-[#b8f36b] px-4 py-2.5 text-sm font-semibold text-[#10160d]">Add supplement</button></form><div className="space-y-2">{supplements.length ? supplements.map((row) => <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#24312b] p-3"><div><div className="text-sm font-medium">{row.name}</div><div className="mt-1 text-xs text-[#87958d]">{row.brand || "No brand"} · {row.serving_label || "No serving info"} · {row.status.replace("_", " ")}</div></div><button onClick={() => void logSupplement(row.id)} disabled={saving || supplementLogIds.includes(row.id)} className="rounded-lg border border-[#304036] px-3 py-2 text-xs disabled:opacity-50">{supplementLogIds.includes(row.id) ? "Logged today" : "Log taken"}</button></div>) : <Empty>No supplements in your tracker.</Empty>}<p className="text-[11px] leading-5 text-[#87958d]">Only mark a supplement as taken after you have actually taken it. Keep products on hold when you are awaiting medical or pharmacist review.</p></div></div></section>
        </div>}
        {tab === "Settings" && <div className="space-y-5">
          <section className={panelClass}><PanelTitle title="Profile & daily targets" detail="These settings drive your dashboard progress bars. Leave a field empty when you do not have a target."/><form onSubmit={saveSettings} className="space-y-5"><div><div className="mb-3 text-xs font-semibold tracking-wider text-[#b8f36b]">PROFILE</div><div className="grid gap-3 sm:grid-cols-2"><Field label="Display name" value={profileForm.display_name} onChange={(e) => setProfileForm({ ...profileForm, display_name: e.target.value })}/><Field label="Date of birth" type="date" value={profileForm.birth_date} onChange={(e) => setProfileForm({ ...profileForm, birth_date: e.target.value })}/><Field label="Height (cm)" type="number" min="50" max="250" step="0.1" value={profileForm.height_cm} onChange={(e) => setProfileForm({ ...profileForm, height_cm: e.target.value })}/><SelectField label="Sex (optional)" value={profileForm.sex} onChange={(e) => setProfileForm({ ...profileForm, sex: e.target.value })}><option value="">Prefer not to say</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></SelectField><SelectField label="Activity level (optional)" value={profileForm.activity_level} onChange={(e) => setProfileForm({ ...profileForm, activity_level: e.target.value })}><option value="">Not set</option><option value="sedentary">Sedentary</option><option value="light">Light</option><option value="moderate">Moderate</option><option value="active">Active</option><option value="very_active">Very active</option></SelectField></div></div><div className="border-t border-[#24312b] pt-5"><div className="mb-3 text-xs font-semibold tracking-wider text-[#b8f36b]">DAILY TARGETS</div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><Field label="Calories (kcal)" type="number" min="0" value={targetForm.calorie_target} onChange={(e) => setTargetForm({ ...targetForm, calorie_target: e.target.value })}/><Field label="Protein (g)" type="number" min="0" step="0.1" value={targetForm.protein_g} onChange={(e) => setTargetForm({ ...targetForm, protein_g: e.target.value })}/><Field label="Carbs (g)" type="number" min="0" step="0.1" value={targetForm.carbs_g} onChange={(e) => setTargetForm({ ...targetForm, carbs_g: e.target.value })}/><Field label="Fat (g)" type="number" min="0" step="0.1" value={targetForm.fat_g} onChange={(e) => setTargetForm({ ...targetForm, fat_g: e.target.value })}/><Field label="Water (ml)" type="number" min="0" value={targetForm.water_ml} onChange={(e) => setTargetForm({ ...targetForm, water_ml: e.target.value })}/><Field label="Steps" type="number" min="0" value={targetForm.steps} onChange={(e) => setTargetForm({ ...targetForm, steps: e.target.value })}/><Field label="Sleep (minutes)" type="number" min="0" value={targetForm.sleep_minutes} onChange={(e) => setTargetForm({ ...targetForm, sleep_minutes: e.target.value })}/></div></div><button disabled={saving} className="rounded-xl bg-[#b8f36b] px-5 py-3 text-sm font-semibold text-[#10160d] disabled:opacity-50">Save settings</button></form></section>
          <section className={panelClass}><div className="flex items-start gap-3"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#1d2b22] text-[#b8f36b]"><Smartphone/></div><div><h2 className="font-semibold">Add Fitness OS to your iPhone</h2><p className="mt-1 text-xs leading-5 text-[#87958d]">Install this website on your iPhone Home Screen so it opens like an app, without needing to search for the link every time.</p></div></div><ol className="mt-5 space-y-3 text-sm text-[#c7d0ca]"><li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#26362c] text-xs text-[#b8f36b]">1</span><span>Open Fitness OS in <b>Safari</b> on your iPhone.</span></li><li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#26362c] text-xs text-[#b8f36b]">2</span><span>Tap the <b>Share</b> icon in Safari.</span></li><li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#26362c] text-xs text-[#b8f36b]">3</span><span>Choose <b>Add to Home Screen</b>, enable <b>Open as Web App</b> if shown, then tap <b>Add</b>.</span></li></ol><div className="mt-5 rounded-xl border border-[#304036] bg-[#0d1311] p-4"><div className="flex items-center gap-2 text-sm font-medium"><Apple size={17} className="text-[#b8f36b]"/> Apple Health connection</div><p className="mt-2 text-xs leading-5 text-[#87958d]">A Safari web app cannot request HealthKit permissions directly. You can import an Apple Health export here. On iPhone: open Health → profile picture → Export All Health Data. Extract the ZIP in Files, then select export.xml below. Imported steps, weight and sleep records are matched against existing dates/timestamps to avoid duplicates.</p><label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#304036] px-4 py-2.5 text-xs font-semibold text-[#b8f36b] hover:border-[#b8f36b]"><Apple size={15}/>{importingHealth ? "Importing Apple Health…" : "Choose Apple Health export.xml"}<input type="file" accept=".xml,text/xml,application/xml" className="hidden" disabled={importingHealth} onChange={(event) => { const file = event.target.files?.[0]; if (file) void importAppleHealth(file); event.currentTarget.value = ""; }}/></label></div></section>
          <section className={panelClass}><PanelTitle title="Account & privacy" detail="Your records are scoped to your signed-in account by Supabase Row Level Security."/><div className="flex flex-wrap items-center justify-between gap-3"><div className="text-sm">{userLabel || "Signed-in account"}</div><button onClick={signOut} className="rounded-xl border border-[#304036] px-4 py-2.5 text-xs hover:border-[#b8f36b]">Sign out</button></div></section>
        </div>}
        </>
        }
        <footer className="mt-8 flex flex-wrap justify-between gap-2 border-t border-[#24312b] pt-5 text-[11px] text-[#65736b]"><span>FITNESS OS · {draftCount} PRIVATE DRAFTS</span><span>Personal record tracker · Not medical advice</span></footer>
      </div>
    </div>
    <nav aria-label="Mobile navigation" className="fitness-mobile-nav md:hidden">{navItems.map(({ label, icon: Icon }) => <button key={label} aria-current={tab === label ? "page" : undefined} onClick={() => setTab(label)} className={tab === label ? "is-active" : ""}><Icon size={18}/><span>{label === "Body & recovery" ? "Recovery" : label}</span></button>)}</nav>
    {toast && <div role="status" className="fixed right-5 bottom-5 z-50 flex max-w-[min(90vw,480px)] items-center gap-3 rounded-xl border border-[#304036] bg-[#17211c] px-4 py-3 text-sm shadow-xl"><span>{toast}</span><button onClick={() => setToast("")} aria-label="Dismiss notification"><X size={14}/></button></div>}
  </main>;
}
