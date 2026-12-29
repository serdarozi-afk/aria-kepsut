import { useEffect, useMemo, useRef, useState } from "react";
import { CircleAlert, Search, Plus, LayoutDashboard, Users, BarChart3, Settings, Bell, ChevronDown, SlidersHorizontal, ArrowUpRight, ArrowDownRight, MoreHorizontal, Mail, Phone, CalendarDays, Menu, Download, Check, ShoppingCart, Package, Wallet, ReceiptText, FileDown, MessageCircle, FileText, Mic } from "lucide-react";
import AccountSummary from "@/components/AccountSummary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { jsPDF } from "jspdf";
import TaskPlanner from "@/components/TaskPlanner";
import TeamChat from "@/components/TeamChat";
import InventoryPage from "@/components/InventoryPage";
import ReportsPage from "@/components/ReportsPage";
import SupplierPaymentsPage from "@/components/SupplierPaymentsPage";
import { useFirebaseUser } from "@/components/FirebaseAuthGate";
import { useGoogleSheets } from "@/components/GoogleSheetsGate";

export type Customer = { id: number; name: string; company: string; address: string; tckn: string; email: string; phone: string; status: string; value: string; date: string; initials: string; color: string };
export type Product = { id: number; name: string; price: number; stock: number };
export type Sale = { id: number; customer: string; product: string; quantity: number; unitPrice: number; total: number; date: string };
export type RetailSale = { id: number; product: string; quantity: number; unitPrice: number; total: number; date: string; month: string };
export type Collection = { id: number; customer: string; method: string; amount: number; date: string };
export type TedarikciFaturasi = { id: number; ureticiAdi: string; faturaNo: string; faturaTarihi: string; vadeTarihi: string; tutar: number; odenenTutar: number; durum: string; aciklama: string };
const statusTone: Record<string, string> = { "Aktif müşteri": "bg-[#e7f3ee] text-[#28785d]", "Teklif gönderildi": "bg-[#fff2dc] text-[#a66a12]", "Yeni aday": "bg-[#e9effb] text-[#4968a3]", "Görüşme planlandı": "bg-[#f0eafb] text-[#7858a5]" };
const money = (value: number) => `${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} TL`;
const normalizePhone = (phone: string) => {
  const digits = phone.replace(/\D/g, "");
  const nationalNumber = digits.startsWith("0090") ? digits.slice(4) : digits.startsWith("90") ? digits.slice(2) : digits.startsWith("0") ? digits.slice(1) : digits;
  return nationalNumber ? `+90 ${nationalNumber}` : "";
};
const drawPdfText = (pdf: jsPDF, value: string, x: number, y: number, maxWidth: number) => {
  const text = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/İ/g, "I");
  pdf.text(text, x, y, { maxWidth });
};
const formatDateDmy = (isoDate: string) => isoDate.split("-").reverse().join("/");
const todayDateDmy = () => formatDateDmy(new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10));
const customerAvatarColors = ["bg-[#e7d9cd]", "bg-[#dbe8dd]", "bg-[#efe1bd]", "bg-[#d9e5ed]", "bg-[#e8dce9]", "bg-[#e9d8d4]", "bg-[#dce9e5]", "bg-[#dbe3f4]"];
const customerInitials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(part => part[0] || "").join("").toLocaleUpperCase("tr-TR");
type AccountSummaryProps = { customer: Customer; sales: Sale[]; collections: Collection[]; onDownload: () => void };
const LegacyAccountSummary = ({ customer, sales, collections, onDownload }: AccountSummaryProps) => {
  const salesTotal = sales.reduce((sum, sale) => sum + sale.total, 0);
  const collectionsTotal = collections.reduce((sum, item) => sum + item.amount, 0);
  return <div className="space-y-5"><div className="grid gap-3 rounded-xl bg-[#f6faf8] p-4 text-xs sm:grid-cols-2"><p><span className="text-[#82918c]">Adres: </span>{customer.address}</p><p><span className="text-[#82918c]">TCKN: </span>{customer.tckn}</p><p><span className="text-[#82918c]">Cep tel: </span>{customer.phone}</p><p><span className="text-[#82918c]">Toplam satış: </span><strong>{money(salesTotal)}</strong></p><p><span className="text-[#82918c]">Toplam tahsilat: </span><strong>{money(collectionsTotal)}</strong></p><p><span className="text-[#82918c]">Kalan bakiye: </span><strong className="text-[#247b78]">{money(salesTotal-collectionsTotal)}</strong></p></div><section><h3 className="mb-2 text-sm font-semibold">Satışlar</h3>{sales.length===0?<p className="rounded-lg bg-[#fafbfa] p-3 text-xs text-[#8b9a95]">Bu müşteri için kayıtlı satış yok.</p>:<div className="max-h-40 overflow-auto rounded-xl border border-[#edf0ee]"><table className="w-full text-left text-xs"><thead className="bg-[#fafbfa] text-[#83918c]"><tr><th className="p-2.5">Tarih</th><th className="p-2.5">Ürün</th><th className="p-2.5">Adet</th><th className="p-2.5">Toplam</th></tr></thead><tbody>{sales.map(sale=><tr key={sale.id} className="border-t border-[#f0f2f1]"><td className="p-2.5">{sale.date}</td><td className="p-2.5">{sale.product}</td><td className="p-2.5">{sale.quantity}</td><td className="p-2.5 font-medium">{money(sale.total)}</td></tr>)}</tbody></table></div>}</section><section><h3 className="mb-2 text-sm font-semibold">Tahsilatlar</h3>{collections.length===0?<p className="rounded-lg bg-[#fafbfa] p-3 text-xs text-[#8b9a95]">Bu müşteri için kayıtlı tahsilat yok.</p>:<div className="max-h-40 overflow-auto rounded-xl border border-[#edf0ee]"><table className="w-full text-left text-xs"><thead className="bg-[#fafbfa] text-[#83918c]"><tr><th className="p-2.5">Tarih</th><th className="p-2.5">Ödeme türü</th><th className="p-2.5">Tutar</th></tr></thead><tbody>{collections.map(item=><tr key={item.id} className="border-t border-[#f0f2f1]"><td className="p-2.5">{item.date}</td><td className="p-2.5">{item.method}</td><td className="p-2.5 font-medium">{money(item.amount)}</td></tr>)}</tbody></table></div>}</section><Button onClick={onDownload} className="w-full rounded-xl bg-[#247b78] hover:bg-[#1c6966]"><FileDown size={16} className="mr-2"/>PDF oluştur</Button></div>;
};

