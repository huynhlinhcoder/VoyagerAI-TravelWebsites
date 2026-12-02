export type Expense = {
  _id: string;
  category: string;
  amount: number;
  description?: string;
  date?: string;
};

export type Forecast = {
  date: string;
  tempMax?: number;
  tempMin?: number;
  condition?: string;
  precipitation?: number;
};

export type WeatherStatus = string | null;

export type PackingGroup = { group: string; items: string[] };
export type EmergencyInfo = { numbers?: Record<string, unknown> };
export type ExpenseForm = { category: string; amount: string; description: string };

export const expenseCategories = [
  "food",
  "transport",
  "accommodation",
  "entertainment",
  "shopping",
  "other",
];

export const emptyExpenseForm = (): ExpenseForm => ({
  category: "food",
  amount: "",
  description: "",
});
