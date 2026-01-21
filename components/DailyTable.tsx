
import React from 'react';
import { DurationType, MealOption } from '../types';
import { calculateDailyAmount, formatCurrency } from '../utils/calculations';
import { MEAL_LABELS } from '../constants';

interface DailyTableProps {
  date: string;
  shortRate: number;
  longRate: number;
  currentDuration: DurationType;
  currentMeal: MealOption;
  onChange: (duration: DurationType, meal: MealOption) => void;
}

const DailyTable: React.FC<DailyTableProps> = ({ 
  date, 
  shortRate, 
  longRate, 
  currentDuration, 
  currentMeal, 
  onChange 
}) => {
  const mealOptions: MealOption[] = ['none', 'breakfast', 'lunch', 'dinner', 'breakfast_lunch', 'breakfast_dinner', 'lunch_dinner', 'all'];
  const formattedDate = new Date(date).toLocaleDateString('vi-VN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="no-print bg-white p-8 rounded-[2rem] shadow-lg border border-slate-200/60 break-inside-avoid transition-all hover:shadow-2xl hover:border-indigo-200">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 border-b border-slate-100 pb-6">
        <div>
          <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">{formattedDate}</h3>
          <p className="text-sm text-slate-400 font-bold mt-1">Vui lòng chọn thời gian di chuyển và chế độ ăn uống:</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Trạng thái hiện tại</span>
          <div className="text-xs font-black px-5 py-2.5 bg-indigo-600 text-white rounded-2xl shadow-lg flex items-center gap-2">
              <span className="opacity-70">{currentDuration === 'short' ? '8-24 GIỜ' : '24 GIỜ++'}</span>
              <span className="w-1 h-1 bg-white/30 rounded-full"></span>
              <span>{MEAL_LABELS[currentMeal].toUpperCase()}</span>
          </div>
        </div>
      </div>
      
      <div className="overflow-x-auto rounded-3xl border border-slate-200 shadow-inner bg-slate-50/30">
        <table className="min-w-full text-[11px] text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-4 border-r border-slate-200 w-32 font-black text-slate-500 uppercase tracking-tighter text-center">Thời gian</th>
              {mealOptions.map((opt) => (
                <th key={opt} className="p-4 border-r border-slate-200 text-center font-black text-slate-700 leading-tight last:border-r-0 max-w-[80px]">
                  {MEAL_LABELS[opt]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className={`border-b border-slate-100 transition-all ${currentDuration === 'short' ? 'bg-indigo-50/30' : 'opacity-80'}`}>
              <td className={`p-4 border-r border-slate-200 font-black text-slate-900 whitespace-nowrap text-center ${currentDuration === 'short' ? 'bg-white shadow-[inset_-4px_0_0_0_rgba(79,70,229,1)]' : ''}`}>
                <div className="flex flex-col items-center gap-1">
                  <span className="text-base">8 - 24 h</span>
                </div>
              </td>
              {mealOptions.map((opt) => {
                const amount = calculateDailyAmount(shortRate, longRate, opt);
                const isSelected = currentDuration === 'short' && currentMeal === opt;
                return (
                  <td 
                    key={opt} 
                    onClick={() => onChange('short', opt)}
                    className={`p-4 border-r border-slate-200 text-center cursor-pointer transition-all last:border-r-0 font-bold text-sm
                      ${isSelected 
                        ? 'bg-indigo-600 text-white ring-4 ring-indigo-500/20 ring-inset shadow-xl scale-105 rounded-lg z-10' 
                        : 'hover:bg-indigo-50 text-slate-600'
                      }`}
                  >
                    {formatCurrency(amount)}
                  </td>
                );
              })}
            </tr>
            <tr className={`transition-all ${currentDuration === 'long' ? 'bg-indigo-50/30' : 'opacity-80'}`}>
              <td className={`p-4 border-r border-slate-200 font-black text-slate-900 whitespace-nowrap text-center ${currentDuration === 'long' ? 'bg-white shadow-[inset_-4px_0_0_0_rgba(79,70,229,1)]' : ''}`}>
                <div className="flex flex-col items-center gap-1">
                  <span className="text-base">24 h ++</span>
                </div>
              </td>
              {mealOptions.map((opt) => {
                const amount = calculateDailyAmount(longRate, longRate, opt);
                const isSelected = currentDuration === 'long' && currentMeal === opt;
                return (
                  <td 
                    key={opt} 
                    onClick={() => onChange('long', opt)}
                    className={`p-4 border-r border-slate-200 text-center cursor-pointer transition-all last:border-r-0 font-bold text-sm
                      ${isSelected 
                        ? 'bg-indigo-600 text-white ring-4 ring-indigo-500/20 ring-inset shadow-xl scale-105 rounded-lg z-10' 
                        : 'hover:bg-indigo-50 text-slate-600'
                      }`}
                  >
                    {formatCurrency(amount)}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="mt-5 flex justify-between items-center px-2">
         <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest italic flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full"></span>
            Nhấn vào một ô để chọn mức phí mong muốn
         </p>
         <div className="flex gap-4">
             <div className="flex items-center gap-1.5">
                 <div className="w-3 h-3 bg-indigo-600 rounded"></div>
                 <span className="text-[9px] font-black text-slate-500 uppercase">Đang chọn</span>
             </div>
             <div className="flex items-center gap-1.5">
                 <div className="w-3 h-3 bg-slate-100 border border-slate-200 rounded"></div>
                 <span className="text-[9px] font-black text-slate-500 uppercase">Chưa chọn</span>
             </div>
         </div>
      </div>
    </div>
  );
};

export default DailyTable;
