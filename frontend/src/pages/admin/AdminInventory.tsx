import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Minus, AlertTriangle, History } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Ingredient, IngredientLog } from '../../types';
import { useStore } from '../../context/StoreContext';

export const AdminInventory: React.FC = () => {
  const { notify, realtimeTick } = useStore();
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [logs, setLogs] = useState<IngredientLog[]>([]);
  const [newName, setNewName] = useState('');
  const [newUnit, setNewUnit] = useState('kg');
  const [newStock, setNewStock] = useState(10);
  const [newMin, setNewMin] = useState(5);

  const load = useCallback(async () => {
    const res = await apiFetch<{ ingredients: Ingredient[]; logs: IngredientLog[] }>('/api/admin/inventory');
    setIngredients(res.ingredients);
    setLogs(res.logs);
  }, []);

  useEffect(() => {
    load();
  }, [load, realtimeTick]);

  const adjust = async (id: number, delta: number) => {
    try {
      await apiFetch(`/api/admin/inventory/${id}/adjust`, {
        method: 'PUT',
        body: JSON.stringify({ change_amount: delta, reason: delta > 0 ? 'Restock' : 'Manual usage' }),
      });
      await load();
      notify('Stock updated');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/inventory', {
        method: 'POST',
        body: JSON.stringify({ name: newName, unit: newUnit, stock: newStock, min_threshold: newMin }),
      });
      setNewName('');
      await load();
      notify('Ingredient added');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold gold-gradient-text">Inventory Management</h1>
        <p className="text-xs text-champagne/55">Monitor ingredient stock, low-stock alerts, and usage logs</p>
      </div>

      {/* Add Ingredient */}
      <form onSubmit={handleAdd} className="luxury-card rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
        <div className="sm:col-span-2">
          <label className="block text-[11px] text-champagne/60 mb-1">Ingredient Name</label>
          <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Jasmine Tea Leaves" className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
        </div>
        <div>
          <label className="block text-[11px] text-champagne/60 mb-1">Unit</label>
          <input required value={newUnit} onChange={(e) => setNewUnit(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
        </div>
        <div>
          <label className="block text-[11px] text-champagne/60 mb-1">Initial / Alert Min</label>
          <div className="flex gap-1.5">
            <input type="number" min={0} step="0.5" value={newStock} onChange={(e) => setNewStock(Number(e.target.value))} className="w-1/2 px-2.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
            <input type="number" min={0} step="0.5" value={newMin} onChange={(e) => setNewMin(Number(e.target.value))} className="w-1/2 px-2.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
          </div>
        </div>
        <button type="submit" className="gold-btn py-2.5 px-4 rounded-xl text-xs">
          + Add Stock Item
        </button>
      </form>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 luxury-card rounded-3xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase text-gold-400/80 bg-white/[0.02]">
              <tr>
                <th className="p-4">Ingredient</th>
                <th className="p-4">Stock</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {ingredients.map((ing) => {
                const low = ing.stock <= ing.min_threshold;
                return (
                  <tr key={ing.id}>
                    <td className="p-4 font-medium text-champagne">{ing.name}</td>
                    <td className="p-4 font-bold text-gold-400">
                      {ing.stock} {ing.unit}
                    </td>
                    <td className="p-4">
                      {low ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          <AlertTriangle className="w-3 h-3" /> Low (&le;{ing.min_threshold})
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[11px] bg-emerald-500/15 text-emerald-300">Healthy</span>
                      )}
                    </td>
                    <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                      <button onClick={() => adjust(ing.id, -1)} className="p-1.5 rounded-lg border border-white/10 hover:border-red-400 text-champagne/80">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => adjust(ing.id, 1)} className="p-1.5 rounded-lg border border-white/10 hover:border-gold-400 text-gold-400">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => adjust(ing.id, 5)} className="px-2 py-1 rounded-lg border border-gold-500/30 text-[11px] text-gold-400 hover:bg-gold-500/10">
                        +5
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="xl:col-span-5 luxury-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-gold-400">
            <History className="w-4 h-4" />
            <h2 className="font-display text-xl font-bold text-champagne">Usage &amp; Restock History</h2>
          </div>
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {logs.map((l) => (
              <div key={l.id} className="flex items-center justify-between text-xs p-3 rounded-xl bg-white/[0.02] border border-white/5">
                <div>
                  <div className="font-medium text-champagne">{l.ingredient_name}</div>
                  <div className="text-champagne/45">{l.reason} • {new Date(l.created_at).toLocaleString()}</div>
                </div>
                <span className={`font-bold ${l.change_amount >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {l.change_amount >= 0 ? `+${l.change_amount}` : l.change_amount}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
