// Pure TypeScript Excel (.xlsx OOXML) & PDF 1.4 report exporters (zero external runtime dependencies)

export interface ReportChartPoint {
  date: string;
  label: string;
  revenue: number;
  paid_revenue: number;
  subtotal: number;
  discount: number;
  orders: number;
}

export interface ReportTransactionRow {
  id: number;
  order_no: string;
  created_at: string;
  date_wib: string;
  customer_name: string;
  customer_phone: string;
  outlet_name: string;
  fulfillment_type: string;
  status: string;
  payment_method: string;
  payment_status: string;
  services_summary: string;
  subtotal: number;
  discount_amount: number;
  delivery_fee: number;
  total: number;
}

export interface AdminReportData {
  period: string;
  period_start: string;
  period_end: string;
  granularity: "daily" | "monthly";
  revenue: {
    total: number;
    paid_total: number;
    unpaid_total: number;
    subtotal: number;
    discount: number;
    delivery_fee: number;
    order_count: number;
    avg_order: number;
  };
  chart_series: ReportChartPoint[];
  transactions: ReportTransactionRow[];
  orders_by_status?: Record<string, number>;
  top_services: { name: string; total_quantity: number; total_revenue: number; unit?: string; order_count?: number }[];
  customers: { new_this_period?: number; total: number };
  reviews: { average_rating: number; total_reviews: number };
  pending_payments?: number;
}

function formatRp(num: number): string {
  return `Rp ${Math.round(num).toLocaleString("id-ID")}`;
}

