import { Fragment, useState } from "react";
import { Check, ChevronDown, FileDown, MessageCircle, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Collection, Customer, Sale } from "@/pages/Index";

const money = (value: number) => `${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} TL`;

const AY_ISIMLERI: Record<string, string> = {
  "01": "OCAK", "02": "ŞUBAT", "03": "MART", "04": "NİSAN", "05": "MAYIS", "06": "HAZIRAN",
  "07": "TEMMUZ", "08": "AĞUSTOS", "09": "EYLÜL", "10": "EKİM", "11": "KASIM", "12": "ARALIK",
};

const getYearMonth = (dateStr: string) => {
  const parts = dateStr.split(/[\.\/-]/);
  if (parts.length === 3 && parts[2].length === 4) return `${parts[2]}-${parts[1]}`;
  return dateStr.slice(0, 7);
};

const getMonthLabel = (ym: string) => {
  const [y, m] = ym.split("-");
  return `${AY_ISIMLERI[m] || m} ${y}`;
};

const toIsoDate = (dateStr: string) => {
  const parts = dateStr.split(/[\.\-\/]/);
  if (parts.length !== 3) return "";
  const [d, m, y] = parts;
  return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
};

const fromIsoDate = (isoDate: string) => isoDate.split("-").reverse().join("/");

