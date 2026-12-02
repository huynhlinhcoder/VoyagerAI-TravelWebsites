import { FormEvent } from "react";
import { formatVndLabel } from "../../../lib/format";
import { expenseCategories, Expense, ExpenseForm } from "../model/tripTools";

type Props = {
  expenses: Expense[];
  total: number;
  budget?: number;
  form: ExpenseForm;
  saving: boolean;
  onFormChange: (form: ExpenseForm) => void;
  onSubmit: (event: FormEvent) => void;
  onRemove: (id: string) => void;
};

export default function ExpensePanel({ expenses, total, budget, form, saving, onFormChange, onSubmit, onRemove }: Props) {
  return (
    <section className="border border-[#171717]/10 bg-white p-6 shadow-[3px_3px_0px_#171717]">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-[#C85C3B]">Budget</p>
          <h2 className="mt-2 font-serif text-4xl">{formatVndLabel(total)}</h2>
        </div>
        <p className="text-sm text-[#171717]/55">{budget ? `of ${formatVndLabel(budget)}` : `${expenses.length} khoản`}</p>
      </div>
      <form onSubmit={onSubmit} className="mt-7 grid gap-3 border-y border-[#171717]/10 py-5 md:grid-cols-[.8fr_1fr_1.3fr_auto]">
        <select
          value={form.category}
          onChange={(event) => onFormChange({ ...form, category: event.target.value })}
          className="route-select border border-[#171717]/30 bg-white p-3 font-mono text-xs text-[#171717] transition-all hover:border-[#171717] focus:border-[#C85C3B] focus:shadow-[2px_2px_0px_#171717] cursor-pointer"
        >
          {expenseCategories.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
        <input
          required
          type="number"
          min="1"
          placeholder="Số tiền VND"
          value={form.amount}
          onChange={(event) => onFormChange({ ...form, amount: event.target.value })}
          className="border border-[#171717]/20 bg-white p-3 font-mono text-xs outline-none focus:border-[#C85C3B]"
        />
        <input
          placeholder="Mô tả"
          value={form.description}
          onChange={(event) => onFormChange({ ...form, description: event.target.value })}
          className="border border-[#171717]/20 bg-white p-3 font-mono text-xs outline-none focus:border-[#C85C3B]"
        />
        <button
          disabled={saving}
          className="route-btn route-btn-primary px-4 py-3 text-xs disabled:opacity-50"
        >
          Thêm
        </button>
      </form>
      <div className="divide-y divide-[#171717]/10">
        {expenses.map((expense) => (
          <div key={expense._id} className="flex items-center justify-between gap-4 py-4 text-sm">
            <div>
              <b>{expense.description || expense.category}</b>
              <p className="mt-1 text-xs text-[#171717]/45">
                {expense.category} · {expense.date ? new Date(expense.date).toLocaleDateString("vi-VN") : "Hôm nay"}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-mono">{formatVndLabel(expense.amount)}</span>
              <button
                type="button"
                onClick={() => onRemove(expense._id)}
                className="text-xs text-[#B33A32] font-semibold hover:underline"
              >
                Xóa
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