function formatDateId(dateStr: string): string {
  if (!dateStr || !dateStr.includes("-")) return dateStr;
  const [y, m, d] = dateStr.split("-");
  if (!d) return `${m}/${y}`;
  return `${d}/${m}/${y}`;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ============================================================================
 * 1. EXCEL (.XLSX) GENERATOR - Standard OOXML ZIP (Method 0 STORE + CRC32)
 * ==========================================================================*/

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipStore(entries: { name: string; content: string }[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
  const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes = encoder.encode(entry.content);
    const crc = crc32(dataBytes);

    // Local File Header (30 bytes + name)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // compression method: STORE
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central Directory Header (46 bytes + name)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + endRecord.length;
  const output = new Uint8Array(totalSize);
  let pos = 0;
  for (const p of localParts) {
    output.set(p, pos);
    pos += p.length;
  }
  for (const p of centralParts) {
    output.set(p, pos);
    pos += p.length;
  }
  output.set(endRecord, pos);
  return output;
}

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function colLetter(colIdx0: number): string {
  let n = colIdx0 + 1;
  let s = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

type CellInput = { v: string | number; s?: number }; // s = style index

function buildWorksheetXml(rows: CellInput[][], colWidths: number[]): string {
  const colsXml = colWidths
    .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`)
    .join("");

  const rowsXml = rows
    .map((cells, rIdx) => {
      const rNum = rIdx + 1;
      const cellsXml = cells
        .map((cell, cIdx) => {
          const ref = `${colLetter(cIdx)}${rNum}`;
          const styleAttr = cell.s !== undefined ? ` s="${cell.s}"` : "";
          if (typeof cell.v === "number" && Number.isFinite(cell.v)) {
            return `<c r="${ref}" t="n"${styleAttr}><v>${cell.v}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t>${escapeXml(String(cell.v ?? ""))}</t></is></c>`;
        })
        .join("");
      return `<row r="${rNum}">${cellsXml}</row>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml}</sheetData>
</worksheet>`;
}

export function buildExcelWorkbookBytes(report: AdminReportData): Uint8Array {
  // Style indices in styles.xml:
  // 0: default text
  // 1: title bold (size 13)
  // 2: table header (dark slate bg, white bold text)
  // 3: bold label / total row text
  // 4: currency #,##0
  // 5: bold currency #,##0 (total row)
  // 6: integer #,##0

  const printedAt = new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" });

  // Sheet 1: Ringkasan & Pendapatan Harian
  const sheet1Rows: CellInput[][] = [
    [{ v: "LAPORAN PENDAPATAN LAUNDRYHUB", s: 1 }],
    [{ v: "Periode Laporan", s: 3 }, { v: `${formatDateId(report.period_start)} s/d ${formatDateId(report.period_end)}` }],
    [{ v: "Waktu Cetak", s: 3 }, { v: `${printedAt} WIB` }],
    [],
    [{ v: "RINGKASAN KEUANGAN", s: 1 }],
    [{ v: "Metrik", s: 2 }, { v: "Nilai", s: 2 }],
    [{ v: "Total Pendapatan Kotor (Semua Order Aktif)" }, { v: report.revenue.total, s: 4 }],
    [{ v: "Pendapatan Sudah Lunas (Paid)" }, { v: report.revenue.paid_total, s: 4 }],
    [{ v: "Tagihan Belum Lunas (Pending/COD)" }, { v: report.revenue.unpaid_total, s: 4 }],
    [{ v: "Subtotal Layanan" }, { v: report.revenue.subtotal, s: 4 }],
    [{ v: "Total Diskon Promo" }, { v: report.revenue.discount, s: 4 }],
    [{ v: "Total Ongkos Kirim" }, { v: report.revenue.delivery_fee, s: 4 }],
    [{ v: "Jumlah Transaksi" }, { v: report.revenue.order_count, s: 6 }],
    [{ v: "Rata-Rata Nilai Transaksi" }, { v: report.revenue.avg_order, s: 4 }],
    [],
    [{ v: `RINCIAN PENDAPATAN (${report.granularity === "monthly" ? "BULANAN" : "HARIAN"})`, s: 1 }],
    [
      { v: "Tanggal", s: 2 },
      { v: "Periode", s: 2 },
      { v: "Jumlah Transaksi", s: 2 },
      { v: "Subtotal (Rp)", s: 2 },
      { v: "Diskon (Rp)", s: 2 },
      { v: "Sudah Lunas (Rp)", s: 2 },
      { v: "Total Pendapatan (Rp)", s: 2 },
    ],
    ...report.chart_series.map((pt) => [
      { v: pt.date },
      { v: pt.label },
      { v: pt.orders, s: 6 },
      { v: pt.subtotal, s: 4 },
      { v: pt.discount, s: 4 },
      { v: pt.paid_revenue, s: 4 },
      { v: pt.revenue, s: 4 },
    ]),
    [
      { v: "TOTAL", s: 3 },
      { v: `${report.chart_series.length} ${report.granularity === "monthly" ? "bulan" : "hari"}`, s: 3 },
      { v: report.revenue.order_count, s: 6 },
      { v: report.revenue.subtotal, s: 5 },
      { v: report.revenue.discount, s: 5 },
      { v: report.revenue.paid_total, s: 5 },
      { v: report.revenue.total, s: 5 },
    ],
  ];

  // Sheet 2: Detail Transaksi
  const sheet2Rows: CellInput[][] = [
    [{ v: `DETAIL TRANSAKSI (${formatDateId(report.period_start)} s/d ${formatDateId(report.period_end)})`, s: 1 }],
    [],
    [
      { v: "No. Order", s: 2 },
      { v: "Tanggal", s: 2 },
      { v: "Pelanggan", s: 2 },
      { v: "No. WhatsApp", s: 2 },
      { v: "Outlet", s: 2 },
      { v: "Rincian Layanan", s: 2 },
      { v: "Metode Bayar", s: 2 },
      { v: "Status Bayar", s: 2 },
      { v: "Status Order", s: 2 },
      { v: "Subtotal (Rp)", s: 2 },
      { v: "Diskon (Rp)", s: 2 },
      { v: "Ongkir (Rp)", s: 2 },
      { v: "Total (Rp)", s: 2 },
    ],
    ...report.transactions.map((t) => [
      { v: t.order_no },
      { v: formatDateId(t.date_wib) },
      { v: t.customer_name },
      { v: t.customer_phone },
      { v: t.outlet_name },
      { v: t.services_summary || "-" },
      { v: t.payment_method.toUpperCase() },
      { v: t.payment_status === "paid" ? "LUNAS" : t.payment_status.toUpperCase() },
      { v: t.status.toUpperCase() },
      { v: t.subtotal, s: 4 },
      { v: t.discount_amount, s: 4 },
      { v: t.delivery_fee, s: 4 },
      { v: t.total, s: 4 },
    ]),
    [
      { v: "TOTAL KESELURUHAN", s: 3 },
      { v: "" },
      { v: `${report.transactions.length} order`, s: 3 },
      { v: "" },
      { v: "" },
      { v: "" },
      { v: "" },
      { v: "" },
      { v: "" },
      { v: report.revenue.subtotal, s: 5 },
      { v: report.revenue.discount, s: 5 },
      { v: report.revenue.delivery_fee, s: 5 },
      { v: report.revenue.total, s: 5 },
    ],
  ];

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="&quot;Rp &quot;#,##0"/>
  </numFmts>
  <fonts count="4">
    <font><sz val="10"/><name val="Calibri"/><color rgb="FF0F172A"/></font>
    <font><b/><sz val="13"/><name val="Calibri"/><color rgb="FF0F172A"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FF0F172A"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0F172A"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="double"><color rgb="FF0F172A"/></bottom>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="7">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
    <xf numFmtId="0" fontId="3" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="164" fontId="3" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyNumberFormat="1"/>
    <xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
  </cellXfs>
</styleSheet>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Ringkasan Pendapatan" sheetId="1" r:id="rId1"/>
    <sheet name="Detail Transaksi" sheetId="2" r:id="rId2"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  return buildZipStore([
    { name: "[Content_Types].xml", content: contentTypesXml },
    { name: "_rels/.rels", content: rootRelsXml },
    { name: "xl/workbook.xml", content: workbookXml },
    { name: "xl/_rels/workbook.xml.rels", content: workbookRelsXml },
    { name: "xl/styles.xml", content: stylesXml },
    { name: "xl/worksheets/sheet1.xml", content: buildWorksheetXml(sheet1Rows, [28, 24, 18, 18, 16, 20, 22]) },
    {
      name: "xl/worksheets/sheet2.xml",
      content: buildWorksheetXml(sheet2Rows, [22, 13, 24, 16, 22, 34, 15, 14, 14, 16, 15, 15, 18]),
    },
  ]);
}

export function exportRevenueToExcel(report: AdminReportData) {
  const bytes = buildExcelWorkbookBytes(report);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const filename = `Laporan-Pendapatan-LaundryHub_${report.period_start}_sd_${report.period_end}.xlsx`;
  triggerDownload(blob, filename);
}

/* ============================================================================
 * 2. PDF (.PDF) GENERATOR - Vector PDF 1.4 with Bar Chart & Multi-Page Tables
 * ==========================================================================*/

function pdfEscape(text: string): string {
  // Normalize non-ASCII characters safely to ASCII/Latin-1 range for Helvetica WinAnsi
  const normalized = String(text ?? "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
  return normalized;
}

function truncateText(text: string, maxChars: number): string {
  const clean = String(text ?? "");
  return clean.length > maxChars ? `${clean.slice(0, Math.max(0, maxChars - 2))}..` : clean;
}

export function buildPdfReportBytes(report: AdminReportData): Uint8Array {
  // A4 Portrait: 595 x 842 pt
  const pageW = 595;
  const pageH = 842;
  const marginX = 36;
  const contentW = pageW - marginX * 2; // 523 pt

  const pages: string[][] = [];
  let cmds: string[] = [];
  pages.push(cmds);

  const addText = (
    x: number,
    y: number,
    text: string,
    size = 9,
    bold = false,
    rgb: [number, number, number] = [0.06, 0.09, 0.16]
  ) => {
    const font = bold ? "/F2" : "/F1";
    cmds.push(
      `BT ${font} ${size} Tf ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${pdfEscape(text)}) Tj ET`
    );
  };

  const addRect = (x: number, y: number, w: number, h: number, fillRgb?: [number, number, number], strokeRgb?: [number, number, number]) => {
    const ops: string[] = [];
    if (fillRgb) ops.push(`${fillRgb[0].toFixed(3)} ${fillRgb[1].toFixed(3)} ${fillRgb[2].toFixed(3)} rg`);
    if (strokeRgb) ops.push(`${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG 0.6 w`);
    ops.push(`${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re`);
    if (fillRgb && strokeRgb) ops.push("B");
    else if (fillRgb) ops.push("f");
    else ops.push("S");
    cmds.push(ops.join(" "));
  };

  const addLine = (x1: number, y1: number, x2: number, y2: number, rgb: [number, number, number] = [0.88, 0.89, 0.91], width = 0.6) => {
    cmds.push(
      `${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG ${width} w ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S`
    );
  };

  const newPage = (subtitle: string) => {
    cmds = [];
    pages.push(cmds);
    addText(marginX, pageH - 36, "LAUNDRYHUB - LAPORAN PENDAPATAN", 10, true, [0.06, 0.09, 0.16]);
    addText(pageW - marginX - 180, pageH - 36, subtitle, 8, false, [0.39, 0.45, 0.55]);
    addLine(marginX, pageH - 44, pageW - marginX, pageH - 44, [0.85, 0.87, 0.9], 0.8);
    return pageH - 64;
  };

  // --- PAGE 1 HEADER BANNER ---
  const printedAt = new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" });
  addRect(marginX, pageH - 96, contentW, 64, [0.059, 0.09, 0.165]);
  addText(marginX + 16, pageH - 56, "LAUNDRYHUB BANDAR LAMPUNG", 14, true, [1, 1, 1]);
  addText(marginX + 16, pageH - 74, "Laporan Pendapatan & Rekapitulasi Transaksi Workshop", 9, false, [0.8, 0.85, 0.92]);
  addText(pageW - marginX - 195, pageH - 56, `Periode: ${formatDateId(report.period_start)} - ${formatDateId(report.period_end)}`, 8.5, true, [1, 1, 1]);
  addText(pageW - marginX - 195, pageH - 74, `Dicetak: ${printedAt} WIB`, 7.5, false, [0.75, 0.8, 0.88]);

  // --- 4 KPI SUMMARY CARDS ---
  let y = pageH - 164;
  const cardGap = 8;
  const cardW = (contentW - cardGap * 3) / 4;
  const kpis = [
    { label: "TOTAL PENDAPATAN", value: formatRp(report.revenue.total), sub: `${report.revenue.order_count} transaksi` },
    { label: "SUDAH LUNAS", value: formatRp(report.revenue.paid_total), sub: `Belum lunas: ${formatRp(report.revenue.unpaid_total)}` },
    { label: "RATA-RATA ORDER", value: formatRp(report.revenue.avg_order), sub: `Subtotal: ${formatRp(report.revenue.subtotal)}` },
    { label: "DISKON & ONGKIR", value: formatRp(report.revenue.discount), sub: `Ongkir: ${formatRp(report.revenue.delivery_fee)}` },
  ];

  kpis.forEach((k, idx) => {
    const cx = marginX + idx * (cardW + cardGap);
    addRect(cx, y, cardW, 54, [0.975, 0.98, 0.985], [0.85, 0.87, 0.9]);
    addText(cx + 8, y + 39, k.label, 6.8, true, [0.39, 0.45, 0.55]);
    addText(cx + 8, y + 22, truncateText(k.value, 18), 10, true, [0.06, 0.09, 0.16]);
    addText(cx + 8, y + 8, truncateText(k.sub, 24), 6.8, false, [0.39, 0.45, 0.55]);
  });

  // --- VECTOR REVENUE BAR CHART ---
  y -= 24;
  addText(marginX, y, `GRAFIK PENDAPATAN (${report.granularity === "monthly" ? "BULANAN" : "HARIAN"})`, 10, true);
  y -= 176;
  const chartBoxH = 166;
  addRect(marginX, y, contentW, chartBoxH, [1, 1, 1], [0.85, 0.87, 0.9]);

  const series = report.chart_series.slice(-31); // fit up to 31 bars cleanly
  const plotX = marginX + 58;
  const plotY = y + 32;
  const plotW = contentW - 74;
  const plotH = chartBoxH - 54;
  const maxVal = Math.max(10000, ...series.map((s) => s.revenue));

  // Horizontal gridlines
  for (let i = 0; i <= 4; i++) {
    const gy = plotY + (plotH * i) / 4;
    addLine(plotX, gy, plotX + plotW, gy, [0.92, 0.93, 0.95], 0.5);
    const val = Math.round((maxVal * i) / 4);
    const shortVal = val >= 1000000 ? `${(val / 1000000).toFixed(1)}jt` : val >= 1000 ? `${Math.round(val / 1000)}rb` : `${val}`;
    addText(marginX + 8, gy - 3, `Rp ${shortVal}`, 7, false, [0.45, 0.5, 0.58]);
  }

  if (series.length > 0) {
    const stepW = plotW / series.length;
    const barW = Math.max(3, Math.min(26, stepW * 0.62));
    const labelEvery = Math.max(1, Math.ceil(series.length / 8));

    series.forEach((pt, idx) => {
      const bx = plotX + idx * stepW + (stepW - barW) / 2;
      const bh = Math.max(pt.revenue > 0 ? 2 : 0, (pt.revenue / maxVal) * plotH);
      if (bh > 0) {
        addRect(bx, plotY, barW, bh, [0.059, 0.09, 0.165]);
        // Overlay paid portion in emerald accent
        const paidH = Math.max(0, (pt.paid_revenue / maxVal) * plotH);
        if (paidH > 0) {
          addRect(bx, plotY, barW, Math.min(bh, paidH), [0.06, 0.52, 0.36]);
        }
      }
      if (idx % labelEvery === 0 || idx === series.length - 1) {
        addText(bx - 2, plotY - 12, truncateText(pt.label, 8), 6.5, false, [0.39, 0.45, 0.55]);
      }
    });
  } else {
    addText(plotX + plotW / 2 - 60, plotY + plotH / 2, "Belum ada data pada periode ini", 8.5, false, [0.5, 0.55, 0.62]);
  }

  // Chart legend
  addRect(plotX, y + 6, 8, 8, [0.06, 0.52, 0.36]);
  addText(plotX + 12, y + 7, "Sudah Lunas", 7, false, [0.3, 0.35, 0.45]);
  addRect(plotX + 85, y + 6, 8, 8, [0.059, 0.09, 0.165]);
  addText(plotX + 97, y + 7, "Total Pendapatan", 7, false, [0.3, 0.35, 0.45]);

  // --- TABLE: RINCIAN HARIAN/BULANAN (ACTIVE DAYS OR RECENT) ---
  y -= 24;
  addText(marginX, y, "RINCIAN PENDAPATAN HARIAN", 10, true);
  y -= 18;

  const drawDailyHeader = (topY: number) => {
    addRect(marginX, topY - 4, contentW, 18, [0.059, 0.09, 0.165]);
    addText(marginX + 6, topY + 2, "Tanggal", 7.5, true, [1, 1, 1]);
    addText(marginX + 115, topY + 2, "Jml Order", 7.5, true, [1, 1, 1]);
    addText(marginX + 195, topY + 2, "Subtotal", 7.5, true, [1, 1, 1]);
    addText(marginX + 295, topY + 2, "Diskon", 7.5, true, [1, 1, 1]);
    addText(marginX + 380, topY + 2, "Sudah Lunas", 7.5, true, [1, 1, 1]);
    addText(marginX + 462, topY + 2, "Total", 7.5, true, [1, 1, 1]);
    return topY - 18;
  };

  y = drawDailyHeader(y);

  // Show rows with activity (or first 10 if all zero) so table stays informative and concise
  const activeDaily = report.chart_series.filter((d) => d.orders > 0);
  const dailyRowsToRender = activeDaily.length > 0 ? activeDaily : report.chart_series.slice(0, 10);

  dailyRowsToRender.forEach((pt, idx) => {
    if (y < 60) {
      y = newPage(`Periode: ${formatDateId(report.period_start)} - ${formatDateId(report.period_end)}`);
      y = drawDailyHeader(y);
    }
    if (idx % 2 === 1) {
      addRect(marginX, y - 3, contentW, 15, [0.975, 0.98, 0.985]);
    }
    addText(marginX + 6, y + 1, `${formatDateId(pt.date)} (${pt.label})`, 7.5, false);
    addText(marginX + 125, y + 1, String(pt.orders), 7.5, false);
    addText(marginX + 195, y + 1, formatRp(pt.subtotal), 7.5, false);
    addText(marginX + 295, y + 1, formatRp(pt.discount), 7.5, false);
    addText(marginX + 380, y + 1, formatRp(pt.paid_revenue), 7.5, false);
    addText(marginX + 462, y + 1, formatRp(pt.revenue), 7.5, true);
    addLine(marginX, y - 3, pageW - marginX, y - 3, [0.91, 0.92, 0.94], 0.4);
    y -= 15;
  });

  // --- TRANSACTIONS TABLE ---
  y -= 16;
  if (y < 110) {
    y = newPage(`Periode: ${formatDateId(report.period_start)} - ${formatDateId(report.period_end)}`);
  }
  addText(marginX, y, `DAFTAR TRANSAKSI (${report.transactions.length} PESANAN)`, 10, true);
  y -= 18;

  const drawTxHeader = (topY: number) => {
    addRect(marginX, topY - 4, contentW, 18, [0.059, 0.09, 0.165]);
    addText(marginX + 6, topY + 2, "No. Order", 7.5, true, [1, 1, 1]);
    addText(marginX + 100, topY + 2, "Tanggal", 7.5, true, [1, 1, 1]);
    addText(marginX + 162, topY + 2, "Pelanggan", 7.5, true, [1, 1, 1]);
    addText(marginX + 282, topY + 2, "Outlet", 7.5, true, [1, 1, 1]);
    addText(marginX + 392, topY + 2, "Bayar", 7.5, true, [1, 1, 1]);
    addText(marginX + 455, topY + 2, "Total", 7.5, true, [1, 1, 1]);
    return topY - 18;
  };

  y = drawTxHeader(y);

  if (report.transactions.length === 0) {
    addText(marginX + 8, y + 1, "Tidak ada transaksi pada rentang tanggal yang dipilih.", 8, false, [0.45, 0.5, 0.58]);
  } else {
    report.transactions.forEach((tx, idx) => {
      if (y < 54) {
        y = newPage(`Periode: ${formatDateId(report.period_start)} - ${formatDateId(report.period_end)}`);
        y = drawTxHeader(y);
      }
      if (idx % 2 === 1) {
        addRect(marginX, y - 3, contentW, 15, [0.975, 0.98, 0.985]);
      }
      addText(marginX + 6, y + 1, truncateText(tx.order_no, 18), 7.2, true);
      addText(marginX + 100, y + 1, formatDateId(tx.date_wib), 7.2, false);
      addText(marginX + 162, y + 1, truncateText(tx.customer_name, 22), 7.2, false);
      addText(marginX + 282, y + 1, truncateText(tx.outlet_name, 20), 7.2, false);
      addText(marginX + 392, y + 1, tx.payment_status === "paid" ? "LUNAS" : "PENDING", 7.2, true, tx.payment_status === "paid" ? [0.06, 0.48, 0.32] : [0.7, 0.42, 0.05]);
      addText(marginX + 455, y + 1, formatRp(tx.total), 7.2, true);
      addLine(marginX, y - 3, pageW - marginX, y - 3, [0.91, 0.92, 0.94], 0.4);
      y -= 15;
    });
  }

  // Add footers to all pages
  const totalPages = pages.length;
  pages.forEach((pageCmds, i) => {
    pageCmds.push(
      `0.850 0.870 0.900 RG 0.5 w ${marginX} 34 m ${pageW - marginX} 34 l S`,
      `BT /F1 7.5 Tf 0.450 0.500 0.580 rg 1 0 0 1 ${marginX} 22 Tm (LaundryHub Admin Report - Generated automatically) Tj ET`,
      `BT /F1 7.5 Tf 0.450 0.500 0.580 rg 1 0 0 1 ${pageW - marginX - 75} 22 Tm (Halaman ${i + 1} dari ${totalPages}) Tj ET`
    );
  });

  // Assemble PDF 1.4 objects
  // 1: Catalog, 2: Pages, 3: Font F1 (Helvetica), 4: Font F2 (Helvetica-Bold), then pairs (Page, Content)
  const objects: string[] = [];
  const pageObjIds: number[] = [];

  const firstPageObjId = 5;
  for (let i = 0; i < pages.length; i++) {
    pageObjIds.push(firstPageObjId + i * 2);
  }

  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>\nendobj\n`);
  objects.push(`3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`);
  objects.push(`4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n`);

  pages.forEach((pageCmds, idx) => {
    const pId = firstPageObjId + idx * 2;
    const cId = pId + 1;
    const stream = pageCmds.join("\n");
    objects.push(
      `${pId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cId} 0 R >>\nendobj\n`
    );
    objects.push(`${cId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`);
  });

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let bytePos = 0;

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(b);
    bytePos += b.length;
  };

  pushStr("%PDF-1.4\n");
  for (const objStr of objects) {
    offsets.push(bytePos);
    pushStr(objStr);
  }

  const xrefPos = bytePos;
  pushStr(`xref\n0 ${objects.length + 1}\n`);
  pushStr("0000000000 65535 f \n");
  for (const off of offsets) {
    pushStr(`${String(off).padStart(10, "0")} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  const result = new Uint8Array(bytePos);
  let ptr = 0;
  for (const c of chunks) {
    result.set(c, ptr);
    ptr += c.length;
  }
  return result;
}

export function exportRevenueToPdf(report: AdminReportData) {
  const bytes = buildPdfReportBytes(report);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
  const filename = `Laporan-Pendapatan-LaundryHub_${report.period_start}_sd_${report.period_end}.pdf`;
  triggerDownload(blob, filename);
}
