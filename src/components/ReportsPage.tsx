import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, BarChart3, CreditCard, FileText, ShoppingBag, Wallet, Clock, Calendar } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Collection, RetailSale, Sale, TedarikciFaturasi } from "@/pages/Index";

type ReportsPageProps = { sales: Sale[]; collections: Collection[]; retailSales: RetailSale[]; tedarikciFaturalari: TedarikciFaturasi[] };
const money = (value: number) => `${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} TL`;
const currentMonth = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 7);

const AYLAR: { value: string; label: string }[] = [
  { value: "01", label: "Ocak" },
  { value: "02", label: "Şubat" },
  { value: "03", label: "Mart" },
  { value: "04", label: "Nisan" },
  { value: "05", label: "Mayıs" },
  { value: "06", label: "Haziran" },
  { value: "07", label: "Temmuz" },
  { value: "08", label: "Ağustos" },
  { value: "09", label: "Eylül" },
  { value: "10", label: "Ekim" },
  { value: "11", label: "Kasım" },
  { value: "12", label: "Aralık" },
];

const ReportsPage = ({ sales, collections, retailSales, tedarikciFaturalari }: ReportsPageProps) => {
  const [month, setMonth] = useState(currentMonth);
  const customerSales = sales.reduce((sum, sale) => sum + sale.total, 0);
  const totalCollections = collections.reduce((sum, item) => sum + item.amount, 0);
  const totalAlacaklar = customerSales - totalCollections;

  const totalFaturaTutar = tedarikciFaturalari.reduce((sum, f) => sum + f.tutar, 0);
  const totalFaturaOdenen = tedarikciFaturalari.reduce((sum, f) => sum + f.odenenTutar, 0);
  const totalBorç = totalFaturaTutar - totalFaturaOdenen;

  const getYearMonth = (dateStr: string) => {
    const parts = dateStr.split(/[\.\/-]/);
    if (parts.length === 3 && parts[2].length === 4) return `${parts[2]}-${parts[1]}`;
    return dateStr.slice(0, 7);
  };

  const monthSales = sales.filter(s => getYearMonth(s.date) === month).reduce((sum, s) => sum + s.total, 0);
  const monthCollections = collections.filter(c => getYearMonth(c.date) === month).reduce((sum, c) => sum + c.amount, 0);
  const monthRetail = retailSales.filter(s => getYearMonth(s.date) === month).reduce((sum, s) => sum + s.total, 0);

  const reportCards = [
    { title: "Toplam satışlar", value: money(customerSales + retailSales.reduce((sum, sale) => sum + sale.total, 0)), icon: ArrowUpRight, color: "bg-[#eaf3f1] text-[#247b78]" },
    { title: "Toplam tahsilatlar", value: money(totalCollections), icon: Wallet, color: "bg-[#f1ecfa] text-[#7657a1]" },
    { title: "Toplam alacaklar", value: money(totalAlacaklar), icon: ArrowDownRight, color: "bg-[#fff3e3] text-[#a66a12]" },
    { title: "Toplam borçlar", value: money(totalBorç), icon: CreditCard, color: totalBorç > 0 ? "bg-[#fdecea] text-[#a4483a]" : "bg-[#e7f3ee] text-[#28785d]" },
  ];

  return (
    <div className="mx-auto max-w-[1200px]">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[.15em] text-[#8b9b95]">İŞLETME ÖZETİ</p>
          <h1 className="font-serif text-[32px] font-semibold tracking-tight text-[#263a35]">Raporlar</h1>
          <p className="mt-1.5 text-[13px] text-[#82918c]">Satış, tahsilat, alacak ve üretici fatura bakiyesini takip edin.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#53645e]">Rapor ayı</span>
          <Select value={month.slice(5, 7)} onValueChange={value => setMonth(`${new Date().getFullYear()}-${value}`)} className="w-[140px]">
            <SelectTrigger className="h-9 rounded-xl border border-[#e9eeeb] bg-white pl-3 pr-10 text-[11px] font-medium text-[#53645e] outline-none">
              <SelectValue placeholder="Ay seçin"/>
            </SelectTrigger>
            <SelectContent>
              {AYLAR.map(ay => (
                <SelectItem key={ay.value} value={ay.value}>{ay.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {reportCards.map(card => (
          <article key={card.title} className="rounded-2xl border border-[#e7ece9] bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#82918c]">{card.title}</p>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.color}`}><card.icon size={17}/></span>
            </div>
            <p className="mt-5 font-serif text-[25px] font-semibold tracking-tight text-[#344842]">{card.value}</p>
          </article>
        ))}
      </div>

      <Tabs defaultValue="genel" className="mt-7 w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="genel" className="flex items-center justify-center gap-2 rounded-xl border border-[#e9eeeb] bg-white px-3 py-3 text-xs font-medium text-[#53645e] hover:bg-[#f5f8f7]">
            <Clock size={14}/> Genel Özet
          </TabsTrigger>
          <TabsTrigger value="aylik" className="flex items-center justify-center gap-2 rounded-xl border border-[#e9eeeb] bg-white px-3 py-3 text-xs font-medium text-[#53645e] hover:bg-[#f5f8f7]">
            <Calendar size={14}/> Aylık Raporlama
          </TabsTrigger>
        </TabsList>

        <TabsContent value="genel" className="mt-5 space-y-5">
          <section className="rounded-2xl border border-[#e7ece9] bg-white p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf0fb] text-[#4968a3]"><BarChart3 size={19}/></span>
              <div>
                <h2 className="font-serif text-lg font-semibold">Aylık perakende satış özeti</h2>
                <p className="mt-1 text-xs text-[#8b9a95]">{retailSales.filter(s => getYearMonth(s.date) === month).length} satış kaydı · {new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`))}</p>
              </div>
            </div>
            <p className="mt-5 border-t border-[#edf0ee] pt-5 font-serif text-2xl font-semibold text-[#247b78]">{money(monthRetail)}</p>
          </section>

          <section className="rounded-2xl border border-[#e7ece9] bg-white p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf3f1] text-[#247b78]"><FileText size={19}/></span>
              <div>
                <h2 className="font-serif text-lg font-semibold">Aylık üretici fatura özeti</h2>
                <p className="mt-1 text-xs text-[#8b9a95]">{tedarikciFaturalari.filter(f => getYearMonth(f.faturaTarihi) === month).length} fatura kaydı · {new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`))}</p>
              </div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-3 border-t border-[#edf0ee] pt-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#82928c]">Toplam fatura</p>
                <p className="mt-1 font-serif text-xl font-semibold text-[#247b78]">{money(tedarikciFaturalari.filter(f => getYearMonth(f.faturaTarihi) === month).reduce((sum, f) => sum + f.tutar, 0))}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#82928c]">Toplam ödenen</p>
                <p className="mt-1 font-serif text-xl font-semibold text-[#247b78]">{money(tedarikciFaturalari.filter(f => getYearMonth(f.faturaTarihi) === month).reduce((sum, f) => sum + f.odenenTutar, 0))}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#82928c]">Kalan borç</p>
                <p className="mt-1 font-serif text-xl font-semibold text-[#a4483a]">{money(tedarikciFaturalari.filter(f => getYearMonth(f.faturaTarihi) === month).reduce((sum, f) => sum + (f.tutar - f.odenenTutar), 0))}</p>
              </div>
            </div>
          </section>
        </TabsContent>

        <TabsContent value="aylik" className="mt-5 space-y-5">
          <section className="rounded-2xl border border-[#e7ece9] bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-semibold">Aylık satışlar</h2>
                <p className="mt-1 text-xs text-[#8b9a95]">{sales.filter(s => getYearMonth(s.date) === month).length} satış kaydı · {new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`))}</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf3f1] text-[#247b78]"><ShoppingBag size={18}/></span>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 border-t border-[#edf0ee] pt-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#82928c]">Müşteri satışları</p>
                <p className="mt-1 font-serif text-2xl font-semibold text-[#247b78]">{money(monthSales)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#82928c]">Perakende satışları</p>
                <p className="mt-1 font-serif text-2xl font-semibold text-[#247b78]">{money(monthRetail)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#82928c]">Toplam satış</p>
                <p className="mt-1 font-serif text-2xl font-semibold text-[#263a35]">{money(monthSales + monthRetail)}</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[#e7ece9] bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-semibold">Aylık tahsilatlar</h2>
                <p className="mt-1 text-xs text-[#8b9a95]">{collections.filter(c => getYearMonth(c.date) === month).length} tahsilat kaydı · {new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`))}</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1ecfa] text-[#7657a1]"><Wallet size={18}/></span>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 border-t border-[#edf0ee] pt-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#82928c]">Toplam tahsilat</p>
                <p className="mt-1 font-serif text-2xl font-semibold text-[#247b78]">{money(monthCollections)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#82928c]">Aylık net (satış − tahsilat)</p>
                <p className="mt-1 font-serif text-2xl font-semibold text-[#263a35]">{money(monthSales + monthRetail - monthCollections)}</p>
              </div>
            </div>
          </section>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ReportsPage;
