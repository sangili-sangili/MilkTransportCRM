'use strict';

const bcrypt = require('bcryptjs');

const MENUS = [
  'dashboard',
  'milk_reports',
  'enquiries',
  'users',
  'payments',
  'accounts',
  'reports',
  'rbac',
  'settings',
];

const SUB_ADMIN_DEFAULTS = {
  dashboard: { can_view: true, can_create: false, can_edit: false, can_delete: false, can_approve: false },
  milk_reports: { can_view: true, can_create: true, can_edit: true, can_delete: false, can_approve: true },
  enquiries: { can_view: true, can_create: true, can_edit: true, can_delete: false, can_approve: true },
  users: { can_view: true, can_create: true, can_edit: true, can_delete: false, can_approve: false },
  payments: { can_view: true, can_create: true, can_edit: true, can_delete: false, can_approve: false },
  accounts: { can_view: true, can_create: true, can_edit: true, can_delete: false, can_approve: false },
  reports: { can_view: true, can_create: false, can_edit: false, can_delete: false, can_approve: false },
  rbac: { can_view: false, can_create: false, can_edit: false, can_delete: false, can_approve: false },
  settings: { can_view: false, can_create: false, can_edit: false, can_delete: false, can_approve: false },
};

module.exports = {
  async up(queryInterface) {
    const [existingRoles] = await queryInterface.sequelize.query('SELECT COUNT(*) AS cnt FROM rbac_roles');
    if (Number(existingRoles[0]?.cnt || 0) > 0) {
      return;
    }

    const passwordHash = await bcrypt.hash('Admin@123', 10);

    await queryInterface.sequelize.transaction(async (transaction) => {
      // 1. RBAC Roles (Only 2 Web Admin Panel Roles: ADMIN & SUB_ADMIN)
      await queryInterface.bulkInsert(
        'rbac_roles',
        [
          {
            id: 1,
            name: 'ADMIN',
            display_name: 'Admin',
            description: 'Full operational, financial, settings, and RBAC authority across the Admin Panel.',
            is_system: true,
          },
          {
            id: 2,
            name: 'SUB_ADMIN',
            display_name: 'Sub Admin',
            description: 'Delegated Admin Panel access for daily operations, milk logs, enquiries, and accounts.',
            is_system: true,
          },
        ],
        { transaction }
      );

      const permRows = [];
      for (const menuKey of MENUS) {
        permRows.push({
          role_id: 1,
          menu_key: menuKey,
          can_view: true,
          can_create: true,
          can_edit: true,
          can_delete: true,
          can_approve: true,
        });
        permRows.push({
          role_id: 2,
          menu_key: menuKey,
          ...SUB_ADMIN_DEFAULTS[menuKey],
        });
      }
      await queryInterface.bulkInsert('rbac_permissions', permRows, { transaction });

      // 2. System Settings & Rate Chart Tiers
      await queryInterface.bulkInsert(
        'system_settings',
        [
          {
            id: 1,
            company_name: 'MilkTransportCRM',
            company_address: '14/2 Pasture Main Road, Pollachi, Coimbatore - 642001',
            default_cycle: 'FIFTEEN_DAY',
            first_cycle_end_day: 15,
            payout_grace_days: 2,
            auto_deduct_feed: true,
            auto_deduct_loans: true,
            max_advance_percent_of_cycle_milk: 40,
            shrinkage_alert_threshold_percent: 1.8,
            client_inhouse_rate_per_liter: 42.5,
            retail_inhouse_rate_per_liter: 54.0,
          },
        ],
        { transaction }
      );

      await queryInterface.bulkInsert(
        'rate_chart_tiers',
        [
          { id: 1, min_fat: 3.5, max_fat: 3.9, min_snf: 8.0, base_rate: 38.5, incentive_per_decimal_fat: 0.6, is_active: true },
          { id: 2, min_fat: 4.0, max_fat: 4.4, min_snf: 8.3, base_rate: 42.0, incentive_per_decimal_fat: 0.75, is_active: true },
          { id: 3, min_fat: 4.5, max_fat: 4.9, min_snf: 8.5, base_rate: 45.5, incentive_per_decimal_fat: 0.85, is_active: true },
          { id: 4, min_fat: 5.0, max_fat: 6.5, min_snf: 8.7, base_rate: 49.0, incentive_per_decimal_fat: 0.95, is_active: true },
        ],
        { transaction }
      );

      // 3. Routes
      await queryInterface.bulkInsert(
        'routes',
        [
          { id: 1, code: 'RT-HO', name: 'Head Office', vehicle_no: null, is_active: true },
          { id: 2, code: 'RT-01', name: 'North Meadow Van-01', vehicle_no: 'TN-41-AA-1001', is_active: true },
          { id: 3, code: 'RT-02', name: 'Kaveri Valley Van-02', vehicle_no: 'TN-41-AA-1002', is_active: true },
          { id: 4, code: 'RT-03', name: 'Green Ridge Van-03', vehicle_no: 'TN-41-AA-1003', is_active: true },
          { id: 5, code: 'RT-04', name: 'East Pasture Van-04', vehicle_no: 'TN-41-AA-1004', is_active: true },
          { id: 6, code: 'RT-05', name: 'Banyan Creek Van-05', vehicle_no: 'TN-41-AA-1005', is_active: true },
        ],
        { transaction }
      );

      // 4. Users (Staff + Admin + Sub Admin + Clients)
      await queryInterface.bulkInsert(
        'users',
        [
          { id: 1, user_code: 'ST-01', name: 'Karthik Velan', email: 'karthik@milktransportcrm.in', phone: '98422 11001', password_hash: passwordHash, role: 'ADMIN', rbac_role_id: 1, status: 'ACTIVE', avatar_initials: 'KV' },
          { id: 2, user_code: 'ST-02', name: 'Arjun Prakash', email: 'arjun@milktransportcrm.in', phone: '98422 11009', password_hash: passwordHash, role: 'STAFF', rbac_role_id: null, status: 'ACTIVE', avatar_initials: 'AP' },
          { id: 3, user_code: 'ST-03', name: 'Divya Bharathi', email: 'subadmin@milktransportcrm.in', phone: '98422 11022', password_hash: passwordHash, role: 'SUB_ADMIN', rbac_role_id: 2, status: 'ACTIVE', avatar_initials: 'DB' },
          { id: 4, user_code: 'ST-04', name: 'Suresh Kumar', email: 'suresh@milktransportcrm.in', phone: '98422 11035', password_hash: passwordHash, role: 'STAFF', rbac_role_id: null, status: 'ON_LEAVE', avatar_initials: 'SK' },
          { id: 5, user_code: 'CL-104', name: 'Ramasamy Dairy Farm', email: 'client@milktransportcrm.in', phone: '97890 32110', password_hash: passwordHash, role: 'CLIENT', rbac_role_id: null, status: 'ACTIVE', avatar_initials: 'RD' },
          { id: 6, user_code: 'CL-108', name: 'Lakshmi Green Pastures', email: null, phone: '97890 44512', password_hash: passwordHash, role: 'CLIENT', rbac_role_id: null, status: 'ACTIVE', avatar_initials: 'LG' },
          { id: 7, user_code: 'CL-112', name: 'Murugan Cattle Shed', email: null, phone: '97890 55901', password_hash: passwordHash, role: 'CLIENT', rbac_role_id: null, status: 'ACTIVE', avatar_initials: 'MC' },
          { id: 8, user_code: 'CL-119', name: 'Senthil Agro & Cows', email: null, phone: '97890 88214', password_hash: passwordHash, role: 'CLIENT', rbac_role_id: null, status: 'ACTIVE', avatar_initials: 'SA' },
        ],
        { transaction }
      );

      // 5. Staff Profiles & Multi-Routes
      await queryInterface.bulkInsert(
        'staff_profiles',
        [
          { id: 1, user_id: 1, staff_code: 'ST-01', joined_date: '2023-04-10', base_salary: 35000, commission_per_liter: 0, aadhaar_number: '4829 6610 9123', pan_number: 'ABCPV4821K', driving_license: 'TN-41-20160048122', emergency_contact: 'Meena Velan (98422 11002)', address: '14/2 Pasture Main Road, Pollachi, Coimbatore - 642001', account_number: '50100294817263', bank_name: 'HDFC Bank', ifsc_code: 'HDFC0001245', upi_id: 'karthik@okhdfcbank' },
          { id: 2, user_id: 2, staff_code: 'ST-02', joined_date: '2024-01-15', base_salary: 22000, commission_per_liter: 0.25, aadhaar_number: '7391 2045 8832', pan_number: 'BGHPP7712M', driving_license: 'TN-38-20190012944', emergency_contact: 'Prakash R (98422 11099)', address: '48 Kovai Bypass, Kinathukadavu, Coimbatore - 642109', account_number: '330918472610', bank_name: 'State Bank of India', ifsc_code: 'SBIN0004812', upi_id: 'arjun.p@oksbi' },
          { id: 3, user_id: 3, staff_code: 'ST-03', joined_date: '2024-06-01', base_salary: 24000, commission_per_liter: 0, aadhaar_number: '6194 5538 1209', pan_number: 'CDLPB9904R', driving_license: 'N/A', emergency_contact: 'Bharathi S (98422 11025)', address: '22 Gandhi Nagar, Udumalpet Road, Pollachi - 642002', account_number: '112049582736', bank_name: 'ICICI Bank', ifsc_code: 'ICIC0002310', upi_id: 'divya.acc@okicici' },
          { id: 4, user_id: 4, staff_code: 'ST-04', joined_date: '2025-02-18', base_salary: 21000, commission_per_liter: 0.25, aadhaar_number: '9042 1184 7761', pan_number: 'EFKPK3381Q', driving_license: 'TN-41-20200078341', emergency_contact: 'Kavitha Suresh (98422 11039)', address: '9 Sulur East Colony, Coimbatore - 641402', account_number: '620019483721', bank_name: 'Indian Bank', ifsc_code: 'IDIB000P084', upi_id: 'suresh.van@okaxis' },
        ],
        { transaction }
      );

      await queryInterface.bulkInsert(
        'staff_routes',
        [
          { staff_id: 1, route_id: 1 },
          { staff_id: 1, route_id: 2 },
          { staff_id: 1, route_id: 3 },
          { staff_id: 2, route_id: 2 },
          { staff_id: 2, route_id: 4 },
          { staff_id: 3, route_id: 1 },
          { staff_id: 4, route_id: 6 },
          { staff_id: 4, route_id: 5 },
        ],
        { transaction }
      );

      // 6. Client Profiles (with assigned Staff & route)
      await queryInterface.bulkInsert(
        'client_profiles',
        [
          { id: 1, user_id: 5, client_code: 'CL-104', farmer_code: 'F-104', village: 'Pollachi West', route_id: 2, assigned_staff_id: 2, cows_count: 18, cycle_type: 'FIFTEEN_DAY', avg_daily_liters: 263.5, rate_per_liter: 42.5, active_balance: -16200, qr_code_token: 'QR-CL-104', aadhaar_number: '5219 4830 1122', address: '45 Pollachi West Road, Coimbatore - 642001', account_number: '409182736451', bank_name: 'State Bank of India', ifsc_code: 'SBIN0001842', upi_id: 'ramasamy.dairy@oksbi' },
          { id: 2, user_id: 6, client_code: 'CL-108', farmer_code: 'F-108', village: 'Kinathukadavu', route_id: 3, assigned_staff_id: 2, cows_count: 24, cycle_type: 'FIFTEEN_DAY', avg_daily_liters: 342.0, rate_per_liter: 42.5, active_balance: -5700, qr_code_token: 'QR-CL-108', aadhaar_number: '6841 9023 4418', address: '18 Kinathukadavu Main, Coimbatore - 642109', account_number: '501003948120', bank_name: 'HDFC Bank', ifsc_code: 'HDFC0002109', upi_id: 'lakshmipasture@okhdfcbank' },
          { id: 3, user_id: 7, client_code: 'CL-112', farmer_code: 'F-112', village: 'Udumalpet Road', route_id: 4, assigned_staff_id: 4, cows_count: 11, cycle_type: 'THIRTY_DAY', avg_daily_liters: 158.0, rate_per_liter: 42.5, active_balance: 0, qr_code_token: 'QR-CL-112', aadhaar_number: '3901 7742 6610', address: '82 Udumalpet Road, Pollachi - 642002', account_number: '719203847561', bank_name: 'Canara Bank', ifsc_code: 'CNRB0001420', upi_id: 'murugan.shed@okaxis' },
          { id: 4, user_id: 8, client_code: 'CL-119', farmer_code: 'F-119', village: 'Sulur East', route_id: 6, assigned_staff_id: 4, cows_count: 31, cycle_type: 'FIFTEEN_DAY', avg_daily_liters: 425.0, rate_per_liter: 42.5, active_balance: -12000, qr_code_token: 'QR-CL-119', aadhaar_number: '8492 3109 5521', address: '3 Sulur East Farm Lane, Coimbatore - 641402', account_number: '204958671234', bank_name: 'Indian Overseas Bank', ifsc_code: 'IOBA0000912', upi_id: 'senthilagro@okicici' },
        ],
        { transaction }
      );

      // 7. Customers & Factories
      await queryInterface.bulkInsert(
        'customers',
        [
          { id: 1, customer_code: 'CU-201', name: 'Aavin Regional Chilling Plant', buyer_type: 'FACTORY', phone: '0422-2448800', daily_commitment_l: 5200, factory_rate_per_liter: 49.5, credit_terms: '15 Days', outstanding_receivable: 184200, gst_number: '33AAACA4412D1Z5', address: 'Pachapalayam Chilling Unit, Coimbatore - 641010', status: 'ACTIVE', account_number: '100928374655', bank_name: 'State Bank of India', ifsc_code: 'SBIN0000811' },
          { id: 2, customer_code: 'CU-202', name: 'Hatsun Agro Chilling Hub', buyer_type: 'FACTORY', phone: '0422-2981140', daily_commitment_l: 2650, factory_rate_per_liter: 50.25, credit_terms: '15 Days', outstanding_receivable: 132057, gst_number: '33AAACH8821K1Z2', address: 'Pollachi Highway Industrial Park, Coimbatore - 641021', status: 'ACTIVE', account_number: '502001928374', bank_name: 'HDFC Bank', ifsc_code: 'HDFC0000412' },
          { id: 3, customer_code: 'CU-203', name: 'Annapoorna Sweet House', buyer_type: 'RETAIL_CUSTOMER', phone: '98430 77112', daily_commitment_l: 420, factory_rate_per_liter: null, credit_terms: '7 Days', outstanding_receivable: 22680, gst_number: '33AABCA9921M1Z9', address: 'RS Puram East, Coimbatore - 641002', status: 'ACTIVE', account_number: '309182736411', bank_name: 'ICICI Bank', ifsc_code: 'ICIC0001022' },
          { id: 4, customer_code: 'CU-204', name: 'Sri Krishna Bakery & Cafe', buyer_type: 'RETAIL_CUSTOMER', phone: '98430 91204', daily_commitment_l: 310, factory_rate_per_liter: null, credit_terms: 'Weekly', outstanding_receivable: 0, gst_number: '33AABCS1120P1Z4', address: 'Avinashi Road, Peelamedu, Coimbatore - 641004', status: 'ACTIVE', account_number: '601928374650', bank_name: 'Axis Bank', ifsc_code: 'UTIB0000721' },
        ],
        { transaction }
      );

      // 8. 3rd-Party Cow Food Stores & Catalog
      await queryInterface.bulkInsert(
        'feed_dealers',
        [
          { id: 1, dealer_code: 'DLR-01', dealer_name: 'AVS Cow Store', location: 'Pollachi Main Road', phone: '98422 90101', is_active: true },
          { id: 2, dealer_code: 'DLR-02', dealer_name: 'Sri Murugan Agro Feeds', location: 'Kinathukadavu', phone: '98422 90220', is_active: true },
        ],
        { transaction }
      );

      await queryInterface.bulkInsert(
        'feed_catalog_items',
        [
          { id: 1, dealer_id: 1, item_code: 'TPF-1', name: 'Ganga Premium Cattle Mash (50kg)', sku: 'FEED-GNG-50', unit_label: '50kg Bag', rate_per_bag: 460, is_active: true },
          { id: 2, dealer_id: 1, item_code: 'TPF-2', name: 'Sudarsan High-Protein Feed (50kg)', sku: 'FEED-SUD-50', unit_label: '50kg Bag', rate_per_bag: 520, is_active: true },
          { id: 3, dealer_id: 1, item_code: 'TPF-3', name: 'Cottonseed Oil Cake (50kg)', sku: 'FEED-COT-50', unit_label: '50kg Bag', rate_per_bag: 1380, is_active: true },
          { id: 4, dealer_id: 2, item_code: 'TPF-4', name: 'Milko Mineral Mixture (25kg)', sku: 'FEED-MLK-25', unit_label: '25kg Bag', rate_per_bag: 350, is_active: true },
          { id: 5, dealer_id: 2, item_code: 'TPF-5', name: 'Maize Bran Flakes (40kg)', sku: 'FEED-MZE-40', unit_label: '40kg Bag', rate_per_bag: 1080, is_active: true },
        ],
        { transaction }
      );

      // 9. Milk Procurement, Sales & Shrinkage Logs
      await queryInterface.bulkInsert(
        'milk_procurement_logs',
        [
          { id: 1, log_code: 'PR-901', log_date: '2026-12-16', client_id: 1, staff_id: 2, route_id: 2, morning_liters: 138.0, evening_liters: 125.5, total_liters: 263.5, rate_per_liter: 42.5, total_amount: 11198.75, status: 'VERIFIED' },
          { id: 2, log_code: 'PR-902', log_date: '2026-12-16', client_id: 2, staff_id: 2, route_id: 3, morning_liters: 180.0, evening_liters: 162.0, total_liters: 342.0, rate_per_liter: 42.5, total_amount: 14535.0, status: 'VERIFIED' },
          { id: 3, log_code: 'PR-903', log_date: '2026-12-16', client_id: 3, staff_id: 4, route_id: 4, morning_liters: 84.0, evening_liters: 74.0, total_liters: 158.0, rate_per_liter: 42.5, total_amount: 6715.0, status: 'VERIFIED' },
          { id: 4, log_code: 'PR-904', log_date: '2026-12-16', client_id: 4, staff_id: 4, route_id: 6, morning_liters: 225.0, evening_liters: 200.0, total_liters: 425.0, rate_per_liter: 42.5, total_amount: 18062.5, status: 'VERIFIED' },
          { id: 5, log_code: 'PR-905', log_date: '2026-12-15', client_id: 1, staff_id: 2, route_id: 2, morning_liters: 134.0, evening_liters: 128.0, total_liters: 262.0, rate_per_liter: 42.5, total_amount: 11135.0, status: 'VERIFIED' },
        ],
        { transaction }
      );

      await queryInterface.bulkInsert(
        'milk_sales_logs',
        [
          { id: 1, sale_code: 'SL-401', sale_date: '2026-12-16', customer_id: 1, buyer_type: 'FACTORY', channel: 'FACTORY_TANKER', shift: 'FULL_DAY', tanker_or_vehicle_no: 'TN-38-AB-4412', dispatched_liters: 5200, accepted_liters: 5148, rate_per_liter: 49.5, invoice_amount: 254826.0, payment_mode: 'CREDIT', status: 'SETTLED' },
          { id: 2, sale_code: 'SL-402', sale_date: '2026-12-16', customer_id: 2, buyer_type: 'FACTORY', channel: 'FACTORY_TANKER', shift: 'FULL_DAY', tanker_or_vehicle_no: 'TN-38-CD-7721', dispatched_liters: 2650, accepted_liters: 2628, rate_per_liter: 50.25, invoice_amount: 132057.0, payment_mode: 'CREDIT', status: 'VERIFIED' },
          { id: 3, sale_code: 'SL-403', sale_date: '2026-12-16', customer_id: 3, buyer_type: 'RETAIL_CUSTOMER', channel: 'DIRECT_RETAIL', shift: 'MORNING', tanker_or_vehicle_no: 'Local Van-02', dispatched_liters: 420, accepted_liters: 420, rate_per_liter: 54.0, invoice_amount: 22680.0, payment_mode: 'HAND_CASH', status: 'DELIVERED' },
          { id: 4, sale_code: 'SL-404', sale_date: '2026-12-15', customer_id: 4, buyer_type: 'RETAIL_CUSTOMER', channel: 'DIRECT_RETAIL', shift: 'MORNING', tanker_or_vehicle_no: 'Local Van-01', dispatched_liters: 310, accepted_liters: 310, rate_per_liter: 54.0, invoice_amount: 16740.0, payment_mode: 'HAND_CASH', status: 'SETTLED' },
        ],
        { transaction }
      );

      await queryInterface.bulkInsert(
        'shrinkage_reconciliations',
        [
          { id: 1, recon_code: 'SH-01', recon_date: '2026-12-16', route_id: 2, procured_liters: 1840, dispatched_liters: 1819.5, accepted_liters: 1816, variance_liters: 24, variance_percent: 1.3, avg_rate: 42.5, loss_value: 1020, status: 'NORMAL' },
          { id: 2, recon_code: 'SH-02', recon_date: '2026-12-16', route_id: 3, procured_liters: 1520, dispatched_liters: 1502, accepted_liters: 1499, variance_liters: 21, variance_percent: 1.38, avg_rate: 42.5, loss_value: 892.5, status: 'NORMAL' },
          { id: 3, recon_code: 'SH-03', recon_date: '2026-12-16', route_id: 4, procured_liters: 1395, dispatched_liters: 1368, accepted_liters: 1361.5, variance_liters: 33.5, variance_percent: 2.4, avg_rate: 42.5, loss_value: 1423.75, status: 'ALERT', notes: 'Temperature variance detected during transit' },
        ],
        { transaction }
      );

      // 10. Enquiries, 3rd-Party Cow Food Disbursements & Loan/Feed Ledger
      await queryInterface.bulkInsert(
        'enquiry_requests',
        [
          { id: 1, enquiry_code: 'ENQ-301', requested_at: '2026-12-16', requester_type: 'CLIENT', client_id: 1, category: 'COW_FOOD', feed_dealer_id: 1, feed_item_id: 1, packet_count: 5, item_detail: '5 Bags × Ganga Premium Cattle Mash (50kg)', amount: 2300, cycle_deduction_amount: 1150, deduction_plan: '2 Cycles (₹1,150 / cycle)', status: 'PENDING', notes: 'Needed on morning van route.' },
          { id: 2, enquiry_code: 'ENQ-302', requested_at: '2026-12-15', requester_type: 'CLIENT', client_id: 3, category: 'ADVANCE', item_detail: 'Cash Advance against Dec 1–15 milk payout', amount: 10000, cycle_deduction_amount: 10000, deduction_plan: 'Single Cycle (Full recovery)', status: 'PENDING', notes: 'Veterinary checkup & milking machine repair.' },
          { id: 3, enquiry_code: 'ENQ-303', requested_at: '2026-12-14', requester_type: 'CLIENT', client_id: 4, category: 'LOAN', item_detail: 'New HF Cow Purchase Loan', amount: 65000, cycle_deduction_amount: 6500, deduction_plan: '10 Cycles (₹6,500 / cycle)', status: 'PENDING', notes: '425L/day consistent supplier.' },
          { id: 4, enquiry_code: 'ENQ-304', requested_at: '2026-12-13', requester_type: 'CLIENT', client_id: 2, category: 'COW_FOOD', feed_dealer_id: 1, feed_item_id: 2, packet_count: 8, item_detail: '8 Bags × Sudarsan High-Protein Feed (50kg)', amount: 4160, cycle_deduction_amount: 2080, deduction_plan: '2 Cycles (₹2,080 / cycle)', status: 'APPROVED', reviewed_by_user_id: 1, notes: 'Dispatched from AVS Cow Store.' },
        ],
        { transaction }
      );

      await queryInterface.bulkInsert(
        'feed_disbursements',
        [
          { id: 1, disburse_date: '2026-12-16', client_id: 1, dealer_id: 1, feed_item_id: 1, route_id: 2, bags: 5, unit_price: 460, total_amount: 2300, note: 'Deduct ₹1,150/cycle' },
          { id: 2, disburse_date: '2026-12-13', client_id: 2, dealer_id: 1, feed_item_id: 2, route_id: 3, bags: 8, unit_price: 520, total_amount: 4160, enquiry_id: 4, note: 'Deduct ₹2,080/cycle' },
        ],
        { transaction }
      );

      await queryInterface.bulkInsert(
        'loan_feed_records',
        [
          { id: 1, record_code: 'LF-101', issue_date: '2026-12-16', party_type: 'CLIENT', client_id: 1, dealer_id: 1, feed_item_id: 1, category: 'COW_FOOD', item_detail: '5 Bags × Ganga Premium Cattle Mash (50kg) from AVS Cow Store', packet_count: 5, unit_price: 460, total_amount: 2300, cycle_deduction_amount: 1150, recovered_amount: 0, pending_balance: 2300, settlement_mode: 'CYCLE_DEDUCTION', status: 'ACTIVE' },
          { id: 2, record_code: 'LF-102', issue_date: '2026-12-13', party_type: 'CLIENT', client_id: 2, dealer_id: 1, feed_item_id: 2, category: 'COW_FOOD', item_detail: '8 Bags × Sudarsan High-Protein Feed (50kg) from AVS Cow Store', packet_count: 8, unit_price: 520, total_amount: 4160, cycle_deduction_amount: 2080, recovered_amount: 2080, pending_balance: 2080, settlement_mode: 'CYCLE_DEDUCTION', status: 'PARTIAL', enquiry_id: 4 },
          { id: 3, record_code: 'LF-103', issue_date: '2026-12-10', party_type: 'CLIENT', client_id: 1, dealer_id: null, feed_item_id: null, category: 'LOAN', item_detail: 'HF Cow Purchase Loan', packet_count: 0, unit_price: 0, total_amount: 40000, cycle_deduction_amount: 4000, recovered_amount: 16000, pending_balance: 24000, settlement_mode: 'CYCLE_DEDUCTION', status: 'ACTIVE' },
          { id: 4, record_code: 'LF-104', issue_date: '2026-12-08', party_type: 'STAFF', staff_id: 2, dealer_id: null, feed_item_id: null, category: 'STAFF_LOAN', item_detail: 'Two-Wheeler Repair Advance', packet_count: 0, unit_price: 0, total_amount: 10000, cycle_deduction_amount: 2000, recovered_amount: 3500, pending_balance: 6500, settlement_mode: 'SALARY_DEDUCTION', status: 'ACTIVE' },
        ],
        { transaction }
      );

      // 11. Client Settlements (including prior pending months), Staff Payrolls & Cashbook Ledger
      await queryInterface.bulkInsert(
        'client_settlements',
        [
          { id: 1, settlement_code: 'PAY-2026-12A-104', client_id: 1, cycle_type: 'FIFTEEN_DAY', cycle_label: '01–15 Dec 2026', month_key: '2026-12', month_label: 'December 2026', cycle_start_date: '2026-12-01', cycle_end_date: '2026-12-15', total_liters: 3824, gross_milk_amount: 162520, feed_deduction: 5400, loan_deduction: 4000, advance_deduction: 2500, transport_bonus: 1200, net_payable: 151820, status: 'READY' },
          { id: 2, settlement_code: 'PAY-2026-12A-108', client_id: 2, cycle_type: 'FIFTEEN_DAY', cycle_label: '01–15 Dec 2026', month_key: '2026-12', month_label: 'December 2026', cycle_start_date: '2026-12-01', cycle_end_date: '2026-12-15', total_liters: 5110.5, gross_milk_amount: 217196.25, feed_deduction: 5700, loan_deduction: 0, advance_deduction: 0, transport_bonus: 1800, net_payable: 213296.25, status: 'PAID', payment_mode: 'BANK_UPI', paid_at: '2026-12-16', utr_number: 'HDFC61216904412' },
          { id: 3, settlement_code: 'PAY-2026-12A-119', client_id: 4, cycle_type: 'FIFTEEN_DAY', cycle_label: '01–15 Dec 2026', month_key: '2026-12', month_label: 'December 2026', cycle_start_date: '2026-12-01', cycle_end_date: '2026-12-15', total_liters: 6340, gross_milk_amount: 269450, feed_deduction: 6200, loan_deduction: 6500, advance_deduction: 0, transport_bonus: 2200, net_payable: 258950, status: 'READY' },
          { id: 4, settlement_code: 'PAY-2026-12A-112', client_id: 3, cycle_type: 'THIRTY_DAY', cycle_label: '01–15 Dec 2026', month_key: '2026-12', month_label: 'December 2026', cycle_start_date: '2026-12-01', cycle_end_date: '2026-12-15', total_liters: 2350, gross_milk_amount: 99875, feed_deduction: 1475, loan_deduction: 0, advance_deduction: 0, transport_bonus: 0, net_payable: 98400, status: 'PENDING' },
          { id: 5, settlement_code: 'PAY-2026-11B-104', client_id: 1, cycle_type: 'FIFTEEN_DAY', cycle_label: '16–30 Nov 2026', month_key: '2026-11', month_label: 'November 2026', cycle_start_date: '2026-11-16', cycle_end_date: '2026-11-30', total_liters: 1480, gross_milk_amount: 62900, feed_deduction: 14700, loan_deduction: 0, advance_deduction: 0, transport_bonus: 0, net_payable: 48200, status: 'PENDING' },
          { id: 6, settlement_code: 'PAY-2026-11B-119', client_id: 4, cycle_type: 'FIFTEEN_DAY', cycle_label: '16–30 Nov 2026', month_key: '2026-11', month_label: 'November 2026', cycle_start_date: '2026-11-16', cycle_end_date: '2026-11-30', total_liters: 1120, gross_milk_amount: 47600, feed_deduction: 12000, loan_deduction: 0, advance_deduction: 0, transport_bonus: 0, net_payable: 35600, status: 'PENDING' },
        ],
        { transaction }
      );

      await queryInterface.bulkInsert(
        'staff_payrolls',
        [
          { id: 1, payroll_code: 'SP-01', staff_id: 1, month_key: '2026-12', salary_start_date: '2026-12-01', salary_end_date: '2026-12-31', collected_liters: 3360, collection_amount: 142800, base_salary: 35000, loan_deduction: 0, advance_deduction: 0, net_salary: 35000, status: 'PAID', payment_mode: 'BANK_UPI', paid_at: '2026-12-05' },
          { id: 2, payroll_code: 'SP-02', staff_id: 2, month_key: '2026-12', salary_start_date: '2026-12-01', salary_end_date: '2026-12-31', collected_liters: 4820, collection_amount: 204850, base_salary: 22000, loan_deduction: 2000, advance_deduction: 1500, net_salary: 18500, status: 'READY' },
          { id: 3, payroll_code: 'SP-03', staff_id: 3, month_key: '2026-12', salary_start_date: '2026-12-01', salary_end_date: '2026-12-31', collected_liters: 0, collection_amount: 0, base_salary: 24000, loan_deduction: 0, advance_deduction: 0, net_salary: 24000, status: 'READY' },
          { id: 4, payroll_code: 'SP-04', staff_id: 4, month_key: '2026-12', salary_start_date: '2026-12-01', salary_end_date: '2026-12-31', collected_liters: 4190, collection_amount: 178075, base_salary: 21000, loan_deduction: 1500, advance_deduction: 1000, net_salary: 18500, status: 'READY' },
          { id: 5, payroll_code: 'SP-05', staff_id: 2, month_key: '2026-11', salary_start_date: '2026-11-01', salary_end_date: '2026-11-30', collected_liters: 4510, collection_amount: 191675, base_salary: 22000, loan_deduction: 2000, advance_deduction: 0, net_salary: 20000, status: 'PAID', payment_mode: 'BANK_UPI', paid_at: '2026-11-30' },
        ],
        { transaction }
      );

      await queryInterface.bulkInsert(
        'ledger_transactions',
        [
          { id: 1, txn_code: 'TXN-9021', txn_date: '2026-12-16', account_name: 'HDFC Operating A/c', payment_mode: 'BANK_UPI', category: 'Factory Revenue', source_module: 'Factory Sales', description: 'Bulk Milk Factory Payout — Aavin Plant (Batch 42)', type: 'CREDIT', amount: 284500, status: 'CLEARED', created_by_user_id: 1 },
          { id: 2, txn_code: 'TXN-9020', txn_date: '2026-12-16', account_name: 'HDFC Operating A/c', payment_mode: 'BANK_UPI', category: 'Client Payout', source_module: 'Client Payout', description: 'Client Bi-Weekly Milk Payout — Lakshmi Green Pastures', type: 'DEBIT', amount: 213296.25, status: 'CLEARED', created_by_user_id: 1 },
          { id: 3, txn_code: 'TXN-9019', txn_date: '2026-12-16', account_name: 'Petty Cashbook', payment_mode: 'HAND_CASH', category: 'Customer Sales', source_module: 'Customer Sales', description: 'Customer Hand Cash Collection — Annapoorna Sweet House', type: 'CREDIT', amount: 22680, status: 'CLEARED', created_by_user_id: 2 },
          { id: 4, txn_code: 'TXN-9018', txn_date: '2026-12-15', account_name: 'HDFC Operating A/c', payment_mode: 'BANK_UPI', category: 'Factory Revenue', source_module: 'Factory Sales', description: 'Hatsun Agro Chilling Hub — Batch #41', type: 'CREDIT', amount: 132057, status: 'CLEARED', created_by_user_id: 1 },
          { id: 5, txn_code: 'TXN-9017', txn_date: '2026-12-14', account_name: 'HDFC Operating A/c', payment_mode: 'BANK_UPI', category: 'Loan Advance', source_module: 'Loan & Advance', description: 'Cow Loan Disbursement — Ramasamy Dairy Farm', type: 'DEBIT', amount: 40000, status: 'CLEARED', created_by_user_id: 1 },
          { id: 6, txn_code: 'TXN-9016', txn_date: '2026-12-13', account_name: 'AVS Cow Store', payment_mode: 'ADJUSTMENT', category: 'Cow Food Credit Issue', source_module: 'Cow Food', description: 'Lakshmi Green Pastures bought 8 Bags × Sudarsan High-Protein Feed (50kg)', type: 'DEBIT', amount: 4160, status: 'CLEARED', created_by_user_id: 1 },
        ],
        { transaction }
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.bulkDelete('ledger_transactions', null, { transaction });
      await queryInterface.bulkDelete('staff_payrolls', null, { transaction });
      await queryInterface.bulkDelete('client_settlements', null, { transaction });
      await queryInterface.bulkDelete('loan_feed_records', null, { transaction });
      await queryInterface.bulkDelete('feed_disbursements', null, { transaction });
      await queryInterface.bulkDelete('enquiry_requests', null, { transaction });
      await queryInterface.bulkDelete('shrinkage_reconciliations', null, { transaction });
      await queryInterface.bulkDelete('milk_sales_logs', null, { transaction });
      await queryInterface.bulkDelete('milk_procurement_logs', null, { transaction });
      await queryInterface.bulkDelete('feed_catalog_items', null, { transaction });
      await queryInterface.bulkDelete('feed_dealers', null, { transaction });
      await queryInterface.bulkDelete('customers', null, { transaction });
      await queryInterface.bulkDelete('client_profiles', null, { transaction });
      await queryInterface.bulkDelete('staff_routes', null, { transaction });
      await queryInterface.bulkDelete('staff_profiles', null, { transaction });
      await queryInterface.bulkDelete('users', null, { transaction });
      await queryInterface.bulkDelete('routes', null, { transaction });
      await queryInterface.bulkDelete('rate_chart_tiers', null, { transaction });
      await queryInterface.bulkDelete('system_settings', null, { transaction });
      await queryInterface.bulkDelete('rbac_permissions', null, { transaction });
      await queryInterface.bulkDelete('rbac_roles', null, { transaction });
    });
  },
};