type Props = { customer: Customer; sales: Sale[]; collections: Collection[]; onDownload: () => void; onUpdateSale: (sale: Sale) => void };
const AccountSummary = ({ customer, sales, collections, onDownload, onUpdateSale }: Props) => {
  const [expandedMonths, setExpandedMonths] = useState<string[]>([]);
  const [editingSaleId, setEditingSaleId] = useState<number | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editQuantity, setEditQuantity] = useState("");
  const [editUnitPrice, setEditUnitPrice] = useState("");

  const startEdit = (sale: Sale) => {
    setEditingSaleId(sale.id);
    setEditDate(toIsoDate(sale.date));
    setEditQuantity(String(sale.quantity));
    setEditUnitPrice(String(sale.unitPrice ?? 0));
  };

  const cancelEdit = () => setEditingSaleId(null);

  const saveEdit = (sale: Sale) => {
    const quantity = Number(editQuantity);
    const unitPrice = Number(editUnitPrice);
    if (!Number.isFinite(quantity) || quantity < 1 || !Number.isFinite(unitPrice) || unitPrice < 0) return;
    onUpdateSale({
      ...sale,
      date: editDate ? fromIsoDate(editDate) : sale.date,
      quantity,
      unitPrice,
      total: quantity * unitPrice,
    });
    setEditingSaleId(null);
  };
  const salesTotal = sales.reduce((sum, sale) => sum + sale.total, 0);
  const collectionsTotal = collections.reduce((sum, item) => sum + item.amount, 0);
  const whatsappMessage = `Aria Kepsut Yem Hesap Özeti\nMüşteri: ${customer.name}\nToplam satış: ${money(salesTotal)}\nToplam tahsilat: ${money(collectionsTotal)}\nBakiye: ${money(salesTotal - collectionsTotal)}`;
  const phoneDigits = customer.phone.replace(/\D/g, "");
  const whatsappPhone = phoneDigits.startsWith("90") ? phoneDigits : phoneDigits.startsWith("0") ? `90${phoneDigits.slice(1)}` : `90${phoneDigits}`;
  const whatsappUrl = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(whatsappMessage)}`;

  const salesByMonth = Object.entries(
    sales.reduce<Record<string, Sale[]>>((groups, sale) => {
      const ym = getYearMonth(sale.date);
      (groups[ym] ??= []).push(sale);
      return groups;
    }, {})
  ).sort(([a], [b]) => a.localeCompare(b));

  const collectionsByMonth = Object.entries(
    collections.reduce<Record<string, Collection[]>>((groups, item) => {
      const ym = getYearMonth(item.date);
      (groups[ym] ??= []).push(item);
      return groups;
    }, {})
  ).sort(([a], [b]) => a.localeCompare(b));

  const summaryCards = [
    { label: "Toplam satış", value: salesTotal, tone: "text-[#247b78]", background: "bg-[#eaf3f1]" },
    { label: "Toplam tahsilat", value: collectionsTotal, tone: "text-[#7657a1]", background: "bg-[#f1ecfa]" },
    { label: "Bakiye", value: salesTotal - collectionsTotal, tone: "text-[#a66a12]", background: "bg-[#fff3e3]" },
  ];

  const toggleMonth = (ym: string) => setExpandedMonths(current => current.includes(ym) ? current.filter(item => item !== ym) : [...current, ym]);

  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-3">{summaryCards.map(card => <article key={card.label} className={`rounded-xl border border-[#edf0ee] p-4 ${card.background}`}><p className="text-xs font-semibold text-[#687874]">{card.label}</p><p className={`mt-3 font-serif text-xl font-semibold ${card.tone}`}>{money(card.value)}</p></article>)}</div>
    <div className="grid gap-3 rounded-xl bg-[#f6faf8] p-4 text-xs sm:grid-cols-2"><p><span className="text-[#82918c]">Adres: </span>{customer.address}</p><p><span className="text-[#82918c]">TCKN: </span>{customer.tckn}</p><p><span className="text-[#82918c]">Cep tel: </span>{customer.phone}</p></div>

    <section>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">SATIŞ DETAY</h3>
        <p className="text-[10px] text-[#96a29e]">Bir satıra tıklayarak adet, birim fiyat ve tarihi düzenleyebilirsiniz.</p>
      </div>
      {sales.length === 0 ? (
        <p className="rounded-lg bg-[#fafbfa] p-3 text-xs text-[#8b9a95]">Bu müşteri için kayıtlı satış yok.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#edf0ee]">
          {salesByMonth.map(([ym, monthSales]) => {
            const expanded = expandedMonths.includes(ym);
            const monthTotal = monthSales.reduce((sum, s) => sum + s.total, 0);
            return <Fragment key={ym}>
              <div className="border-b border-[#f0f2f1] bg-white">
                <button type="button" onClick={() => toggleMonth(ym)} aria-expanded={expanded} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
                  <span className="flex items-center gap-2 font-semibold text-[#344842]">
                    <ChevronDown size={14} className={`shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} />
                    {getMonthLabel(ym)} DETAY
                  </span>
                  <span className="text-[#82918c]">{monthSales.length} satış</span>
                  <span className="font-semibold text-[#247b78]">{money(monthTotal)}</span>
                </button>
              </div>
              {expanded && (
                <div className="overflow-x-auto bg-[#fbfcfb]">
                  <table className="w-full min-w-[520px] text-left text-xs">
                    <thead className="bg-[#fafbfa] text-[#83918c]">
                      <tr>
                        <th className="w-[92px] p-2.5">TARİH</th>
                        <th className="p-2.5">ÜRÜN</th>
                        <th className="w-[64px] p-2.5 text-center">ADET</th>
                        <th className="w-[112px] p-2.5 text-right">BİRİM FİYAT</th>
                        <th className="w-[112px] p-2.5 text-right">TUTAR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthSales.map(sale => {
                        const isEditing = editingSaleId === sale.id;
                        return <Fragment key={sale.id}>
                          <tr
                            onClick={() => startEdit(sale)}
                            className={`cursor-pointer border-t border-[#f0f2f1] transition ${isEditing ? "bg-[#eef5f2]" : "hover:bg-[#f4f8f6]"}`}
                          >
                            <td className="p-2.5">{sale.date}</td>
                            <td className="p-2.5">
                              <span className="flex items-center gap-1.5">
                                {sale.product}
                                <Pencil size={11} className="shrink-0 text-[#a9b6b1]" />
                              </span>
                            </td>
                            <td className="p-2.5 text-center">{sale.quantity}</td>
                            <td className="p-2.5 text-right">{money(sale.unitPrice ?? 0)}</td>
                            <td className="p-2.5 text-right font-medium">{money(sale.total)}</td>
                          </tr>
                          {isEditing && (
                            <tr className="border-t border-[#e3ece8] bg-[#eef5f2]">
                              <td colSpan={5} className="p-3">
                                <div className="flex flex-wrap items-end gap-2">
                                  <label className="text-[10px] font-bold uppercase tracking-wide text-[#687874]">
                                    Tarih
                                    <Input
                                      aria-label="Satış tarihi düzenle"
                                      type="date"
                                      value={editDate}
                                      onChange={event => setEditDate(event.target.value)}
                                      className="mt-1 h-8 w-[142px] rounded-lg border-[#dbe6e1] bg-white text-xs"
                                    />
                                  </label>
                                  <label className="text-[10px] font-bold uppercase tracking-wide text-[#687874]">
                                    Adet
                                    <Input
                                      aria-label="Satış adedi düzenle"
                                      type="number"
                                      min="1"
                                      step="1"
                                      value={editQuantity}
                                      onChange={event => setEditQuantity(event.target.value)}
                                      className="mt-1 h-8 w-[86px] rounded-lg border-[#dbe6e1] bg-white text-xs"
                                    />
                                  </label>
                                  <label className="text-[10px] font-bold uppercase tracking-wide text-[#687874]">
                                    Birim fiyat
                                    <Input
                                      aria-label="Satış birim fiyatı düzenle"
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={editUnitPrice}
                                      onChange={event => setEditUnitPrice(event.target.value)}
                                      className="mt-1 h-8 w-[112px] rounded-lg border-[#dbe6e1] bg-white text-xs"
                                    />
                                  </label>
                                  <span className="ml-auto flex items-center gap-2">
                                    <span className="text-[11px] font-semibold text-[#247b78]">
                                      {money((Number(editQuantity) || 0) * (Number(editUnitPrice) || 0))}
                                    </span>
                                    <Button
                                      type="button"
                                      onClick={event => { event.stopPropagation(); saveEdit(sale); }}
                                      className="h-8 rounded-lg bg-[#247b78] px-3 text-[11px] font-semibold hover:bg-[#1c6966]"
                                    >
                                      <Check size={13} className="mr-1" />Kaydet
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      onClick={event => { event.stopPropagation(); cancelEdit(); }}
                                      className="h-8 rounded-lg border-[#dbe6e1] px-3 text-[11px] font-semibold text-[#5c7068]"
                                    >
                                      <X size={13} className="mr-1" />İptal
                                    </Button>
                                  </span>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>;
                      })}
                      <tr className="border-t border-[#f0f2f1] bg-[#f0f2f1]">
                        <td className="p-2.5 font-semibold" colSpan={4}>TOPLAM</td>
                        <td className="p-2.5 text-right font-semibold">{money(monthTotal)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </Fragment>;
          })}
        </div>
      )}
    </section>

    <section>
      <h3 className="mb-2 text-sm font-semibold">TAHSİLAT DETAY</h3>
      {collections.length === 0 ? (
        <p className="rounded-lg bg-[#fafbfa] p-3 text-xs text-[#8b9a95]">Bu müşteri için kayıtlı tahsilat yok.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#edf0ee]">
          {collectionsByMonth.map(([ym, monthCollections]) => {
            const expanded = expandedMonths.includes(`coll-${ym}`);
            const monthTotal = monthCollections.reduce((sum, c) => sum + c.amount, 0);
            return <Fragment key={ym}>
              <div className="border-b border-[#f0f2f1] bg-white">
                <button type="button" onClick={() => toggleMonth(`coll-${ym}`)} aria-expanded={expanded} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
                  <span className="flex items-center gap-2 font-semibold text-[#344842]">
                    <ChevronDown size={14} className={`shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} />
                    {getMonthLabel(ym)} DETAY
                  </span>
                  <span className="text-[#82918c]">{monthCollections.length} tahsilat</span>
                  <span className="font-semibold text-[#7657a1]">{money(monthTotal)}</span>
                </button>
              </div>
              {expanded && (
                <div className="bg-[#fbfcfb]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#fafbfa] text-[#83918c]">
                      <tr>
                        <th className="p-2.5">TARİH</th>
                        <th className="p-2.5">TAHSİLAT TİPİ</th>
                        <th className="p-2.5 text-right">TUTAR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthCollections.map(item => (
                        <tr key={item.id} className="border-t border-[#f0f2f1]">
                          <td className="p-2.5">{item.date}</td>
                          <td className="p-2.5">{item.method}</td>
                          <td className="p-2.5 text-right font-medium">{money(item.amount)}</td>
                        </tr>
                      ))}
                      <tr className="border-t border-[#f0f2f1] bg-[#f0f2f1]">
                        <td className="p-2.5 font-semibold" colSpan={2}>TOPLAM</td>
                        <td className="p-2.5 text-right font-semibold">{money(monthTotal)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </Fragment>;
          })}
        </div>
      )}
    </section>

    <div className="grid gap-2 sm:grid-cols-2">
      <Button asChild className="w-full rounded-xl bg-[#20a65a] hover:bg-[#168a49]">
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} className="mr-2" />WhatsApp’tan hesap özeti gönder</a>
      </Button>
      <Button onClick={onDownload} className="w-full rounded-xl bg-[#247b78] hover:bg-[#1c6966]"><FileDown size={16} className="mr-2" />PDF oluştur</Button>
    </div>
  </div>;
};

export default AccountSummary;
