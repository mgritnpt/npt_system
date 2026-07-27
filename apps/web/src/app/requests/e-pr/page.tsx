'use client';

import { useState } from 'react';
import { ShoppingCart, Send, Plus, DollarSign, Package } from 'lucide-react';

export default function EPRPage() {
  const [items, setItems] = useState([
    { description: 'เครื่องคอมพิวเตอร์ Laptop สำหรับพนักงานใหม่ (IT Department)', quantity: 1, unitPrice: 35000 },
  ]);

  const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="glass-panel p-8 space-y-6">
        <div className="flex items-center space-x-3 border-b border-slate-700/60 pb-4">
          <div className="bg-emerald-500/10 p-2.5 rounded-lg text-emerald-400">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-100">ระบบขออนุมัติสั่งซื้อสินค้าและอุปกรณ์ (E-PR Request)</h1>
            <p className="text-xs text-slate-400">ยื่นเรื่องขอเปิดใบสั่งซื้ออุปกรณ์คอมพิวเตอร์ เครื่องใช้สำนักงาน และซอฟต์แวร์</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">รายการสินค้า/อุปกรณ์ที่ต้องการขออนุมัติ (Items)</h2>
            <button
              onClick={() => setItems([...items, { description: '', quantity: 1, unitPrice: 0 }])}
              className="px-3 py-1.5 bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 rounded-md text-xs font-semibold hover:bg-emerald-600/30 transition flex items-center space-x-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มรายการ</span>
            </button>
          </div>

          <div className="space-y-3">
            {items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 bg-slate-900 border border-slate-800 rounded-lg text-sm items-center">
                <div className="md:col-span-6">
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => {
                      const updated = [...items];
                      updated[idx].description = e.target.value;
                      setItems(updated);
                    }}
                    placeholder="รายละเอียดสินค้า/บริการ..."
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded text-slate-200 text-xs"
                  />
                </div>
                <div className="md:col-span-2">
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(e) => {
                      const updated = [...items];
                      updated[idx].quantity = parseInt(e.target.value, 10) || 1;
                      setItems(updated);
                    }}
                    placeholder="จำนวน"
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded text-slate-200 text-xs text-center"
                  />
                </div>
                <div className="md:col-span-4">
                  <input
                    type="number"
                    value={item.unitPrice}
                    onChange={(e) => {
                      const updated = [...items];
                      updated[idx].unitPrice = parseFloat(e.target.value) || 0;
                      setItems(updated);
                    }}
                    placeholder="ราคา/หน่วย (บาท)"
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded text-slate-200 text-xs text-right"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 bg-slate-900/90 rounded-xl border border-slate-800 flex justify-between items-center text-sm font-semibold">
            <span className="text-slate-400">ราคารวมประมาณการสุทธิ (Total Amount):</span>
            <span className="text-xl font-bold font-mono text-emerald-400">
              {totalAmount.toLocaleString()} THB
            </span>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-700/60">
            <button
              onClick={() => alert('ยื่นคำร้อง E-PR เรียบร้อยแล้ว (Request No: EPR-202607-0001)')}
              className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-medium rounded-lg shadow-lg shadow-emerald-900/30 transition flex items-center space-x-2 text-sm"
            >
              <Send className="w-4 h-4" />
              <span>ยื่นคำร้องขอเปิดใบอนุมัติซื้อ (Submit E-PR)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
