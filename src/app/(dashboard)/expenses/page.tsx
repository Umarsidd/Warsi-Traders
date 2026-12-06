import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { todayISO } from "@/lib/erp/helpers";
import type { Expense, ExpenseCategory } from "@/types/database";
import { ExpensesClient, type ExpenseWithCategory } from "./ExpensesClient";

export default async function ExpensesPage() {
  let expenses: ExpenseWithCategory[] = [];
  let categories: ExpenseCategory[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [expRes, catRes] = await Promise.all([
      supabase
        .from("expenses")
        .select("*, expense_categories(name)")
        .is("deleted_at", null)
        .order("expense_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("expense_categories")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true }),
    ]);

    expenses = (expRes.data ?? []).map((row) => {
      const cat = row.expense_categories as { name?: string } | null;
      return {
        ...(row as Expense),
        category_name: cat?.name ?? "General",
      };
    });
    categories = (catRes.data ?? []) as ExpenseCategory[];
  }

  return (
    <ExpensesClient
      expenses={expenses}
      categories={categories}
      today={todayISO()}
    />
  );
}
