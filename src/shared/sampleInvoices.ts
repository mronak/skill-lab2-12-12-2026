import { SampleInvoice } from './invoiceTypes.ts';

export const SAMPLE_INVOICES: SampleInvoice[] = [
  {
    id: 'sample-01-acme-mismatch',
    title: 'ACME Supplies (Math Mismatch)',
    layout: 'Corporate B2B',
    isQuickSample: true,
    hasIntentionalMismatch: true,
    description: 'Corporate supplier invoice with deliberate $1.50 total discrepancy ($60.50 vs $62.00).',
    rawText: `ACME Supplies
Invoice INV-2041
Date 2026-11-18

Bill To: Northwind Operations
440 Market Street, Suite 300

Item                   Qty    Unit Price    Amount
Widgets                  4         10.00     40.00
Cables                   2          7.50     15.00

Tax                                           5.50
Total                                        62.00`,
    expected: {
      vendor: 'ACME Supplies',
      invoice_number: 'INV-2041',
      date: '2026-11-18',
      line_items: [
        { description: 'Widgets', quantity: 4, unit_price: 10.0, amount: 40.0 },
        { description: 'Cables', quantity: 2, unit_price: 7.5, amount: 15.0 },
      ],
      tax: 5.5,
      total: 62.0,
      extraction_confidence: 'High',
    },
  },
  {
    id: 'sample-02-b2b-clean',
    title: 'Meridian Office Systems (Standard B2B)',
    layout: 'Corporate B2B',
    isQuickSample: true,
    hasIntentionalMismatch: false,
    description: 'Clean multi-line corporate purchase invoice with formatted date.',
    rawText: `MERIDIAN OFFICE SYSTEMS INC.
890 Harbor Blvd, Seattle, WA 98101

INVOICE #MOS-88412
Issue Date: November 4, 2026
Terms: Net 30

DESCRIPTION                         QTY    RATE       LINE TOTAL
Ergonomic Desk Chair (Model C4)       3    320.00       960.00
Dual Monitor Arm Mount                3     85.00       255.00
USB-C Docking Station                2    145.00       290.00

Subtotal: $1,505.00
Sales Tax (8.5%): $127.93
TOTAL DUE: $1,632.93`,
    expected: {
      vendor: 'Meridian Office Systems Inc.',
      invoice_number: 'MOS-88412',
      date: '2026-11-04',
      line_items: [
        {
          description: 'Ergonomic Desk Chair (Model C4)',
          quantity: 3,
          unit_price: 320.0,
          amount: 960.0,
        },
        {
          description: 'Dual Monitor Arm Mount',
          quantity: 3,
          unit_price: 85.0,
          amount: 255.0,
        },
        {
          description: 'USB-C Docking Station',
          quantity: 2,
          unit_price: 145.0,
          amount: 290.0,
        },
      ],
      tax: 127.93,
      total: 1632.93,
      extraction_confidence: 'High',
    },
  },
  {
    id: 'sample-03-retail-receipt',
    title: 'Harbor Hardware & Supply (POS Receipt)',
    layout: 'Retail POS Receipt',
    isQuickSample: true,
    hasIntentionalMismatch: false,
    description: 'Compact thermal store receipt with shorthand line items.',
    rawText: `HARBOR HARDWARE & SUPPLY
STORE #014 - PORTLAND OR
RCPT: HH-903412
10/22/2026  14:18

2 x LED SHOP LIGHT 4FT    @ 24.50     49.00
1 x HEAVY DUTY EXT CORD   @ 18.75     18.75
5 x BRASS PADLOCK 40MM    @  6.20     31.00

SUBTOTAL                              98.75
OR TAX 0.00%                           0.00
TOTAL                                 98.75
VISA **** 4821 APPROVED`,
    expected: {
      vendor: 'Harbor Hardware & Supply',
      invoice_number: 'HH-903412',
      date: '2026-10-22',
      line_items: [
        {
          description: 'LED SHOP LIGHT 4FT',
          quantity: 2,
          unit_price: 24.5,
          amount: 49.0,
        },
        {
          description: 'HEAVY DUTY EXT CORD',
          quantity: 1,
          unit_price: 18.75,
          amount: 18.75,
        },
        {
          description: 'BRASS PADLOCK 40MM',
          quantity: 5,
          unit_price: 6.2,
          amount: 31.0,
        },
      ],
      tax: 0.0,
      total: 98.75,
      extraction_confidence: 'High',
    },
  },
  {
    id: 'sample-04-consulting-mismatch',
    title: 'Kestrel Advisory Group (Math Mismatch)',
    layout: 'Consulting T&M',
    isQuickSample: true,
    hasIntentionalMismatch: true,
    description: 'Time-and-materials consulting bill where printed total is $100 lower than line sum.',
    rawText: `Kestrel Advisory Group LLC
Statement of Services

Invoice No: KAG-2026-077
Billing Date: 2026-09-30

Services Rendered:
- Security Architecture Audit (12.5 hrs @ $180.00/hr) = $2,250.00
- Vendor Compliance Workshop (4.0 hrs @ $150.00/hr)  = $600.00
- Remediation Playbook Draft (1 flat fee @ $450.00)   = $450.00

Tax: $0.00
Total Amount Payable: $3,200.00`,
    expected: {
      vendor: 'Kestrel Advisory Group LLC',
      invoice_number: 'KAG-2026-077',
      date: '2026-09-30',
      line_items: [
        {
          description: 'Security Architecture Audit',
          quantity: 12.5,
          unit_price: 180.0,
          amount: 2250.0,
        },
        {
          description: 'Vendor Compliance Workshop',
          quantity: 4.0,
          unit_price: 150.0,
          amount: 600.0,
        },
        {
          description: 'Remediation Playbook Draft',
          quantity: 1,
          unit_price: 450.0,
          amount: 450.0,
        },
      ],
      tax: 0.0,
      total: 3200.0,
      extraction_confidence: 'High',
    },
  },
  {
    id: 'sample-05-cloud-saas',
    title: 'Stratos Cloud Services (SaaS Statement)',
    layout: 'Cloud & SaaS Billing',
    isQuickSample: true,
    hasIntentionalMismatch: false,
    description: 'Monthly cloud infrastructure and seat subscription invoice.',
    rawText: `Stratos Cloud Services
Billing Reference: STR-55920
Statement Date: 2026-12-01

Line Item Breakdown:
Pro Workspace Seats | Qty: 18 | Unit: $22.00 | Total: $396.00
Managed Postgres Cluster | Qty: 1 | Unit: $140.00 | Total: $140.00
Object Storage (TB) | Qty: 4 | Unit: $15.00 | Total: $60.00

Estimated Tax: $47.68
Amount Due: $643.68`,
    expected: {
      vendor: 'Stratos Cloud Services',
      invoice_number: 'STR-55920',
      date: '2026-12-01',
      line_items: [
        {
          description: 'Pro Workspace Seats',
          quantity: 18,
          unit_price: 22.0,
          amount: 396.0,
        },
        {
          description: 'Managed Postgres Cluster',
          quantity: 1,
          unit_price: 140.0,
          amount: 140.0,
        },
        {
          description: 'Object Storage (TB)',
          quantity: 4,
          unit_price: 15.0,
          amount: 60.0,
        },
      ],
      tax: 47.68,
      total: 643.68,
      extraction_confidence: 'High',
    },
  },
  {
    id: 'sample-06-b2b-clean-2',
    title: 'Cascade Packaging Co.',
    layout: 'Corporate B2B',
    isQuickSample: false,
    hasIntentionalMismatch: false,
    description: 'Industrial shipping supplies invoice with unit pricing.',
    rawText: `Cascade Packaging Co.
Invoice Number: CP-44109
Invoice Date: 2026-08-14

Qty | SKU Description               | Unit Price | Line Amount
 50 | Corrugated Box 18x14x12       |       2.40 |      120.00
 12 | Packing Tape Roll 3in         |       4.25 |       51.00
  4 | Bubble Cushioning Dispenser   |      38.00 |      152.00

Subtotal: $323.00
State Tax: $25.84
Invoice Total: $348.84`,
    expected: {
      vendor: 'Cascade Packaging Co.',
      invoice_number: 'CP-44109',
      date: '2026-08-14',
      line_items: [
        {
          description: 'Corrugated Box 18x14x12',
          quantity: 50,
          unit_price: 2.4,
          amount: 120.0,
        },
        {
          description: 'Packing Tape Roll 3in',
          quantity: 12,
          unit_price: 4.25,
          amount: 51.0,
        },
        {
          description: 'Bubble Cushioning Dispenser',
          quantity: 4,
          unit_price: 38.0,
          amount: 152.0,
        },
      ],
      tax: 25.84,
      total: 348.84,
      extraction_confidence: 'High',
    },
  },
  {
    id: 'sample-07-retail-mismatch',
    title: 'Beacon Bistro Catering (POS Mismatch)',
    layout: 'Retail POS Receipt',
    isQuickSample: false,
    hasIntentionalMismatch: true,
    description: 'Catering receipt where printed total includes an unlisted surcharge ($202.40 vs $187.40).',
    rawText: `BEACON BISTRO & CAFE
412 Pine Ave, Austin TX
Ticket #BB-7719
Date: 11/09/2026

3 Lunch Platter Deluxe   @ 32.00   96.00
4 Artisan Coffee Carafe  @ 18.00   72.00
2 Pastry Assortment Box  @  9.50   19.00
Wait—printed receipt lines:
Tax (8.25%):                       15.40
Total Charged:                    217.40`,
    expected: {
      vendor: 'Beacon Bistro & Cafe',
      invoice_number: 'BB-7719',
      date: '2026-11-09',
      line_items: [
        {
          description: 'Lunch Platter Deluxe',
          quantity: 3,
          unit_price: 32.0,
          amount: 96.0,
        },
        {
          description: 'Artisan Coffee Carafe',
          quantity: 4,
          unit_price: 18.0,
          amount: 72.0,
        },
        {
          description: 'Pastry Assortment Box',
          quantity: 2,
          unit_price: 9.5,
          amount: 19.0,
        },
      ],
      tax: 15.4,
      total: 217.4,
      extraction_confidence: 'High',
    },
  },
  {
    id: 'sample-08-retail-clean-2',
    title: 'Metro Print & Copy Center',
    layout: 'Retail POS Receipt',
    isQuickSample: false,
    hasIntentionalMismatch: false,
    description: 'Print shop counter receipt with exact math.',
    rawText: `METRO PRINT & COPY CENTER
INV/RCPT: MPC-3091
2026-10-05

Color Booklet Binding   x 20   @ $6.50   $130.00
Foam Core Poster 24x36  x  3   @ $28.00   $84.00

Subtotal: $214.00
Tax: $19.26
Total Paid: $233.26`,
    expected: {
      vendor: 'Metro Print & Copy Center',
      invoice_number: 'MPC-3091',
      date: '2026-10-05',
      line_items: [
        {
          description: 'Color Booklet Binding',
          quantity: 20,
          unit_price: 6.5,
          amount: 130.0,
        },
        {
          description: 'Foam Core Poster 24x36',
          quantity: 3,
          unit_price: 28.0,
          amount: 84.0,
        },
      ],
      tax: 19.26,
      total: 233.26,
      extraction_confidence: 'High',
    },
  },
  {
    id: 'sample-09-consulting-clean',
    title: 'Elena Vance Design Studio',
    layout: 'Consulting T&M',
    isQuickSample: false,
    hasIntentionalMismatch: false,
    description: 'Independent contractor invoice with hours and expense line item.',
    rawText: `ELENA VANCE DESIGN STUDIO
Invoice #EVD-118
Date Issued: Dec 02, 2026

Client: LedgerFlow Financial

1. Brand Guidelines Refresh (8 hrs @ $125.00)     $1,000.00
2. Component Library Audit (5.5 hrs @ $125.00)     $687.50
3. Licensed Typeface Pack (1 unit @ $190.00)       $190.00

Tax: $0.00
Total Balance Due: $1,877.50`,
    expected: {
      vendor: 'Elena Vance Design Studio',
      invoice_number: 'EVD-118',
      date: '2026-12-02',
      line_items: [
        {
          description: 'Brand Guidelines Refresh',
          quantity: 8,
          unit_price: 125.0,
          amount: 1000.0,
        },
        {
          description: 'Component Library Audit',
          quantity: 5.5,
          unit_price: 125.0,
          amount: 687.5,
        },
        {
          description: 'Licensed Typeface Pack',
          quantity: 1,
          unit_price: 190.0,
          amount: 190.0,
        },
      ],
      tax: 0.0,
      total: 1877.5,
      extraction_confidence: 'High',
    },
  },
  {
    id: 'sample-10-consulting-clean-2',
    title: 'Summit Legal Counsel LLP',
    layout: 'Consulting T&M',
    isQuickSample: false,
    hasIntentionalMismatch: false,
    description: 'Legal retainer and filing fees invoice.',
    rawText: `SUMMIT LEGAL COUNSEL LLP
Matter Ref: SLC-2026-409
Date: 2026-11-25

Itemized Legal Services:
Contract Review & Redlines — 3.5 hrs @ $340.00/hr — $1,190.00
State Corporate Filing Fee — 1 unit @ $150.00 — $150.00

Tax: $0.00
Total Due: $1,340.00`,
    expected: {
      vendor: 'Summit Legal Counsel LLP',
      invoice_number: 'SLC-2026-409',
      date: '2026-11-25',
      line_items: [
        {
          description: 'Contract Review & Redlines',
          quantity: 3.5,
          unit_price: 340.0,
          amount: 1190.0,
        },
        {
          description: 'State Corporate Filing Fee',
          quantity: 1,
          unit_price: 150.0,
          amount: 150.0,
        },
      ],
      tax: 0.0,
      total: 1340.0,
      extraction_confidence: 'High',
    },
  },
  {
    id: 'sample-11-saas-clean-2',
    title: 'TelemetryGrid Observability',
    layout: 'Cloud & SaaS Billing',
    isQuickSample: false,
    hasIntentionalMismatch: false,
    description: 'SaaS monitoring bill with metered GB ingestion.',
    rawText: `TelemetryGrid Inc.
Invoice ID: TG-992841
Invoice Date: 2026-11-01

Product / Service                 Qty     Unit Rate     Amount
Enterprise APM Hosts               12        $35.00    $420.00
Log Ingestion (100GB blocks)        6        $45.00    $270.00
On-Call Pager Seats                 8        $19.00    $152.00

Tax (7.0%): $58.94
Total: $900.94`,
    expected: {
      vendor: 'TelemetryGrid Inc.',
      invoice_number: 'TG-992841',
      date: '2026-11-01',
      line_items: [
        {
          description: 'Enterprise APM Hosts',
          quantity: 12,
          unit_price: 35.0,
          amount: 420.0,
        },
        {
          description: 'Log Ingestion (100GB blocks)',
          quantity: 6,
          unit_price: 45.0,
          amount: 270.0,
        },
        {
          description: 'On-Call Pager Seats',
          quantity: 8,
          unit_price: 19.0,
          amount: 152.0,
        },
      ],
      tax: 58.94,
      total: 900.94,
      extraction_confidence: 'High',
    },
  },
  {
    id: 'sample-12-saas-clean-3',
    title: 'ClearMail Transactional API',
    layout: 'Cloud & SaaS Billing',
    isQuickSample: false,
    hasIntentionalMismatch: false,
    description: 'Email relay subscription invoice with dedicated IP add-on.',
    rawText: `ClearMail Systems
Billing Doc: CM-202610-88
Issued: 2026-10-31

Plan Tier: Growth 500K (1 x $185.00) = $185.00
Dedicated IP Address (2 x $30.00) = $60.00

Tax: $19.60
Total Billed: $264.60`,
    expected: {
      vendor: 'ClearMail Systems',
      invoice_number: 'CM-202610-88',
      date: '2026-10-31',
      line_items: [
        {
          description: 'Plan Tier: Growth 500K',
          quantity: 1,
          unit_price: 185.0,
          amount: 185.0,
        },
        {
          description: 'Dedicated IP Address',
          quantity: 2,
          unit_price: 30.0,
          amount: 60.0,
        },
      ],
      tax: 19.6,
      total: 264.6,
      extraction_confidence: 'High',
    },
  },
  {
    id: 'sample-13-freight-clean',
    title: 'Pacific Freight Logistics',
    layout: 'Logistics & Freight',
    isQuickSample: false,
    hasIntentionalMismatch: false,
    description: 'Freight waybill invoice with fuel surcharge and pallet handling.',
    rawText: `PACIFIC FREIGHT LOGISTICS
FREIGHT BILL NO: PFL-78320
SHIP DATE: 2026-11-12

CHARGE DESCRIPTION               UNITS    RATE      EXTENDED
LTL Pallet Linehaul                  4   215.00       860.00
Liftgate Delivery Fee                1    75.00        75.00
Fuel Surcharge                       1    68.50        68.50

TAX                                                     0.00
TOTAL DUE USD                                       1,003.50`,
    expected: {
      vendor: 'Pacific Freight Logistics',
      invoice_number: 'PFL-78320',
      date: '2026-11-12',
      line_items: [
        {
          description: 'LTL Pallet Linehaul',
          quantity: 4,
          unit_price: 215.0,
          amount: 860.0,
        },
        {
          description: 'Liftgate Delivery Fee',
          quantity: 1,
          unit_price: 75.0,
          amount: 75.0,
        },
        {
          description: 'Fuel Surcharge',
          quantity: 1,
          unit_price: 68.5,
          amount: 68.5,
        },
      ],
      tax: 0.0,
      total: 1003.5,
      extraction_confidence: 'High',
    },
  },
  {
    id: 'sample-14-freight-mismatch',
    title: 'Redwood Courier & Air (Freight Mismatch)',
    layout: 'Logistics & Freight',
    isQuickSample: false,
    hasIntentionalMismatch: true,
    description: 'Courier bill with deliberate $12.00 addition error on final total.',
    rawText: `Redwood Courier & Air Freight
Waybill Invoice: RCA-6014
Date: 2026-11-20

2 x Overnight Air Crate    @ 195.00    390.00
1 x Customs Brokerage Fee  @  65.00     65.00
3 x Cold Chain Ice Pack    @  14.00     42.00

Tax: 24.85
Grand Total: 533.85`,
    expected: {
      vendor: 'Redwood Courier & Air Freight',
      invoice_number: 'RCA-6014',
      date: '2026-11-20',
      line_items: [
        {
          description: 'Overnight Air Crate',
          quantity: 2,
          unit_price: 195.0,
          amount: 390.0,
        },
        {
          description: 'Customs Brokerage Fee',
          quantity: 1,
          unit_price: 65.0,
          amount: 65.0,
        },
        {
          description: 'Cold Chain Ice Pack',
          quantity: 3,
          unit_price: 14.0,
          amount: 42.0,
        },
      ],
      tax: 24.85,
      total: 533.85,
      extraction_confidence: 'High',
    },
  },
  {
    id: 'sample-15-freight-clean-2',
    title: 'Atlas Cold Storage & Drayage',
    layout: 'Logistics & Freight',
    isQuickSample: false,
    hasIntentionalMismatch: false,
    description: 'Warehouse drayage invoice with clean subtotal and tax.',
    rawText: `Atlas Cold Storage & Drayage
Doc #ACS-22901 | Date: 2026-12-03

Container Drayage (Port -> Yard)   2   $280.00   $560.00
Cold Storage (Pallet Days)        10    $18.50   $185.00

Tax: $37.25
Total Invoice Amount: $782.25`,
    expected: {
      vendor: 'Atlas Cold Storage & Drayage',
      invoice_number: 'ACS-22901',
      date: '2026-12-03',
      line_items: [
        {
          description: 'Container Drayage (Port -> Yard)',
          quantity: 2,
          unit_price: 280.0,
          amount: 560.0,
        },
        {
          description: 'Cold Storage (Pallet Days)',
          quantity: 10,
          unit_price: 18.5,
          amount: 185.0,
        },
      ],
      tax: 37.25,
      total: 782.25,
      extraction_confidence: 'High',
    },
  },
];

export const QUICK_SAMPLES = SAMPLE_INVOICES.filter((s) => s.isQuickSample);
