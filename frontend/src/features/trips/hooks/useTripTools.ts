import { FormEvent, useEffect, useState } from "react";
import { expensesApi, tripToolsApi } from "../../../lib/api";
import { useAuth } from "../../../store/auth";
import { emptyExpenseForm, Expense, ExpenseForm, Forecast, PackingGroup, EmergencyInfo } from "../model/tripTools";

export function useTripTools(tripId?: string) {
  const user = useAuth((state) => state.user);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [total, setTotal] = useState(0);
  const [budget, setBudget] = useState<number>();
  const [forecast, setForecast] = useState<Forecast[]>([]);
  const [weatherMessage, setWeatherMessage] = useState<string | null>(null);
  const [packing, setPacking] = useState<PackingGroup[]>([]);
  const [emergency, setEmergency] = useState<EmergencyInfo | null>(null);
  const [form, setForm] = useState<ExpenseForm>(emptyExpenseForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!tripId || !user) return;
    try {
      const results = await Promise.allSettled([
        expensesApi.list(tripId),
        tripToolsApi.weather(tripId),
        tripToolsApi.packingList(tripId),
        tripToolsApi.emergency(tripId),
      ]);
      const [expenseResult, weatherResult, packingResult, emergencyResult] = results;
      if (expenseResult.status === "fulfilled") {
        setExpenses(expenseResult.value.expenses as Expense[]);
        setTotal(expenseResult.value.totals.total);
        setBudget(expenseResult.value.budget);
      }
      if (weatherResult.status === "fulfilled") {
        setForecast(weatherResult.value.forecast as Forecast[]);
        setWeatherMessage(weatherResult.value.message || null);
      }
      if (packingResult.status === "fulfilled") setPacking(packingResult.value.packingList as PackingGroup[]);
      if (emergencyResult.status === "fulfilled") setEmergency(emergencyResult.value);

      const failedResult = results.find((result) => result.status === "rejected");
      if (failedResult?.status === "rejected") {
        setError(failedResult.reason instanceof Error ? failedResult.reason.message : "Một số công cụ chưa tải được.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải công cụ hành trình.");
    }
  };

  useEffect(() => { void load(); }, [tripId, user]);

  const addExpense = async (event: FormEvent) => {
    event.preventDefault();
    if (!tripId || !form.amount) return;
    setSaving(true);
    setError("");
    try {
      await expensesApi.create({ tripId, category: form.category, amount: Number(form.amount), currency: "VND", description: form.description });
      setForm(emptyExpenseForm());
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể thêm chi phí.");
    } finally {
      setSaving(false);
    }
  };

  const removeExpense = async (expenseId: string) => {
    setError("");
    try {
      await expensesApi.remove(expenseId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa chi phí.");
    }
  };

  return { expenses, total, budget, forecast, weatherMessage, packing, emergency, form, setForm, saving, error, addExpense, removeExpense };
}
