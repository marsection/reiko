
import React, { useState, useMemo } from 'react';
import { TripData, DurationType, MealOption, DailyAllowance } from './types';
import { DEFAULT_COUNTRIES, MEAL_LABELS } from './constants';
import DailyTable from './components/DailyTable';
import { calculateDailyAmount, formatCurrency, formatDatePDF } from './utils/calculations';
import { extractTripDetailsFromProgram } from './services/geminiService';
import { Printer, FileUp, Trash2, Calculator, RefreshCcw, FileText, FileIcon, User, MapPin, FileDown } from 'lucide-react';
import mammoth from 'mammoth';
import * as docx from 'docx';

const App: React.FC = () => {
  const [tripData, setTripData] = useState<TripData>({
    userName: '',
    country: DEFAULT_COUNTRIES[0].name,
    shortRate: DEFAULT_COUNTRIES[0].shortRate,
    longRate: DEFAULT_COUNTRIES[0].longRate,
    days: []
  });

  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string, type: 'info' | 'success' | 'error' } | null>(null);
  
  const [dayInput, setDayInput] = useState('');
  const [monthInput, setMonthInput] = useState('');
  const [yearInput, setYearInput] = useState(new Date().getFullYear().toString());

  const mealOptions: MealOption[] = ['none', 'breakfast', 'lunch', 'dinner', 'breakfast_lunch', 'breakfast_dinner', 'lunch_dinner', 'all'];

  const totalAmount = useMemo(() => {
    return tripData.days.reduce((acc, day) => {
      const base = day.durationType === 'short' ? tripData.shortRate : tripData.longRate;
      return acc + calculateDailyAmount(base, tripData.longRate, day.mealOption);
    }, 0);
  }, [tripData]);

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const countryName = e.target.value;
    const country = DEFAULT_COUNTRIES.find(c => c.name === countryName);
    if (country) {
      setTripData(prev => ({
        ...prev,
        country: country.name,
        shortRate: country.shortRate,
        longRate: country.longRate
      }));
    }
  };

  const handleManualRateChange = (field: 'shortRate' | 'longRate', value: string) => {
    const num = parseFloat(value) || 0;
    setTripData(prev => ({ ...prev, [field]: num }));
  };

  const handleManualAdd = () => {
    if (!dayInput || !monthInput || !yearInput) {
      alert("Vui lòng nhập đầy đủ Ngày, Tháng, Năm.");
      return;
    }
    const d = dayInput.padStart(2, '0');
    const m = monthInput.padStart(2, '0');
    const y = yearInput;
    const iso = `${y}-${m}-${d}`;
    const dateObj = new Date(iso);
    if (!isNaN(dateObj.getTime())) {
      const newDay: DailyAllowance = { 
        date: iso, 
        durationType: 'long', 
        mealOption: 'none' 
      };
      setTripData(prev => ({
        ...prev,
        days: [...prev.days, newDay].sort((a, b) => a.date.localeCompare(b.date))
      }));
      setDayInput('');
      setMonthInput('');
    } else {
      alert("Ngày không hợp lệ.");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIsLoading(true);
    setStatusMessage({ text: "AI đang phân tích lịch trình...", type: 'info' });

    try {
      let aiInput: string | { data: string; mimeType: string };
      if (file.type === 'application/pdf') {
        const base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve((reader.result as string).split(',')[1]);
          reader.readAsDataURL(file);
        });
        aiInput = { data: base64, mimeType: 'application/pdf' };
      } else if (file.name.endsWith('.docx')) {
        const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
        aiInput = result.value;
      } else {
        aiInput = await file.text();
      }

      const extracted = await extractTripDetailsFromProgram(aiInput);
      if (extracted.length > 0) {
        setTripData(prev => {
          const existing = new Set(prev.days.map(d => d.date));
          const newOnes: DailyAllowance[] = extracted
            .filter(item => !existing.has(item.date))
            .map(item => ({ 
              date: item.date, 
              durationType: item.durationType as DurationType,
              mealOption: item.mealOption as MealOption 
            }));
          return { ...prev, days: [...prev.days, ...newOnes].sort((a, b) => a.date.localeCompare(b.date)) };
        });
        setStatusMessage({ text: "Đã trích xuất chương trình thành công!", type: 'success' });
      } else {
        setStatusMessage({ text: "Không tìm thấy dữ liệu ngày tháng phù hợp.", type: 'error' });
      }
    } catch (err) {
      setStatusMessage({ text: "Lỗi khi xử lý file.", type: 'error' });
    } finally {
      setIsLoading(false);
      e.target.value = '';
      setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  const resetData = () => {
    if (confirm("Bạn có chắc chắn muốn xóa tất cả dữ liệu hiện tại?")) {
      setTripData({
        userName: '',
        country: DEFAULT_COUNTRIES[0].name,
        shortRate: DEFAULT_COUNTRIES[0].shortRate,
        longRate: DEFAULT_COUNTRIES[0].longRate,
        days: []
      });
    }
  };

  const handleExportPDF = () => {
    const element = document.getElementById('print-area');
    if (!element) return;

    // Classic fix for html2pdf producing blank pages:
    // Scroll to top to avoid html2canvas capturing the empty space above the scrolled viewport
    const currentScroll = window.scrollY;
    window.scrollTo(0, 0);

    const opt = {
      margin: [15, 10, 15, 10],
      filename: `Bao_cao_cong_tac_phi_${tripData.userName || 'Nhan_vien'}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { 
        scale: 2, 
        useCORS: true, 
        letterRendering: true,
        scrollX: 0,
        scrollY: 0,
        windowWidth: document.documentElement.offsetWidth,
        windowHeight: document.documentElement.offsetHeight
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    // @ts-ignore
    html2pdf().set(opt).from(element).save().then(() => {
      // Restore scroll position
      window.scrollTo(0, currentScroll);
    });
  };

  const handleExportDocx = async () => {
    const { Document, Packer, Paragraph, Table, TableRow, TableCell, WidthType, AlignmentType, TextRun, ShadingType, BorderStyle, TableLayoutType } = docx;

    const createTableCell = (text: string | string[], isBold: boolean = false, isHeader: boolean = false, bgColor: string | null = null, width: number | null = null) => {
      const textArray = Array.isArray(text) ? text : [text];
      return new TableCell({
        width: width ? { size: width, type: WidthType.PERCENTAGE } : undefined,
        children: textArray.map(t => new Paragraph({ 
          children: [new TextRun({ text: t, bold: isBold, size: isHeader ? 14 : 16 })], 
          alignment: AlignmentType.CENTER,
          spacing: { before: 20, after: 20 }
        })),
        shading: bgColor ? { fill: bgColor, type: ShadingType.CLEAR } : undefined,
        verticalAlign: docx.VerticalAlign.CENTER,
        margins: { top: 40, bottom: 40, left: 10, right: 10 },
      });
    };

    const sections = [];

    sections.push(new Paragraph({
      children: [new TextRun({ text: "Calculation of travel expenses for local staff (except EU)", size: 22, bold: true })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 }
    }));
    sections.push(new Paragraph({
      children: [new TextRun({ text: `in ${tripData.country}`, size: 20 })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 }
    }));

    sections.push(new Paragraph({
      children: [new TextRun({ text: `8-24 hours: ${formatCurrency(tripData.shortRate)}`, bold: true, size: 18 })],
      alignment: AlignmentType.CENTER
    }));
    sections.push(new Paragraph({
      children: [new TextRun({ text: `24 hours++: ${formatCurrency(tripData.longRate)}`, bold: true, size: 18 })],
      alignment: AlignmentType.CENTER
    }));
    sections.push(new Paragraph({
      children: [new TextRun({ text: "20 % Breakfast, 40% Lunch, 40 % Dinner", size: 16, italic: true })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 300 }
    }));

    tripData.days.forEach((day, idx) => {
      sections.push(new Paragraph({
        children: [
          new TextRun({ text: "Date: ", size: 18 }),
          new TextRun({ text: formatDatePDF(day.date), bold: true, size: 18 }),
          ...(idx === 0 ? [
            new TextRun({ text: "      Name: ", size: 18 }),
            new TextRun({ text: tripData.userName || "____________________", bold: true, size: 18 })
          ] : [])
        ],
        spacing: { before: 300, after: 100 }
      }));

      const headerRow = new TableRow({
        children: [
          createTableCell("", false, true, null, 12),
          createTableCell(["No food", "provided"], false, true, null, 11),
          createTableCell(["Breakfast", "provided"], false, true, null, 11),
          createTableCell(["Lunch", "provided"], false, true, null, 11),
          createTableCell(["Dinner", "provided"], false, true, null, 11),
          createTableCell(["Breakfast and", "Lunch provided"], false, true, null, 11),
          createTableCell(["Breakfast and", "Dinner provided"], false, true, null, 11),
          createTableCell(["Lunch and", "Dinner provided"], false, true, null, 11),
          createTableCell(["All meals", "provided"], false, true, null, 11),
        ],
      });

      const row8_24 = new TableRow({
        children: [
          new TableCell({ 
            width: { size: 12, type: WidthType.PERCENTAGE },
            children: [new Paragraph({ children: [new TextRun({ text: "8-24 hrs", size: 16 })], alignment: AlignmentType.LEFT })],
            verticalAlign: docx.VerticalAlign.CENTER,
            margins: { left: 40 }
          }),
          ...mealOptions.map(opt => {
            const amount = calculateDailyAmount(tripData.shortRate, tripData.longRate, opt);
            const isSelected = day.durationType === 'short' && day.mealOption === opt;
            return createTableCell(formatCurrency(amount), isSelected, false, isSelected ? "F3F4F6" : null, 11);
          })
        ]
      });

      const row24_plus = new TableRow({
        children: [
          new TableCell({ 
            width: { size: 12, type: WidthType.PERCENTAGE },
            children: [new Paragraph({ children: [new TextRun({ text: "24 hrs. ++", size: 16 })], alignment: AlignmentType.LEFT })],
            verticalAlign: docx.VerticalAlign.CENTER,
            margins: { left: 40 }
          }),
          ...mealOptions.map(opt => {
            const amount = calculateDailyAmount(tripData.longRate, tripData.longRate, opt);
            const isSelected = day.durationType === 'long' && day.mealOption === opt;
            return createTableCell(formatCurrency(amount), isSelected, false, isSelected ? "F3F4F6" : null, 11);
          })
        ]
      });

      sections.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        rows: [headerRow, row8_24, row24_plus],
        spacing: { after: 300 }
      }));
    });

    sections.push(new Paragraph({
      children: [
        new TextRun({ text: "Total Amount Daily Allowance: ", bold: true, size: 20, shading: { fill: "00FFFF", type: ShadingType.CLEAR } }),
        new TextRun({ text: `  ${formatCurrency(totalAmount)}  `, bold: true, size: 20 })
      ],
      spacing: { before: 400 }
    }));

    const doc = new Document({
      sections: [{
        properties: {
          page: {
            margin: { top: 720, bottom: 720, left: 720, right: 720 } 
          }
        },
        children: sections,
      }],
    });

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Bao_cao_cong_tac_phi_${tripData.userName || "Nhan_vien"}.docx`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 md:px-8">
      {/* Header UI */}
      <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div className="flex items-center gap-5">
              <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-4 rounded-2xl text-white shadow-xl">
                  <Calculator size={32} />
              </div>
              <div>
                  <h1 className="text-4xl font-black text-slate-900 tracking-tight">Quyết Toán Công Tác Phí</h1>
                  <p className="text-slate-500 text-sm font-semibold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    Hệ thống trích xuất thông minh & In báo cáo chuẩn
                  </p>
              </div>
          </div>
          <div className="flex items-center gap-4">
              {statusMessage && (
                <div className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-bold shadow-md transition-all animate-bounce
                  ${statusMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 
                    statusMessage.type === 'error' ? 'bg-red-50 text-red-700 border border-red-100' :
                    'bg-blue-50 text-blue-700 border border-blue-100'}`}>
                  {statusMessage.text}
                </div>
              )}
              <button onClick={resetData} className="p-4 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-red-500 hover:border-red-200 transition-all shadow-sm group" title="Xóa dữ liệu">
                 <RefreshCcw size={22} className="group-hover:rotate-180 transition-transform duration-500" />
              </button>
          </div>
      </div>

      {/* Main Configuration Form */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-3 gap-8 mb-16">
        <div className="lg:col-span-2 bg-white p-10 rounded-[2.5rem] shadow-2xl border border-slate-100 space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="relative">
                  <label className="flex items-center gap-2 text-[11px] font-black text-slate-500 mb-3 uppercase tracking-widest">
                    <User size={14} className="text-indigo-500" /> Họ và Tên Nhân Viên
                  </label>
                  <input 
                    type="text" 
                    placeholder="VD: Nguyễn Văn A" 
                    value={tripData.userName} 
                    onChange={(e) => setTripData(prev => ({ ...prev, userName: e.target.value }))} 
                    className="w-full p-5 border border-slate-200 rounded-3xl bg-slate-50/50 outline-none font-bold text-slate-900 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-lg shadow-sm" 
                  />
                </div>
                <div className="relative">
                  <label className="flex items-center gap-2 text-[11px] font-black text-slate-500 mb-3 uppercase tracking-widest">
                    <MapPin size={14} className="text-indigo-500" /> Địa điểm công tác
                  </label>
                  <select 
                    value={tripData.country} 
                    onChange={handleCountryChange} 
                    className="w-full p-5 border border-slate-200 rounded-3xl bg-slate-50/50 outline-none font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-lg shadow-sm cursor-pointer appearance-none"
                  >
                    {DEFAULT_COUNTRIES.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-8 bg-slate-900 p-10 rounded-[2rem] text-white shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
                  <Calculator size={180} />
              </div>
              <div className="relative z-10">
                <label className="block text-[10px] font-black text-slate-400 mb-3 uppercase tracking-widest">Định mức 8-24h (Short)</label>
                <div className="flex items-center bg-white/10 rounded-2xl border border-white/10 focus-within:border-indigo-400 overflow-hidden transition-all backdrop-blur-md">
                  <span className="pl-5 text-slate-400 font-bold text-xl">€</span>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={tripData.shortRate} 
                    onChange={(e) => handleManualRateChange('shortRate', e.target.value)} 
                    className="w-full p-5 bg-transparent outline-none font-black text-2xl text-white" 
                  />
                </div>
              </div>
              <div className="relative z-10">
                <label className="block text-[10px] font-black text-slate-400 mb-3 uppercase tracking-widest">Định mức 24h++ (Long)</label>
                <div className="flex items-center bg-white/10 rounded-2xl border border-white/10 focus-within:border-indigo-400 overflow-hidden transition-all backdrop-blur-md">
                  <span className="pl-5 text-slate-400 font-bold text-xl">€</span>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={tripData.longRate} 
                    onChange={(e) => handleManualRateChange('longRate', e.target.value)} 
                    className="w-full p-5 bg-transparent outline-none font-black text-2xl text-white" 
                  />
                </div>
              </div>
            </div>
        </div>

        <div className="bg-gradient-to-b from-indigo-600 to-blue-700 p-10 rounded-[2.5rem] text-white flex flex-col justify-between shadow-2xl">
          <div>
            <h2 className="text-2xl font-black mb-8 uppercase tracking-tight flex items-center gap-3">
               <FileUp size={24} /> Lịch trình
            </h2>
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-white/50 uppercase block text-center">Ngày</label>
                  <input type="number" placeholder="DD" value={dayInput} onChange={(e) => setDayInput(e.target.value)} className="w-full p-4 bg-white/10 rounded-2xl text-center font-black outline-none border border-white/5 focus:bg-white/20 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-white/50 uppercase block text-center">Tháng</label>
                  <input type="number" placeholder="MM" value={monthInput} onChange={(e) => setMonthInput(e.target.value)} className="w-full p-4 bg-white/10 rounded-2xl text-center font-black outline-none border border-white/5 focus:bg-white/20 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-white/50 uppercase block text-center">Năm</label>
                  <input type="number" placeholder="YYYY" value={yearInput} onChange={(e) => setYearInput(e.target.value)} className="w-full p-4 bg-white/10 rounded-2xl text-center font-black outline-none border border-white/5 focus:bg-white/20 transition-all" />
                </div>
              </div>
              <button onClick={handleManualAdd} className="w-full bg-white text-indigo-700 p-5 rounded-2xl font-black shadow-xl hover:bg-slate-50 hover:-translate-y-1 active:translate-y-0 transition-all">THÊM NGÀY THỦ CÔNG</button>
              <div className="relative py-2"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/20"></div></div><div className="relative flex justify-center text-[10px] font-black uppercase tracking-widest"><span className="bg-indigo-600 px-4 text-white/60">HOẶC</span></div></div>
              <label className="block w-full border-2 border-dashed border-white/30 rounded-3xl p-8 text-center cursor-pointer hover:bg-white/10 hover:border-white/50 transition-all group">
                <input type="file" className="hidden" onChange={handleFileUpload} accept=".pdf,.docx,.txt" disabled={isLoading} />
                <div className="flex justify-center gap-3 mb-4">
                   <FileIcon className="text-white/40 group-hover:scale-110 transition-transform" size={28} />
                   <FileText className="text-white group-hover:scale-110 transition-transform" size={28} />
                </div>
                <span className="text-[11px] font-black uppercase tracking-widest block">
                  {isLoading ? "AI ĐANG XỬ LÝ..." : "TẢI LỊCH TRÌNH (PDF/DOCX)"}
                </span>
                <p className="text-[9px] text-white/40 mt-2 font-medium">Tự động trích xuất ngày & bữa ăn</p>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Daily Detail Section */}
      <div className="no-print mb-16">
        <div className="flex items-baseline justify-between mb-8">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">1. Chi tiết cấu hình theo ngày</h2>
            <span className="text-slate-400 font-bold text-sm bg-slate-100 px-4 py-1 rounded-full">{tripData.days.length} ngày đã thêm</span>
        </div>
        <div className="space-y-8">
            {tripData.days.length === 0 && (
               <div className="py-24 bg-white rounded-[2.5rem] border-2 border-dashed border-slate-200 text-center flex flex-col items-center justify-center gap-4">
                  <div className="text-slate-200">
                      <FileText size={64} />
                  </div>
                  <p className="text-slate-400 font-black uppercase tracking-widest">Chưa có ngày nào được thêm vào lịch trình.</p>
                  <p className="text-slate-300 text-sm font-medium">Sử dụng form bên trên để thêm thủ công hoặc tải file lên.</p>
               </div>
            )}
            {tripData.days.map((day) => (
              <div key={day.date} className="relative group">
                <button 
                  onClick={() => setTripData(p => ({ ...p, days: p.days.filter(d => d.date !== day.date) }))} 
                  className="absolute -top-3 -right-3 p-3 bg-red-500 text-white rounded-2xl shadow-xl opacity-0 group-hover:opacity-100 transition-all hover:scale-110 z-20"
                >
                  <Trash2 size={20} />
                </button>
                <DailyTable 
                  date={day.date}
                  shortRate={tripData.shortRate}
                  longRate={tripData.longRate}
                  currentDuration={day.durationType}
                  currentMeal={day.mealOption}
                  onChange={(dur, meal) => setTripData(prev => ({
                    ...prev,
                    days: prev.days.map(d => d.date === day.date ? { ...d, durationType: dur, mealOption: meal } : d)
                  }))}
                />
              </div>
            ))}
        </div>
      </div>

      {/* Report Section */}
      {tripData.days.length > 0 && (
        <div className="mt-24">
          <div className="no-print flex flex-col md:flex-row items-center justify-between mb-10 border-t border-slate-200 pt-16 gap-6">
            <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">2. Báo cáo quyết toán cuối cùng</h2>
                <p className="text-slate-500 text-lg font-medium mt-1">Lựa chọn định dạng để tải báo cáo về máy.</p>
            </div>
            <div className="flex gap-4">
                <button 
                    onClick={handleExportPDF} 
                    className="group relative bg-red-600 text-white px-8 py-5 rounded-[1.5rem] font-black flex items-center gap-3 shadow-2xl hover:bg-red-700 transition-all hover:scale-105"
                >
                    <FileDown size={24} /> 
                    LƯU PDF
                </button>
                <button 
                    onClick={handleExportDocx} 
                    className="group relative bg-blue-600 text-white px-8 py-5 rounded-[1.5rem] font-black flex items-center gap-3 shadow-2xl hover:bg-blue-700 transition-all hover:scale-105"
                >
                    <FileText size={24} /> 
                    LƯU WORD (.docx)
                </button>
            </div>
          </div>
          
          <div id="print-area" className="print-report bg-white p-14 text-black font-sans shadow-none border-none" style={{ backgroundColor: 'white' }}>
             <div className="max-w-4xl mx-auto text-black font-sans leading-normal">
                <div className="text-center mb-8">
                   <h1 className="text-[20px] mb-4 font-normal text-black">Calculation of travel expenses for local staff (except EU)</h1>
                   <h2 className="text-[18px] text-black font-normal mb-8">in {tripData.country}</h2>
                </div>

                <div className="flex flex-col items-center mb-12">
                   <div className="w-full max-w-[400px]">
                      <div className="flex justify-between items-baseline mb-2">
                         <span className="font-bold text-[14px]">8-24 hours</span>
                         <div className="flex-1 border-b border-black mx-2 relative -top-1"></div>
                         <span className="font-bold text-[14px]">{formatCurrency(tripData.shortRate)}</span>
                      </div>
                      <div className="flex justify-between items-baseline mb-6">
                         <span className="font-bold text-[14px]">24 hours++</span>
                         <div className="flex-1 border-b border-black mx-2 relative -top-1"></div>
                         <span className="font-bold text-[14px]">{formatCurrency(tripData.longRate)}</span>
                      </div>
                      <p className="text-[13px] font-bold text-center">20 % Breakfast, 40% Lunch, 40 % Dinner</p>
                   </div>
                </div>

                {tripData.days.map((day, idx) => (
                  <div key={day.date} className="mb-12 break-inside-avoid">
                     <div className="flex gap-12 mb-4 items-baseline">
                        <p className="text-black text-[16px]">
                          <span className="border-b border-black pb-0.5">Date:</span> 
                          <span className="font-bold ml-4">{formatDatePDF(day.date)}</span>
                        </p>
                        {idx === 0 && (
                          <p className="text-black text-[16px] flex-1">
                            <span className="border-b border-black pb-0.5">Name:</span> 
                            <span className="font-bold ml-4">{tripData.userName || '...................................................'}</span>
                          </p>
                        )}
                     </div>

                     <table className="w-full border-collapse border border-black text-[9px] text-center text-black" style={{ tableLayout: 'fixed' }}>
                        <thead>
                           <tr>
                              <th className="border border-black p-1.5 w-[50px] font-normal"></th>
                              <th className="border border-black p-1.5 font-normal">No food<br/>provided</th>
                              <th className="border border-black p-1.5 font-normal">Breakfast<br/>provided</th>
                              <th className="border border-black p-1.5 font-normal">Lunch<br/>provided</th>
                              <th className="border border-black p-1.5 font-normal">Dinner<br/>provided</th>
                              <th className="border border-black p-1.5 font-normal">Breakfast<br/>and Lunch<br/>provided</th>
                              <th className="border border-black p-1.5 font-normal">Breakfast<br/>and Dinner<br/>provided</th>
                              <th className="border border-black p-1.5 font-normal">Lunch<br/>and Dinner<br/>provided</th>
                              <th className="border border-black p-1.5 font-normal">All meals<br/>provided</th>
                           </tr>
                        </thead>
                        <tbody>
                           <tr>
                              <td className="border border-black p-1.5 text-left font-normal">8-24 hrs</td>
                              {mealOptions.map(opt => {
                                 const amount = calculateDailyAmount(tripData.shortRate, tripData.longRate, opt);
                                 const isSelected = day.durationType === 'short' && day.mealOption === opt;
                                 return (
                                    <td key={opt} className={`border border-black p-1.5 ${isSelected ? 'font-bold bg-gray-100' : 'font-normal'}`} style={{ wordBreak: 'break-word' }}>
                                       {formatCurrency(amount)}
                                    </td>
                                 );
                              })}
                           </tr>
                           <tr>
                              <td className="border border-black p-1.5 text-left font-normal">24 hrs. ++</td>
                              {mealOptions.map(opt => {
                                 const amount = calculateDailyAmount(tripData.longRate, tripData.longRate, opt);
                                 const isSelected = day.durationType === 'long' && day.mealOption === opt;
                                 return (
                                    <td key={opt} className={`border border-black p-1.5 ${isSelected ? 'font-bold bg-gray-100' : 'font-normal'}`} style={{ wordBreak: 'break-word' }}>
                                       {formatCurrency(amount)}
                                    </td>
                                 );
                              })}
                           </tr>
                        </tbody>
                     </table>
                  </div>
                ))}

                <div className="mt-12 flex items-center gap-8">
                   <div className="bg-[#00FFFF] border border-black px-4 py-1.5 text-[14px] font-bold">
                      Total Amount Daily Allowance:
                   </div>
                   <div className="border border-black px-12 py-1.5 font-bold text-[14px] min-w-[120px] text-center">
                     {formatCurrency(totalAmount)}
                   </div>
                </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
