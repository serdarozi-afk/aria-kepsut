import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, CreditCard, Search, SlidersHorizontal, Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useGoogleSheets } from "@/components/GoogleSheetsGate";
import type { SheetTable } from "@/lib/googleSheets";

export type TedarikciFaturasi = {
  id: number;
  ureticiAdi: string;
  faturaNo: string;
  faturaTarihi: string;
  vadeTarihi: string;
  tutar: number;
  odenenTutar: number;
  durum: "Ödendi" | "Kısmi Ödendi" | "Bekliyor";
  aciklama: string;
};

const money = (value: number) => `${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} TL`;

const statusColor: Record<string, string> = {
  Ödendi: "bg-[#e7f3ee] text-[#28785d]",
  "Kısmi Ödendi": "bg-[#fff2dc] text-[#a66a12]",
  Bekliyor: "bg-[#fdecea] text-[#a4483a]",
};

const SupplierPaymentsPage = () => {
  const { data, saveTable } = useGoogleSheets();
  const [sheetsLoaded, setSheetsLoaded] = useState(false);
  const didLoad = useState(false);

  const [faturalar, setFaturalar] = useState<TedarikciFaturasi[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tümü");

  const [showAdd, setShowAdd] = useState(false);
  const [newUreticiAdi, setNewUreticiAdi] = useState("");
  const [newFaturaNo, setNewFaturaNo] = useState("");
  const [newFaturaTarihi, setNewFaturaTarihi] = useState("");
  const [newVadeTarihi, setNewVadeTarihi] = useState("");
  const [newTutar, setNewTutar] = useState("");
  const [newOdenenTutar, setNewOdenenTutar] = useState("");
  const [newAciklama, setNewAciklama] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editOdenenTutar, setEditOdenenTutar] = useState("");

  useEffect(() => {
    if (didLoad[0]) return;
    didLoad[0] = true;
    if (data.TedarikciFaturalari.length) {
      setFaturalar(data.TedarikciFaturalari as unknown as TedarikciFaturasi[]);
    }
    setSheetsLoaded(true);
  }, [data]);

  useEffect(() => {
    if (sheetsLoaded) saveTable("TedarikciFaturalari", faturalar);
  }, [faturalar, saveTable, sheetsLoaded]);

  const durumGuncelle = (fatura: TedarikciFaturasi): "Ödendi" | "Kısmi Ödendi" | "Bekliyor" => {
    if (fatura.odenenTutar >= fatura.tutar && fatura.tutar > 0) return "Ödendi";
    if (fatura.odenenTutar > 0) return "Kısmi Ödendi";
    return "Bekliyor";
  };

  const visible = useMemo(() => {
    return faturalar
      .filter(f => {
        const matchesQuery =
          f.ureticiAdi.toLowerCase().includes(query.toLowerCase()) ||
          f.faturaNo.toLowerCase().includes(query.toLowerCase()) ||
          f.aciklama.toLowerCase().includes(query.toLowerCase());
        const matchesStatus = statusFilter === "Tümü" || f.durum === statusFilter;
        return matchesQuery && matchesStatus;
      })
      .sort((a, b) => new Date(b.faturaTarihi).getTime() - new Date(a.faturaTarihi).getTime());
  }, [faturalar, query, statusFilter]);

  const toplamTutar = faturalar.reduce((sum, f) => sum + f.tutar, 0);
  const toplamOdenen = faturalar.reduce((sum, f) => sum + f.odenenTutar, 0);
  const kalanBorc = toplamTutar - toplamOdenen;

  const addFatura = () => {
    if (!newUreticiAdi.trim() || !newFaturaNo.trim() || !newFaturaTarihi || !newVadeTarihi) return;
    const tutar = Number(newTutar) || 0;
    const odenen = Number(newOdenenTutar) || 0;
    const durum = durumGuncelle({ ...{} as TedarikciFaturasi, tutar, odenenTutar: odenen });
    setFaturalar([
      {
        id: Date.now(),
        ureticiAdi: newUreticiAdi.trim(),
        faturaNo: newFaturaNo.trim(),
        faturaTarihi: newFaturaTarihi,
        vadeTarihi: newVadeTarihi,
        tutar,
        odenenTutar: odenen,
        durum,
        aciklama: newAciklama.trim(),
      },
      ...faturalar,
    ]);
    setNewUreticiAdi("");
    setNewFaturaNo("");
    setNewFaturaTarihi("");
    setNewVadeTarihi("");
    setNewTutar("");
    setNewOdenenTutar("");
    setNewAciklama("");
    setShowAdd(false);
  };

  const odemeEkle = (id: number, odenen: string) => {
    const miktar = Number(odenen);
    if (!Number.isFinite(miktar) || miktar <= 0) return;
    setFaturalar(current =>
      current.map(f => {
        if (f.id !== id) return f;
        const yeniOdenen = f.odenenTutar + miktar;
        return { ...f, odenenTutar: yeniOdenen, durum: durumGuncelle({ ...f, odenenTutar: yeniOdenen }) };
      })
    );
    setEditingId(null);
    setEditOdenenTutar("");
  };

  const sil = (id: number) => {
    if (!window.confirm("Bu faturayı silmek istediğinize emin misiniz?")) return;
    setFaturalar(current => current.filter(f => f.id !== id));
  };

  const selectClass = "mt-1.5 h-10 w-full rounded-xl border border-[#e4ebe7] bg-white px-3 text-[13px] text-[#394d46] outline-none focus:border-[#76aaa0] focus:ring-2 focus:ring-[#247b78]/10";

  return (
    <div className="space-y-7">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[.15em] text-[#8b9b95]">ÜRETİCİ / TEDARİKÇİ ÖDEMELERİ</p>
          <h1 className="font-serif text-[32px] font-semibold tracking-tight text-[#263a35]">Üretici Faturaları</h1>
          <p className="mt-1.5 text-[13px] text-[#82918c]">Üretici ve tedarikçi faturalarınızı takip edin, ödemelerinizi kaydedin.</p>
        </div>
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogTrigger asChild>
            <Button className="rounded-xl bg-[#247b78] hover:bg-[#1c6966]">
              <Plus size={15} className="mr-2"/>Yeni Fatura
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-2xl sm:max-w-[480px]">
            <DialogHeader>
              <DialogTitle className="font-serif text-xl">Yeni Fatura Ekle</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-[#50615c]">Üretici / Tedarikçi Adı</Label>
                  <Input value={newUreticiAdi} onChange={e => setNewUreticiAdi(e.target.value)} placeholder="Üretici adı" className="mt-1.5 rounded-xl"/>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-[#50615c]">Fatura No</Label>
                  <Input value={newFaturaNo} onChange={e => setNewFaturaNo(e.target.value)} placeholder="F-2025-001" className="mt-1.5 rounded-xl"/>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-[#50615c]">Fatura Tarihi</Label>
                  <Input type="date" value={newFaturaTarihi} onChange={e => setNewFaturaTarihi(e.target.value)} className="mt-1.5 h-10 rounded-xl"/>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-[#50615c]">Vade Tarihi</Label>
                  <Input type="date" value={newVadeTarihi} onChange={e => setNewVadeTarihi(e.target.value)} className="mt-1.5 h-10 rounded-xl"/>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-[#50615c]">Tutar (₺)</Label>
                  <Input type="number" min="0" step="0.01" value={newTutar} onChange={e => setNewTutar(e.target.value)} placeholder="0,00" className="mt-1.5 h-10 rounded-xl"/>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-[#50615c]">Ödenen Tutar (₺)</Label>
                  <Input type="number" min="0" step="0.01" value={newOdenenTutar} onChange={e => setNewOdenenTutar(e.target.value)} placeholder="0,00" className="mt-1.5 h-10 rounded-xl"/>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-[#50615c]">Açıklama</Label>
                <Input value={newAciklama} onChange={e => setNewAciklama(e.target.value)} placeholder="Açıklama girin" className="mt-1.5 rounded-xl"/>
              </div>
              <Button onClick={addFatura} disabled={!newUreticiAdi.trim() || !newFaturaNo.trim() || !newFaturaTarihi || !newVadeTarihi} className="w-full rounded-xl bg-[#247b78] hover:bg-[#1c6966]">
                Faturayı Ekle
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#e7ece9] bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf3f1] text-[#247b78]"><FileText size={18}/></div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#82928c]">Toplam Fatura Tutarı</p>
              <p className="mt-1 font-serif text-xl font-semibold text-[#263a35]">{money(toplamTutar)}</p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-[#e7ece9] bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf3f1] text-[#247b78]"><CreditCard size={18}/></div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#82928c]">Toplam Ödenen Tutar</p>
              <p className="mt-1 font-serif text-xl font-semibold text-[#263a35]">{money(toplamOdenen)}</p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-[#e7ece9] bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fdecea] text-[#a4483a]"><Download size={18}/></div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#82928c]">Kalan Borç Bakiyesi</p>
              <p className="mt-1 font-serif text-xl font-semibold text-[#263a35]">{money(kalanBorc)}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#e7ece9] bg-white">
        <div className="border-b border-[#edf0ee] px-5 py-4 md:flex md:items-center md:justify-between">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#344842]">Fatura Listesi</h2>
            <p className="mt-1 text-[11px] text-[#96a29e]">Tüm faturalarınızı görüntüleyin, filtreleyin ve ödeme ekleyin.</p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 md:mt-0">
            <div className="relative min-w-[200px] flex-1 sm:flex-none">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9aa7a2]"/>
              <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Üretici, fatura no veya açıklama ara..." className="h-9 rounded-xl border-[#e9eeeb] pl-9 text-xs sm:w-[220px]"/>
            </div>
            <div className="relative">
              <SlidersHorizontal size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#83938d]"/>
              <Select value={statusFilter} onValueChange={setStatusFilter} className="w-[180px]">
                <SelectTrigger className="h-9 rounded-xl border border-[#e9eeeb] bg-white pl-9 pr-7 text-[11px] font-medium text-[#53645e] outline-none">
                  <SelectValue placeholder="Durum filtresi"/>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Tümü">Tümü</SelectItem>
                  <SelectItem value="Bekliyor">Bekleyenler</SelectItem>
                  <SelectItem value="Ödendi">Ödenenler</SelectItem>
                  <SelectItem value="Kısmi Ödendi">Kısmi Ödenenler</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left">
            <thead className="bg-[#fafbfa] text-[9px] font-bold uppercase tracking-[.12em] text-[#9aa6a2]">
              <tr>
                <th className="px-6 py-3">ÜRETİCİ</th>
                <th className="px-5 py-3 text-right">FATURA NO</th>
                <th className="px-5 py-3 text-right">TARİH</th>
                <th className="px-5 py-3 text-right">VADE</th>
                <th className="px-5 py-3 text-right">TUTAR</th>
                <th className="px-5 py-3 text-right">ÖDENEN</th>
                <th className="px-5 py-3 text-right">DURUM</th>
                <th className="px-5 py-3">İŞLEMLER</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-xs text-[#8b9a95]">Eşleşen fatura bulunamadı.</td>
                </tr>
              ) : (
                visible.map(f => (
                  <tr key={f.id} className="border-t border-[#f0f2f1] transition hover:bg-[#fcfdfc]">
                    <td className="px-6 py-4">
                      <div className="text-xs font-medium text-[#344641]">{f.ureticiAdi}</div>
                      <div className="mt-0.5 text-[10px] text-[#8b9a95]">{f.aciklama || "—"}</div>
                    </td>
                    <td className="px-5 py-4 text-right text-xs font-medium text-[#344641]">{f.faturaNo}</td>
                    <td className="px-5 py-4 text-right text-xs text-[#64746e]">{f.faturaTarihi}</td>
                    <td className="px-5 py-4 text-right text-xs text-[#64746e]">{f.vadeTarihi}</td>
                    <td className="px-5 py-4 text-right text-xs font-semibold text-[#247b78]">{money(f.tutar)}</td>
                    <td className="px-5 py-4 text-right text-xs font-semibold text-[#247b78]">{money(f.odenenTutar)}</td>
                    <td className="px-5 py-4 text-right">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusColor[f.durum]}`}>{f.durum}</span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {editingId === f.id ? (
                        <div className="flex items-center gap-2">
                          <Input type="number" min="0" step="0.01" value={editOdenenTutar} onChange={e => setEditOdenenTutar(e.target.value)} placeholder="0,00" className="h-8 w-24 rounded-xl text-[11px] pl-2.5 pr-2"/>
                          <Button onClick={() => odemeEkle(f.id, editOdenenTutar)} size="icon" className="h-8 w-8 rounded-xl bg-[#247b78] hover:bg-[#1c6966] p-0"><Check size={14}/></Button>
                          <Button onClick={() => { setEditingId(null); setEditOdenenTutar(""); }} size="icon" className="h-8 w-8 rounded-xl border border-[#e9eeeb] hover:bg-[#f5f8f7] p-0"><Trash2 size={14} className="text-[#a4483a]"/></Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Button onClick={() => { setEditingId(f.id); setEditOdenenTutar(""); }} size="icon" className="h-8 w-8 rounded-xl border border-[#e9eeeb] hover:bg-[#f5f8f7] p-0" aria-label="Ödeme ekle"><CreditCard size={14} className="text-[#247b78]"/></Button>
                          <Button onClick={() => sil(f.id)} size="icon" className="h-8 w-8 rounded-xl border border-[#e9eeeb] hover:bg-[#f5f8f7] p-0" aria-label="Sil"><Trash2 size={14} className="text-[#a4483a]"/></Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-[#edf0ee] px-5 py-4 flex items-center justify-between text-[10px] text-[#98a49f]">
          <span>Toplam <b className="text-[#64746e]">{visible.length}</b> fatura</span>
          <span>ARIA KEPSUT</span>
        </div>
      </section>
    </div>
  );
};

export default SupplierPaymentsPage;
