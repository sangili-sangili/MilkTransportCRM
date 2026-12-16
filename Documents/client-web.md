PART 1: WEB ADMIN PANEL — REQUIREMENTS DOCUMENT
The Web Admin Panel is the central command, financial, and configuration portal used primarily by the Admin (and optionally office staff if granted menu permissions via RBAC).

1.1 Dashboard & Executive Overview
Daily Live Metrics: Total Morning & Evening milk collected (Liters), Milk dispatched to Factory (Liters), In-house direct sales to Customers (Liters), and Unaccounted/Spoiled milk variance.

Financial Snapshot: Today’s revenue vs. procurement cost, Pending Client payouts, Outstanding Customer dues, and Active Cow Loan balances.

Action Alerts: Pending Client requests (cow food, cash advances, loans), low cattle feed warehouse stock, and offline sync alerts from field staff.

1.2 User & Master Data Management
Staff Management:

Create/edit/deactivate Staff profiles (Name, Phone, Address, ID/Aadhaar/License upload, Vehicle number).

Assign collection routes/villages and specific Clients/Customers to each Staff member.

Configure compensation model: Fixed Salary (15-day or 30-day cycle) + optional Per-Liter collection/delivery commission.

Track Staff attendance, fuel allowances, and salary advances.

Client (Farmer/Supplier) Management:

Manage Farmer profiles (Name, Village/Route, Phone, Bank Account/UPI ID for payouts, Cattle count).

Generate printable QR/Barcode ID cards for quick scanning by Staff during morning/evening collection.

View individual Client ledger: Milk supply history, active Cow Loans, Cattle Feed purchases, and Cash Advances.

Customer (Retail/Bulk Buyer) Management:

Manage Buyer profiles (Name, Delivery Address, Contact, Billing Type: Daily, Weekly, Monthly).

Set default recurring milk requirement (Morning/Evening liters) and custom selling price per liter (e.g., retail vs. wholesale/hotel rate).

Configure credit limit alerts for overdue accounts.

1.3 Enquiry, Request & Chat Oversight Desk
Unified Request Queue: Filterable inbox across Staff, Client, and Customer submissions:

Client Requests: Cattle feed (cow food) bag orders, Cash advances, Cow loan applications.

Customer Enquiries: Advance bulk milk orders, subscription pauses (vacation mode), quality complaints.

Staff Requests: Vehicle repair/fuel reimbursements, leave requests, route changes.

Approval Workflow: One-click Approve, Reject, or Modify Amount. Approving a Client cash advance, cow loan, or cow food order automatically posts a deduction entry to the Client's upcoming settlement cycle.

Chat Monitoring: View Staff–Client conversation threads and intervene or reply directly as Admin when escalations occur.

1.4 Milk Reports & Reconciliation Module
Section 1 — Client Side Milk Report (Procurement):

Granular day-by-day table: Date | Day | Client Name | Staff Agent | Morning Liters | Fat/SNF % | Evening Liters | Fat/SNF % | Total Liters | Rate/L | Total Amount.

Filters by Date Range, Shift, Route, Client, and Staff. Exportable to Excel/CSV and PDF.

Section 2 — Customer & Factory Side Milk Report (Distribution):

Granular day-by-day table of milk sold directly to Customers (Morning/Evening Liters, Customer Name, Rate, Amount, Payment Mode) and bulk milk sent to the Milk Factory (Batch/Tanker ID, Liters, Factory Rate, Factory Receipt Amount).

Section 3 — Milk Reconciliation (Shrinkage/Spoilage Audit):

Automated daily variance check: Total Collected from Clients - (Total Sold to Customers + Total Sent to Factory) = Shrinkage/Spoilage Liters. Flags route-level discrepancies.

1.5 Payment, Payroll & Deduction Engine
Configurable Settlement Cycles: Generate batch settlements for 15-Day (1st–15th, 16th–End) or 30-Day monthly periods as configured in Settings.

Client (Farmer) Payout & Deduction Engine:

Auto-calculates gross milk value for the cycle.

Automatically pulls and deducts: Cash Advances Taken + Cattle Feed (Cow Food) Credit + Scheduled Cow Loan EMI.

Generates itemized Client Settlement Payslip (PDF) showing Gross Milk, Itemized Deductions, Remaining Loan Balance, and Net Payout.

Supports bulk payout status marking (Pending, Paid via Bank/UPI, Paid via Cash).

Staff Payroll Engine:

Calculates Base Salary (15/30 days) + Per-Liter Incentives - Salary Advances - Unapproved Milk Shortage Deductions.

Generates downloadable Staff Payslip (PDF).

Customer Billing & Collection:

Generates Daily, Weekly, or Monthly invoices based on actual delivered liters (accounting for advance orders and paused days).

Tracks partial payments, UPI/Cash receipts, and overdue balances.

1.6 Accounts, Inventory & Financial Ledger
Cashbook & Double-Entry Ledger: Tracks all incoming funds (Customer bill payments, Factory milk settlements) and outgoing funds (Client payouts, Staff salaries, Cattle feed wholesale purchases, Transport/Fuel expenses).

Cattle Feed (Cow Food) Inventory: Tracks stock purchased from suppliers vs. bags issued to Clients on credit, preventing stockouts.

Loan Amortization Tracker: Tracks total principal disbursed for Cow Loans, EMI schedule, interest (if applicable), and recovery progress per Client.

1.7 Analytics & Business Reports
Profit & Loss (P&L) Statement: Compares Factory + Customer milk revenue against Client milk procurement cost, Staff payroll, and transport overhead.

Customer Aging Dues Report: Lists Customers with unpaid balances grouped by 0–7 days, 8–15 days, 16–30 days, and 30+ days.

Route & Staff Performance Report: Liters collected per route, average Fat/SNF quality per village, and collection timeliness.

1.8 RBAC — Role & Menu Permission Matrix
Dynamic Role Builder: Manage system roles (Admin, Staff, Client, Customer) and create custom sub-roles (e.g., Accountant, Collection Supervisor).

Granular Menu & Action Toggles: Matrix table controlling visibility and actions (View, Create, Edit, Delete, Approve) for every Web and Mobile screen. Changes propagate dynamically to the mobile app on next session refresh.

1.9 System Settings
Milk Pricing Rules: Set flat base rate per liter (Buying rate from Clients & Selling rate to Customers) or upload a Fat/SNF Rate Matrix (Cow vs. Buffalo milk).

Payroll & Billing Schedules: Configure default payout frequency (15 Days or 30 Days), salary release date, and Customer billing cut-off days.

Catalog & Loan Rules: Configure Cattle Feed product list/prices, maximum cash advance limit (% of average milk supply), and default Cow Loan EMI rules.

Notifications & Branding: Company name, logo, address (for PDF payslips/invoices), and automated WhatsApp/SMS receipt toggles.