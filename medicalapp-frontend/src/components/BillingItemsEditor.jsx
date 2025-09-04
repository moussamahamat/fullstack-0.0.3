import React from "react";
import { PlusCircleIcon, TrashIcon } from "@heroicons/react/24/outline";

export default function BillingItemsEditor({ items, setItems }) {
  const updateItem = (index, field, value) => {
    const next = [...items];
    next[index] = { ...next[index], [field]: value };
    setItems(next);
  };

  const addItem = () => {
    setItems([
      ...items,
      { description: "", quantity: 1, unit_price: "0.00", discount: "0.00", tax_rate: "0.00" },
    ]);
  };

  const removeItem = (index) => {
    const next = items.filter((_, i) => i !== index);
    setItems(next);
  };

  const toNumber = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  };

  const lineSubtotal = (it) => toNumber(it.quantity) * toNumber(it.unit_price);
  const lineDiscounted = (it) => Math.max(lineSubtotal(it) - toNumber(it.discount), 0);
  const lineTax = (it) => (lineDiscounted(it) * (toNumber(it.tax_rate) / 100));
  const lineTotal = (it) => lineDiscounted(it) + lineTax(it);

  const totalAmount = items.reduce((sum, it) => sum + lineTotal(it), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="inline-block h-5 w-5 text-emerald-600 text-center font-bold">#</span>
          <h4 className="text-sm font-medium text-gray-900">Line Items</h4>
        </div>
        <button 
          type="button" 
          onClick={addItem} 
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 hover:text-emerald-800 transition-colors duration-200"
        >
          <PlusCircleIcon className="h-4 w-4" /> 
          Add item
        </button>
      </div>

      <div className="space-y-3">
        {items.length === 0 && (
          <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
            <span className="h-12 w-12 text-gray-300 mx-auto mb-2 flex items-center justify-center text-2xl font-bold">#</span>
            <p className="text-sm">No items added yet</p>
            <p className="text-xs text-gray-400">Click "Add item" to start building your bill</p>
          </div>
        )}
        
        {items.map((item, index) => (
          <div key={index} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-end">
              <div className="lg:col-span-4">
                <label className="block text-xs font-medium text-gray-700 mb-2">Description *</label>
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) => updateItem(index, "description", e.target.value)}
                  className="w-full px-2 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors duration-200"
                  placeholder="e.g., Consultation, Lab Test, Medication"
                  maxLength={200}
                />
              </div>
              
              <div className="lg:col-span-1">
                <label className="block text-xs font-medium text-gray-700 mb-2">Qty</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, "quantity", e.target.value)}
                  className="w-full px-2 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors duration-200"
                />
              </div>
              
              <div className="lg:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-2">Unit Price</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  value={item.unit_price}
                  onChange={(e) => updateItem(index, "unit_price", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors duration-200"
                />
              </div>
              
              <div className="lg:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-2">Discount</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  value={item.discount}
                  onChange={(e) => updateItem(index, "discount", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors duration-200"
                />
              </div>
              
              <div className="lg:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-2">Tax %</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  max="100"
                  value={item.tax_rate}
                  onChange={(e) => updateItem(index, "tax_rate", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors duration-200"
                />
              </div>
              
              <div className="lg:col-span-1 flex lg:justify-end">
                <button 
                  type="button" 
                  onClick={() => removeItem(index)} 
                  className="inline-flex items-center justify-center w-9 h-9 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors duration-200"
                  title="Remove item"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
            
            <div className="mt-3 pt-3 border-t border-gray-100">
              <div className="text-xs text-gray-500">
                Item {index + 1}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-block h-5 w-5 text-emerald-600 text-center font-bold">#</span>
            <span className="text-sm font-medium text-emerald-800">Grand Total</span>
          </div>
          <div className="text-lg font-bold text-emerald-900">
            {totalAmount.toFixed(2)}
          </div>
        </div>
      </div>
    </div>
  );
}