const Index = () => {
  const { user, signOutUser } = useFirebaseUser();
  const { data, saveTable, error } = useGoogleSheets();
  const [sheetsLoaded, setSheetsLoaded] = useState(false);
  const didLoadSheetData = useRef(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [retailSales, setRetailSales] = useState<RetailSale[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [faturalar, setFaturalar] = useState<TedarikciFaturasi[]>([]);
  const [collectionCustomer, setCollectionCustomer] = useState("");
  const [collectionMethod, setCollectionMethod] = useState("");
  const [collectionAmount, setCollectionAmount] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Tümü");
  const [activeNav, setActiveNav] = useState("Müşteriler");
  const [showAdd, setShowAdd] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [summaryCustomer, setSummaryCustomer] = useState<Customer | null>(null);
  const [newName, setNewName] = useState("");
  const [newSurname, setNewSurname] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newTckn, setNewTckn] = useState("");
  const [newPhone, setNewPhoneValue] = useState("");
  const setNewPhone = (value: string) => setNewPhoneValue(normalizePhone(value));
  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [saleCustomer, setSaleCustomer] = useState("");
  const [saleProduct, setSaleProduct] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [saleDate, setSaleDate] = useState(new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10));
  const [collectionDate, setCollectionDate] = useState(new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10));
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  useEffect(() => {
    if (didLoadSheetData.current) return;
    didLoadSheetData.current = true;
    setCustomers((data.Customers as unknown as Customer[]).map(customer => ({ ...customer, phone: normalizePhone(customer.phone) })));
    setProducts(data.Products as unknown as Product[]);
    setSales(data.Sales as unknown as Sale[]);
    setRetailSales(data.RetailSales as unknown as RetailSale[]);
    setCollections(data.Collections as unknown as Collection[]);
    setFaturalar(data.TedarikciFaturalari as unknown as TedarikciFaturasi[]);
    setSheetsLoaded(true);
  }, [data]);
  useEffect(() => { if (sheetsLoaded) saveTable("Customers", customers); }, [customers, saveTable, sheetsLoaded]);
  useEffect(() => { if (sheetsLoaded) saveTable("Products", products); }, [products, saveTable, sheetsLoaded]);
  useEffect(() => { if (sheetsLoaded) saveTable("Sales", sales); }, [sales, saveTable, sheetsLoaded]);
  useEffect(() => { if (sheetsLoaded) saveTable("RetailSales", retailSales); }, [retailSales, saveTable, sheetsLoaded]);
  useEffect(() => { if (sheetsLoaded) saveTable("Collections", collections); }, [collections, saveTable, sheetsLoaded]);
  useEffect(() => { if (sheetsLoaded) saveTable("TedarikciFaturalari", faturalar); }, [faturalar, saveTable, sheetsLoaded]);
  const visible = useMemo(() => customers.map((customer, index) => ({ ...customer, initials: customerInitials(customer.name), color: customerAvatarColors[index % customerAvatarColors.length] })).filter(c => (filter === "Tümü" || c.status === filter) && `${c.name} ${c.address} ${c.tckn} ${c.phone}`.toLowerCase().includes(query.toLowerCase())), [customers, filter, query]);
  const addCustomer = () => { if (!newName.trim() || !newSurname.trim() || !newAddress.trim() || newTckn.length !== 11 || !newPhone.trim()) return; const fullName = `${newName.trim()} ${newSurname.trim()}`; setCustomers([{ id: Date.now(), name: fullName, company: "", address: newAddress.trim(), tckn: newTckn.trim(), email: "—", phone: newPhone.trim(), status: "Yeni aday", value: "₺0", date: "Bugün", initials: fullName.split(" ").map(s => s[0]).join("").slice(0, 2).toUpperCase(), color: "bg-[#dce9e5]" }, ...customers]); setNewName(""); setNewSurname(""); setNewAddress(""); setNewTckn(""); setNewPhone(""); setShowAdd(false); };
  const chooseProduct = (id: string) => { setSaleProduct(id); const product = products.find(p => String(p.id) === id); setUnitPrice(product ? String(product.price) : ""); };
  const addSale = () => { const customer = customers.find(c => String(c.id) === saleCustomer); const product = products.find(p => String(p.id) === saleProduct); const qty = Number(quantity); const price = Number(unitPrice); if (!customer || !product || !Number.isFinite(qty) || qty < 1 || !Number.isFinite(price) || price < 0) return; setSales([{ id: Date.now(), customer: customer.name, product: product.name, quantity: qty, unitPrice: price, total: qty * price, date: formatDateDmy(saleDate) }, ...sales]); setSaleCustomer(""); setSaleProduct(""); setQuantity("1"); setUnitPrice(""); };
  const addProduct = () => { const price = Number(productPrice); if (!productName.trim() || !Number.isFinite(price) || price < 0) return; setProducts([...products, { id: Date.now(), name: productName.trim(), price, stock: 0 }]); setProductName(""); setProductPrice(""); setShowAddProduct(false); };
  const addDepotProduct = (productId: number, amount: number) => { if (!Number.isInteger(amount) || amount < 1) return; setProducts(current => current.map(item => item.id === productId ? { ...item, stock: item.stock + amount } : item)); };
  const addRetailSale = (productId: number, qty: number, unitPrice: number, date: string) => { const product = products.find(item => item.id === productId); if (!product || !Number.isInteger(qty) || qty < 1 || qty > product.stock || !Number.isFinite(unitPrice) || unitPrice < 0) return; setProducts(current => current.map(item => item.id === productId ? { ...item, stock: item.stock - qty } : item)); setRetailSales(current => [{ id: Date.now(), product: product.name, quantity: qty, unitPrice, total: qty * unitPrice, date: formatDateDmy(date), month: date.slice(0, 7) }, ...current]); };
  const addCollection = () => { const customer = customers.find(c => String(c.id) === collectionCustomer); const amount = Number(collectionAmount); if (!customer || !collectionMethod || !Number.isFinite(amount) || amount <= 0) return; setCollections([{ id: Date.now(), customer: customer.name, method: collectionMethod, amount, date: formatDateDmy(collectionDate) }, ...collections]); setCollectionCustomer(""); setCollectionMethod(""); setCollectionAmount(""); };

  const startVoiceRecognition = () => {
    setVoiceError("");
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      setVoiceError("Bu tarayıcı sesli komutu desteklemiyor.");
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = "tr-TR";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => { setIsListening(true); setVoiceTranscript(""); };
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setVoiceTranscript(transcript);
      parseVoiceCommand(transcript);
    };
    recognition.onerror = () => { setVoiceError("Ses algılanamadı. Tekrar deneyin."); setIsListening(false); };
    recognition.onend = () => { setIsListening(false); };

    recognition.start();
  };

  const parseVoiceCommand = (text: string) => {
    const lower = text.toLowerCase();

    // Tarih bul: "5 Aralık 2026" veya "5 aralık 2026"
    const dateMatch = lower.match(/(\d{1,2})\s+(ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)\s+(\d{4})/);
    if (dateMatch) {
      const day = dateMatch[1].padStart(2, "0");
      const monthName = dateMatch[2];
      const year = dateMatch[3];
      const ayMap: Record<string, string> = {
        ocak: "01", şubat: "02", mart: "03", nisan: "04", mayıs: "05", haziran: "06",
        temmuz: "07", ağustos: "08", eylül: "09", ekim: "10", kasım: "11", aralık: "12",
      };
      const month = ayMap[monthName] || "01";
      setSaleDate(`${year}-${month}-${day}`);
    }

    // Adet bul: "3 adet" veya "3 tane"
    const qtyMatch = lower.match(/(\d+)\s*(adet|tane|kilo|kg)/);
    if (qtyMatch) setQuantity(qtyMatch[1]);

    // Fiyat bul: "1000 tl" veya "1000₺"
    const priceMatch = lower.match(/(\d+[\.,]?\d*)\s*(tl|₺)/);
    if (priceMatch) setUnitPrice(priceMatch[1].replace(",", "."));

    // Ürün adı: "satışekle" veya "satış ekle" kelimesinden önceki kelimeler
    const productMatch = lower.match(/(?:satışekle|satış ekle|satış yap)/);
    if (productMatch) {
      const before = lower.slice(0, productMatch.index).trim();
      // Tarih, adet, fiyat kelimelerini çıkar
      const cleaned = before
        .replace(/\d{1,2}\s+(ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)\s+\d{4}/g, "")
        .replace(/\d+\s*(adet|tane|kilo|kg)/g, "")
        .replace(/\d+[\.,]?\d*\s*(tl|₺)/g, "")
        .replace(/den|dan|i|ı|e|a/g, " ")
        .trim();
      if (cleaned) setSaleProduct(cleaned);
    }
  };
  const createAccountPdf = async (customer: Customer) => {
    const pdf = new jsPDF();
    const ascii = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/İ/g, "I");
    const customerSales = sales.filter(sale => sale.customer === customer.name);
    const customerCollections = collections.filter(item => item.customer === customer.name);
    const sold = customerSales.reduce((sum, sale) => sum + sale.total, 0);
    const paid = customerCollections.reduce((sum, item) => sum + item.amount, 0);
    const pageWidth = 210;
    const rowHeight = 7;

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

    const salesByMonth = Object.entries(
      customerSales.reduce<Record<string, typeof customerSales>>((groups, sale) => {
        const ym = getYearMonth(sale.date);
        (groups[ym] ??= []).push(sale);
        return groups;
      }, {})
    ).sort(([a], [b]) => a.localeCompare(b));

    const collectionsByMonth = Object.entries(
      customerCollections.reduce<Record<string, typeof customerCollections>>((groups, item) => {
        const ym = getYearMonth(item.date);
        (groups[ym] ??= []).push(item);
        return groups;
      }, {})
    ).sort(([a], [b]) => a.localeCompare(b));

    pdf.setFont("helvetica", "normal"); pdf.setFontSize(16); pdf.setTextColor(25, 25, 25); pdf.text("ARIA KEPSUT", 13, 16);
    pdf.setFontSize(9); pdf.text(ascii("Hesap Ozeti"), 13, 27); pdf.text(ascii(`Musteri: ${customer.name}`), 13, 37);
    pdf.text(ascii(`Adres: ${customer.address}`), 13, 46); pdf.text(`TCKN: ${customer.tckn}`, 13, 55); pdf.text(ascii(`Cep tel: ${customer.phone}`), 13, 64);
    try {
      const logoBlob = await fetch("/aria-logo.png").then(response => response.blob());
      const logoData = await new Promise<string>(resolve => { const reader = new FileReader(); reader.onload = () => resolve(reader.result as string); reader.readAsDataURL(logoBlob); });
      pdf.addImage(logoData, "PNG", 112, 16, 78, 38.5);
    } catch {}

    let y = 70;

    const drawSectionTitle = (title: string) => {
      if (y > 260) { pdf.addPage(); y = 20; }
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(11); pdf.setTextColor(0, 0, 0); pdf.text(ascii(title), 13, y); y += 7;
    };

    const drawSummaryBox = (label: string, value: string, x: number, w: number) => {
      pdf.setDrawColor(0, 0, 0); pdf.rect(x, y, w, 10);
      pdf.setFillColor(255, 255, 255);
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(7); pdf.setTextColor(80, 80, 80); pdf.text(ascii(label), x + 3, y + 4);
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(10); pdf.setTextColor(25, 25, 25); pdf.text(value, x + w - 3, y + 7, { align: "right" });
    };

    const boxW = (pageWidth - 26 - 20) / 3;
    drawSummaryBox("TOPLAM SATIŞ", money(sold), 13, boxW);
    drawSummaryBox("TOPLAM TAHSİLAT", money(paid), 13 + boxW + 10, boxW);
    drawSummaryBox("BAKİYE", money(sold - paid), 13 + 2 * (boxW + 10), boxW);
    y += 14;

    drawSectionTitle("SATIŞ DETAY");

    for (const [ym, monthSales] of salesByMonth) {
      if (y > 250) { pdf.addPage(); y = 20; }
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(9); pdf.setTextColor(60, 100, 60); pdf.text(ascii(`${getMonthLabel(ym)} DETAY`), 13, y); y += 6;

      const headers = ["TARİH", "ÜRÜN", "ADET", "BİRİM FİYAT", "TUTAR"];
      const widths = [26, 74, 18, 33, 33];
      const left = 13;
      const tableWidth = widths.reduce((sum, w) => sum + w, 0);

      pdf.setFillColor(60, 166, 43); pdf.setDrawColor(0, 0, 0);
      pdf.rect(left, y, tableWidth, rowHeight, "FD");
      let x = left;
      headers.forEach((h, i) => {
        pdf.setFont("helvetica", "bold"); pdf.setFontSize(7); pdf.setTextColor(255, 255, 255); pdf.text(ascii(h), x + 2, y + 5); x += widths[i];
      });
      y += rowHeight;

      const monthTotal = monthSales.reduce((sum, s) => sum + s.total, 0);
      monthSales.forEach((sale) => {
        if (y > 280) { pdf.addPage(); y = 20; }
        pdf.setFillColor(255, 255, 255); pdf.setDrawColor(0, 0, 0);
        pdf.rect(left, y, tableWidth, rowHeight, "FD");
        let x = left;
        const cells = [sale.date, sale.product, String(sale.quantity), money(sale.unitPrice ?? 0), money(sale.total)];
        cells.forEach((cell, i) => {
          pdf.setFont("helvetica", "normal"); pdf.setFontSize(7); pdf.setTextColor(0, 0, 0);
          pdf.text(ascii(cell), x + 2, y + 5, { maxWidth: widths[i] - 4 });
          x += widths[i];
        });
        y += rowHeight;
      });

      if (y > 280) { pdf.addPage(); y = 20; }
      pdf.setFillColor(230, 230, 230); pdf.setDrawColor(0, 0, 0);
      pdf.rect(left, y, tableWidth, rowHeight, "FD");
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(7); pdf.setTextColor(0, 0, 0);
      pdf.text(ascii("TOPLAM"), left + 2, y + 5);
      pdf.text(money(monthTotal), left + tableWidth - 2, y + 5, { align: "right" });
      y += rowHeight + 6;
    }

    drawSectionTitle("TAHSİLAT DETAY");

    for (const [ym, monthCollections] of collectionsByMonth) {
      if (y > 250) { pdf.addPage(); y = 20; }
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(9); pdf.setTextColor(60, 100, 60); pdf.text(ascii(`${getMonthLabel(ym)} DETAY`), 13, y); y += 6;

      const headers = ["TARİH", "TAHSİLAT TİPİ", "TUTAR"];
      const widths = [40, 100, 50];
      const left = 13;
      const tableWidth = widths.reduce((sum, w) => sum + w, 0);

      pdf.setFillColor(60, 166, 43); pdf.setDrawColor(0, 0, 0);
      pdf.rect(left, y, tableWidth, rowHeight, "FD");
      let x = left;
      headers.forEach((h, i) => {
        pdf.setFont("helvetica", "bold"); pdf.setFontSize(7); pdf.setTextColor(255, 255, 255); pdf.text(ascii(h), x + 2, y + 5); x += widths[i];
      });
      y += rowHeight;

      const monthTotal = monthCollections.reduce((sum, c) => sum + c.amount, 0);
      monthCollections.forEach((item) => {
        if (y > 280) { pdf.addPage(); y = 20; }
        pdf.setFillColor(255, 255, 255); pdf.setDrawColor(0, 0, 0);
        pdf.rect(left, y, tableWidth, rowHeight, "FD");
        x = left;
        const cells = [item.date, item.method, money(item.amount)];
        cells.forEach((cell, i) => {
          pdf.setFont("helvetica", "normal"); pdf.setFontSize(7); pdf.setTextColor(0, 0, 0);
          pdf.text(ascii(cell), x + 2, y + 5, { maxWidth: widths[i] - 4 });
          x += widths[i];
        });
        y += rowHeight;
      });

      if (y > 280) { pdf.addPage(); y = 20; }
      pdf.setFillColor(230, 230, 230); pdf.setDrawColor(0, 0, 0);
      pdf.rect(left, y, tableWidth, rowHeight, "FD");
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(7); pdf.setTextColor(0, 0, 0);
      pdf.text(ascii("TOPLAM"), left + 2, y + 5);
      pdf.text(money(monthTotal), left + tableWidth - 2, y + 5, { align: "right" });
      y += rowHeight + 6;
    }

    pdf.save(`hesap-ozeti-${ascii(customer.name).toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`);
  };
  const createAllBalancesPdf = () => {
    const pdf = new jsPDF();
    const ascii = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/İ/g, "I");
    pdf.setFontSize(18); pdf.text(ascii("ARIA KEPSUT - Tum Bakiyeler"), 14, 18);
    pdf.setFontSize(9);
    const headers = ["Isim Soyisim", "Telefon", "Toplam Satis", "Toplam Tahsilat", "Bakiye"];
    const positions = [14, 57, 98, 137, 177];
    const drawHeader = (y: number) => headers.forEach((header, index) => pdf.text(ascii(header), positions[index], y, { maxWidth: index === 0 ? 40 : 36 }));
    let y = 30; drawHeader(y); y += 8;
    for (const customer of customers) {
      if (y > 275) { pdf.addPage(); y = 18; drawHeader(y); y += 8; }
      const totalSales = sales.filter(sale => sale.customer === customer.name).reduce((sum, sale) => sum + sale.total, 0);
      const totalCollections = collections.filter(item => item.customer === customer.name).reduce((sum, item) => sum + item.amount, 0);
      const row = [customer.name, customer.phone, money(totalSales), money(totalCollections), money(totalSales - totalCollections)];
      row.forEach((value, index) => drawPdfText(pdf, value, positions[index], y, index === 0 ? 40 : 36));
      y += 7;
    }
    pdf.save("tum-bakiyeler.pdf");
  };
  const nav = [{ label: "Müşteriler", icon: Users }, { label: "Depo", icon: Package }, { label: "Satışlar", icon: ShoppingCart }, { label: "Tahsilatlar", icon: Wallet }, { label: "Raporlar", icon: BarChart3 }, { label: "Sohbet", icon: MessageCircle }, { label: "Yapılacak İşler", icon: LayoutDashboard }, { label: "Ürünler", icon: Package }, { label: "Üretici Faturaları", icon: FileText }];
  const selectClass = "mt-1.5 h-10 w-full rounded-xl border border-[#e4ebe7] bg-white px-3 text-[13px] text-[#394d46] outline-none focus:border-[#76aaa0] focus:ring-2 focus:ring-[#247b78]/10";
  return <div className="min-h-screen bg-[#f7f8f6] text-[#263634]">
    <aside className={`${mobileMenu ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-30 flex w-[250px] flex-col border-r border-[#e9eeeb] bg-white px-5 py-6 transition-transform md:translate-x-0`}>
      <div className="mb-10 flex items-center gap-3 px-1"><img src="/aria-logo.png" alt="ARIA YEM — Önce Güven" className="h-10 w-20 shrink-0 object-contain"/><div><div className="font-serif text-[19px] font-semibold tracking-tight">ARIA KEPSUT</div><div className="text-[10px] font-semibold uppercase tracking-[.17em] text-[#96a5a0]">CRM WORKSPACE</div></div></div>
      <p className="mb-3 px-2 text-[10px] font-bold uppercase tracking-[.16em] text-[#a4b0ac]">ÇALIŞMA ALANI</p><nav className="space-y-1">{nav.map(({label, icon: Icon})=><button key={label} onClick={()=>{setActiveNav(label);setMobileMenu(false)}} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${activeNav===label?"bg-[#eaf3f1] text-[#247b78]":"text-[#687874] hover:bg-[#f5f8f7] hover:text-[#334541]"}`}><Icon size={17}/>{label}{label==="Müşteriler"&&<span className="ml-auto rounded-md bg-white px-2 py-0.5 text-[10px] text-[#8a9a95]">{customers.length}</span>}{label==="Depo"&&<span className="ml-auto rounded-md bg-white px-2 py-0.5 text-[10px] text-[#8a9a95]">{products.length}</span>}</button>)}</nav>
      <div className="mt-9"><p className="mb-3 px-2 text-[10px] font-bold uppercase tracking-[.16em] text-[#a4b0ac]">YÖNETİM</p><button onClick={()=>setActiveNav("Ayarlar")} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-[#687874] hover:bg-[#f5f8f7]"><Settings size={17}/>Ayarlar</button></div>
      <div className="mt-auto rounded-2xl border border-[#e7eeea] bg-[#f8faf8] p-4"><div className="mb-3 flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#52a486]"/><span className="text-[11px] font-semibold text-[#58706a]">İzinli ekip</span></div><div className="flex -space-x-2"><span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#e8d9ce] text-[9px] font-bold">SO</span><span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#d6e7df] text-[9px] font-bold">VE</span></div><p className="mt-3 text-[10px] leading-relaxed text-[#8c9a95]">Yalnızca Serdarozi ve Vetiso ekibe erişebilir.</p></div>
    </aside>
    {mobileMenu&&<button aria-label="Menüyü kapat" onClick={()=>setMobileMenu(false)} className="fixed inset-0 z-20 bg-[#1d302b]/20 md:hidden"/>}
    <main className="min-h-screen md:pl-[250px]"><header className="sticky top-0 z-10 flex h-[68px] items-center justify-between border-b border-[#e9eeeb] bg-white/95 px-5 backdrop-blur md:px-9"><div className="flex items-center gap-3"><button onClick={()=>setMobileMenu(true)} className="md:hidden"><Menu size={20}/></button><div className="hidden items-center gap-2 text-[12px] text-[#98a5a0] sm:flex">Çalışma Alanı <span>/</span><span className="font-semibold text-[#48605a]">{activeNav}</span></div><div className="sm:hidden font-serif font-semibold">ARIA KEPSUT</div></div><div className="flex items-center gap-3"><button aria-label="Bildirimler" className="relative rounded-full p-2 text-[#81908b] hover:bg-[#f4f7f5]"><Bell size={18}/><i className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#d27a59]"/></button><div className="hidden h-7 w-px bg-[#e9eeeb] sm:block"/><button onClick={() => void signOutUser()} aria-label="Google hesabından çıkış yap" className="flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e7d9cd] text-[10px] font-bold text-[#765d4a]">{(user?.displayName || user?.email || "G").slice(0, 2).toUpperCase()}</div><span className="hidden max-w-[150px] truncate text-[12px] font-semibold sm:block">{user?.displayName || user?.email}</span><ChevronDown size={14} className="hidden text-[#82908c] sm:block"/></button></div></header>
      <div className="mx-auto max-w-[1400px] px-5 py-7 md:px-9 md:py-9">
        {error && <div role="alert" className="mb-6 rounded-xl border border-[#eed8d2] bg-[#fff2ef] px-4 py-3 text-xs leading-5 text-[#9a4d40]"><CircleAlert size={16} className="mt-0.5 shrink-0 mr-2 inline"/>{error}</div>}
        {activeNav === "Depo" ? <InventoryPage products={products} retailSales={retailSales} onAddProduct={addDepotProduct} onRetailSale={addRetailSale}/> : activeNav === "Raporlar" ? <ReportsPage sales={sales} collections={collections} retailSales={retailSales} tedarikciFaturalari={faturalar}/> : activeNav === "Yapılacak İşler" ? <TaskPlanner /> : activeNav === "Sohbet" ? <TeamChat /> : activeNav === "Üretici Faturaları" ? <SupplierPaymentsPage /> : activeNav === "Tahsilatlar" ? <>
          <div className="mb-7"><p className="mb-2 text-[11px] font-bold uppercase tracking-[.15em] text-[#8b9b95]">ÖDEME YÖNETİMİ</p><h1 className="font-serif text-[32px] font-semibold tracking-tight text-[#263a35]">Tahsilat Formu</h1><p className="mt-1.5 text-[13px] text-[#82918c]">Müşteriden alınan ödemeyi kaydedin.</p></div>
          <section className="rounded-2xl border border-[#e7ece9] bg-white p-5 md:p-7"><div className="mb-6 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf3f1] text-[#247b78]"><Wallet size={19}/></span><div><h2 className="font-serif text-lg font-semibold">Yeni tahsilat</h2><p className="text-xs text-[#8b9a95]">Müşteri, ödeme türü, tarih ve tutarı girin.</p></div></div><div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4"><label className="text-xs font-semibold text-[#53645e]">Müşteri adı<select aria-label="Tahsilat müşteri adı" value={collectionCustomer} onChange={e=>setCollectionCustomer(e.target.value)} className={selectClass}><option value="">Kayıtlı müşteri seçin</option>{customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="text-xs font-semibold text-[#53645e]">Ödeme türü<select aria-label="Ödeme türü" value={collectionMethod} onChange={e=>setCollectionMethod(e.target.value)} className={selectClass}><option value="">Ödeme türü seçin</option><option value="Nakit">Nakit</option><option value="Kredi kartı">Kredi kartı</option><option value="Çek">Çek</option><option value="Havale">Havale</option></select></label><label className="text-xs font-semibold text-[#53645e]">Tarih<Input aria-label="Tahsilat tarihi" type="date" lang="tr" value={collectionDate} onChange={e=>setCollectionDate(e.target.value)} className="mt-1.5 h-10 rounded-xl"/></label><label className="text-xs font-semibold text-[#53645e]">Tutar (₺)<Input aria-label="Tahsilat tutarı" type="number" min="0.01" step="0.01" value={collectionAmount} onChange={e=>setCollectionAmount(e.target.value)} placeholder="Tutarı girin" className="mt-1.5 h-10 rounded-xl"/></label></div><div className="mt-6 flex justify-end"><Button onClick={addCollection} disabled={!collectionCustomer || !collectionMethod || !collectionAmount || Number(collectionAmount)<=0} className="h-10 rounded-xl bg-[#247b78] px-5 text-xs font-semibold hover:bg-[#1c6966]"><Check size={15} className="mr-2"/>Tahsilatı kaydet</Button></div></section>
          <section className="mt-5 overflow-hidden rounded-2xl border border-[#e7ece9] bg-white"><div className="border-b border-[#edf0ee] px-5 py-4"><h2 className="font-serif text-lg font-semibold">Son tahsilatlar</h2></div>{collections.length===0?<p className="px-5 py-10 text-center text-xs text-[#8b9a95]">Henüz tahsilat kaydı yok.</p>:<div className="overflow-x-auto"><table className="w-full min-w-[540px] text-left"><thead className="bg-[#fafbfa] text-[9px] font-bold uppercase tracking-wider text-[#9aa6a2]"><tr><th className="px-5 py-3">Müşteri</th><th className="px-4 py-3">Ödeme türü</th><th className="px-4 py-3">Tarih</th><th className="px-5 py-3">Tutar</th></tr></thead><tbody>{collections.map(c=><tr key={c.id} className="border-t border-[#f0f2f1] text-xs"><td className="px-5 py-3.5 font-medium">{c.customer}</td><td className="px-4 py-3.5">{c.method}</td><td className="px-4 py-3.5">{c.date}</td><td className="px-5 py-3.5 font-semibold text-[#247b78]">{money(c.amount)}</td></tr>)}</tbody></table></div>}</section>
        </> : activeNav === "Satışlar" ? <>
          <div className="mb-7"><p className="mb-2 text-[11px] font-bold uppercase tracking-[.15em] text-[#8b9b95]">SATIŞ YÖNETİMİ</p><h1 className="font-serif text-[32px] font-semibold tracking-tight text-[#263a35]">Satış Formu</h1><p className="mt-1.5 text-[13px] text-[#82918c]">Müşteri ve ürün seçerek satış kaydı oluşturun.</p></div>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]"><section className="rounded-2xl border border-[#e7ece9] bg-white p-5 md:p-7"><div className="mb-6 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf3f1] text-[#247b78]"><ShoppingCart size={19}/></span><div><h2 className="font-serif text-lg font-semibold">Yeni satış</h2><p className="text-xs text-[#8b9a95]">Alanları doldurarak kaydı tamamlayın.</p></div></div><div className="grid gap-5 sm:grid-cols-2"><label className="text-xs font-semibold text-[#53645e]">Müşteri adı<select aria-label="Müşteri adı" value={saleCustomer} onChange={e=>setSaleCustomer(e.target.value)} className={selectClass}><option value="">Müşteri seçin</option>{customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="text-xs font-semibold text-[#53645e]">Ürün adı<select aria-label="Ürün adı" value={saleProduct} onChange={e=>chooseProduct(e.target.value)} className={selectClass}><option value="">Ürün seçin</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label className="text-xs font-semibold text-[#53645e]">Adet<Input aria-label="Adet" type="number" min="1" step="1" value={quantity} onChange={e=>setQuantity(e.target.value)} className="mt-1.5 h-10 rounded-xl"/></label><label className="text-xs font-semibold text-[#53645e]">Birim fiyat (₺)<Input aria-label="Birim fiyat" type="number" min="0" step="0.01" value={unitPrice} onChange={e=>setUnitPrice(e.target.value)} className="mt-1.5 h-10 rounded-xl"/></label><label className="text-xs font-semibold text-[#53645e]">Satış tarihi<Input aria-label="Satış tarihi" type="date" lang="tr" value={saleDate} onChange={e=>setSaleDate(e.target.value)} className="mt-1.5 h-10 rounded-xl"/></label></div><div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-xl bg-[#f6faf8] p-4 sm:flex-row sm:items-center"><div><p className="text-[10px] font-bold uppercase tracking-wider text-[#82928c]">TOPLAM FİYAT</p><p className="mt-1 font-serif text-2xl font-semibold text-[#247b78]">{money((Number(quantity) || 0) * (Number(unitPrice) || 0))}</p></div><Button onClick={addSale} disabled={!saleCustomer || !saleProduct || Number(quantity)<1 || Number(unitPrice)<0 || unitPrice===""} className="h-10 rounded-xl bg-[#247b78] px-5 text-xs font-semibold hover:bg-[#1c6966]"><Check size={15} className="mr-2"/>Satışı kaydet</Button></div></section>
            <section className="rounded-2xl border border-[#e7ece9] bg-white p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="font-serif text-lg font-semibold">Ürün listesi</h2><p className="mt-1 text-[11px] text-[#8b9a95]">Satışlarda seçilebilir ürünler.</p></div><Dialog open={showAddProduct} onOpenChange={setShowAddProduct}><DialogTrigger asChild><Button aria-label="Ürün ekle" size="icon" className="h-9 w-9 rounded-xl bg-[#247b78] hover:bg-[#1c6966]"><Plus size={16}/></Button></DialogTrigger><DialogContent className="rounded-2xl sm:max-w-[420px]"><DialogHeader><DialogTitle className="font-serif text-xl">Ürün ekle</DialogTitle></DialogHeader><div className="space-y-4 pt-2"><label className="block text-xs font-semibold text-[#50615c]">Ürün adı<Input aria-label="Yeni ürün adı" value={productName} onChange={e=>setProductName(e.target.value)} placeholder="Ürün adı" className="mt-1.5 rounded-xl"/></label><label className="block text-xs font-semibold text-[#50615c]">Birim fiyat (₺)<Input aria-label="Yeni ürün fiyatı" type="number" min="0" step="0.01" value={productPrice} onChange={e=>setProductPrice(e.target.value)} placeholder="0" className="mt-1.5 rounded-xl"/></label><Button onClick={addProduct} className="w-full rounded-xl bg-[#247b78] hover:bg-[#1c6966]">Ürünü listeye ekle</Button></div></DialogContent></Dialog></div><div className="space-y-2">{products.map(p=><div key={p.id} className="flex items-center justify-between rounded-xl border border-[#edf1ef] px-3.5 py-3"><div className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f0f6f3] text-[#4c8b7f]"><Package size={15}/></span><span className="text-xs font-medium text-[#4b5e57]">{p.name}</span></div><span className="text-xs font-semibold text-[#536760]">{money(p.price)}</span></div>)}</div></section></div>
          <section className="mt-5 overflow-hidden rounded-2xl border border-[#e7ece9] bg-white"><div className="border-b border-[#edf0ee] px-5 py-4"><h2 className="font-serif text-lg font-semibold">Son satışlar</h2></div>{sales.length===0?<p className="px-5 py-10 text-center text-xs text-[#8b9a95]">Henüz satış kaydı yok. İlk satışınızı yukarıdaki formdan ekleyin.</p>:<div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left"><thead className="bg-[#fafbfa] text-[9px] font-bold uppercase tracking-wider text-[#9aa6a2]"><tr><th className="px-5 py-3">Müşteri</th><th className="px-4 py-3">Ürün</th><th className="px-4 py-3">Adet</th><th className="px-4 py-3">Birim fiyat</th><th className="px-5 py-3">Toplam fiyat</th></tr></thead><tbody>{sales.map(s=><tr key={s.id} className="border-t border-[#f0f2f1] text-xs"><td className="px-5 py-3.5 font-medium">{s.customer}</td><td className="px-4 py-3.5">{s.product}</td><td className="px-4 py-3.5">{s.quantity}</td><td className="px-4 py-3.5">{money(s.unitPrice)}</td><td className="px-5 py-3.5 font-semibold text-[#247b78]">{money(s.total)}</td></tr>)}</tbody></table></div>}</section>
        </> : activeNav === "Ürünler" ? <><div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="mb-2 text-[11px] font-bold uppercase tracking-[.15em] text-[#8b9b95]">SATIŞ KATALOĞU</p><h1 className="font-serif text-[32px] font-semibold tracking-tight text-[#263a35]">Ürünler</h1><p className="mt-1.5 text-[13px] text-[#82918c]">Satış formunda kullanılacak ürünleri yönetin.</p></div><Dialog open={showAddProduct} onOpenChange={setShowAddProduct}><DialogTrigger asChild><Button className="rounded-xl bg-[#247b78] hover:bg-[#1c6966]"><Plus size={15} className="mr-2"/>Ürün ekle</Button></DialogTrigger><DialogContent className="rounded-2xl sm:max-w-[420px]"><DialogHeader><DialogTitle className="font-serif text-xl">Ürün ekle</DialogTitle></DialogHeader><div className="space-y-4 pt-2"><label className="block text-xs font-semibold text-[#50615c]">Ürün adı<Input aria-label="Yeni ürün adı" value={productName} onChange={e=>setProductName(e.target.value)} placeholder="Ürün adı" className="mt-1.5 rounded-xl"/></label><label className="block text-xs font-semibold text-[#50615c]">Birim fiyat (₺)<Input aria-label="Yeni ürün fiyatı" type="number" min="0" step="0.01" value={productPrice} onChange={e=>setProductPrice(e.target.value)} placeholder="0" className="mt-1.5 rounded-xl"/></label><Button onClick={addProduct} className="w-full rounded-xl bg-[#247b78] hover:bg-[#1c6966]">Ürünü listeye ekle</Button></div></DialogContent></Dialog></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{products.map(p=><div key={p.id} className="flex items-center justify-between rounded-2xl border border-[#e7ece9] bg-white p-5"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf3f1] text-[#247b78]"><Package size={18}/></span><div><p className="text-sm font-semibold">{p.name}</p><p className="mt-1 text-[10px] text-[#8b9a95]">Ürün kataloğu</p></div></div><strong className="text-sm text-[#247b78]">{money(p.price)}</strong></div>)}</div></> : <>
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="mb-2 text-[11px] font-bold uppercase tracking-[.15em] text-[#8b9b95]">{todayDateDmy()} · {new Date().toLocaleDateString("tr-TR", { weekday: "long" })}</p></div><Dialog open={showAdd} onOpenChange={setShowAdd}><DialogTrigger asChild><Button className="h-10 rounded-xl bg-[#247b78] px-4 text-[12px] font-semibold text-white shadow-sm hover:bg-[#1c6966]"><Plus size={16} className="mr-1.5"/>Yeni müşteri</Button></DialogTrigger><DialogContent className="rounded-2xl sm:max-w-[430px]"><DialogHeader><DialogTitle className="font-serif text-xl">Yeni müşteri ekle</DialogTitle></DialogHeader><div className="space-y-4 pt-2"><label className="block text-xs font-semibold text-[#50615c]">İsim<Input aria-label="İsim" value={newName} onChange={e=>setNewName(e.target.value)} placeholder="İsim" className="mt-1.5 rounded-xl"/></label><label className="block text-xs font-semibold text-[#50615c]">Soyisim<Input aria-label="Soyisim" value={newSurname} onChange={e=>setNewSurname(e.target.value)} placeholder="Soyisim" className="mt-1.5 rounded-xl"/></label><label className="block text-xs font-semibold text-[#50615c]">Adres<Input aria-label="Adres" value={newAddress} onChange={e=>setNewAddress(e.target.value)} placeholder="Adres" className="mt-1.5 rounded-xl"/></label><label className="block text-xs font-semibold text-[#50615c]">TCKN<Input aria-label="TCKN" inputMode="numeric" maxLength={11} value={newTckn} onChange={e=>setNewTckn(e.target.value.replace(/\D/g, ""))} placeholder="11 haneli TCKN" className="mt-1.5 rounded-xl"/></label><label className="block text-xs font-semibold text-[#50615c] sm:col-span-2">Cep telefon<Input aria-label="Cep telefon" type="tel" value={newPhone} onChange={e=>setNewPhone(e.target.value)} placeholder="05xx xxx xx xx" className="mt-1.5 rounded-xl"/></label><Button onClick={addCustomer} className="w-full rounded-xl bg-[#247b78] hover:bg-[#1c6966]">Müşteriyi ekle <Check size={15} className="ml-2"/></Button></div></DialogContent></Dialog></div>
          
          <section className="overflow-hidden rounded-2xl border border-[#e7ece9] bg-white"><div className="flex flex-col justify-between gap-4 border-b border-[#edf0ee] px-5 py-5 md:flex-row md:items-center md:px-6"><div><h2 className="font-serif text-[19px] font-semibold text-[#344842]">Müşteriler</h2><p className="mt-1 text-[11px] text-[#96a29e]">İlişkilerini ve fırsatlarını tek yerden yönet.</p></div><div className="flex flex-wrap items-center gap-2"><div className="relative min-w-[180px] flex-1 sm:flex-none"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9aa7a2]"/><Input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Müşteri ara..." className="h-9 rounded-xl border-[#e9eeeb] pl-9 text-xs sm:w-[205px]"/></div><div className="relative"><SlidersHorizontal size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#83938d]"/><select value={filter} onChange={e=>setFilter(e.target.value)} className="h-9 appearance-none rounded-xl border border-[#e9eeeb] bg-white pl-9 pr-7 text-[11px] font-medium text-[#53645e] outline-none"><option>Tümü</option>{Object.keys(statusTone).map(s=><option key={s}>{s}</option>)}</select></div><Button variant="outline" onClick={createAllBalancesPdf} className="h-9 rounded-xl border-[#e9eeeb] px-3 text-[11px] text-[#61716b]"><Download size={14} className="mr-1.5"/>Tüm Bakiyeler</Button></div></div><div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left"><thead><tr className="bg-[#fafbfa] text-[9px] font-bold uppercase tracking-[.12em] text-[#9aa6a2]"><th className="px-6 py-3">MÜŞTERİ</th><th className="px-5 py-3 text-right">BAKİYE</th></tr></thead><tbody>{visible.map(c=>{const customerSales=sales.filter(sale=>sale.customer===c.name).reduce((sum,sale)=>sum+sale.total,0);const customerCollections=collections.filter(item=>item.customer===c.name).reduce((sum,item)=>sum+item.amount,0);return <tr key={c.id} className="border-t border-[#f0f2f1] transition hover:bg-[#fcfdfc]"><td className="px-6 py-4"><button onClick={()=>setSummaryCustomer(c)} className="flex items-center gap-3 text-left"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${c.color} text-[10px] font-bold text-[#52615b]`}>{c.initials}</span><span className="text-[12px] font-semibold text-[#344641] hover:text-[#247b78]">{c.name}</span></button></td><td className="px-5 py-4 text-right text-[12px] font-semibold text-[#247b78]">{money(customerSales-customerCollections)}</td></tr>})}</tbody></table></div><Dialog open={!!summaryCustomer} onOpenChange={open=>{if(!open)setSummaryCustomer(null)}}><DialogContent className="max-h-[85vh] overflow-y-auto rounded-2xl sm:max-w-[680px]"><DialogHeader><DialogTitle className="font-serif text-xl">Hesap özeti · {summaryCustomer?.name}</DialogTitle></DialogHeader>{summaryCustomer&&<AccountSummary customer={summaryCustomer} sales={sales.filter(sale=>sale.customer===summaryCustomer.name)} collections={collections.filter(item=>item.customer===summaryCustomer.name)} onDownload={()=>createAccountPdf(summaryCustomer)} onUpdateSale={updatedSale=>setSales(current=>current.map(sale=>sale.id===updatedSale.id?updatedSale:sale))}/>}</DialogContent></Dialog>{visible.length===0&&<div className="px-6 py-16 text-center"><p className="text-sm font-semibold text-[#52635d]">Müşteri bulunamadı</p><p className="mt-1 text-xs text-[#94a19c]">Aramanızı veya filtrelerinizi değiştirmeyi deneyin.</p></div>}<div className="flex items-center justify-between border-t border-[#edf0ee] px-5 py-4 text-[10px] text-[#98a49f]"><span>Toplam <b className="text-[#64746e]">{visible.length}</b> müşteri</span><span>ARIA KEPSUT</span></div></section>
        </>}
      </div>
    </main>
  </div>;
};
export default Index;
