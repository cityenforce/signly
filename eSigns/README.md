# eSigns - React Native Field Officer Application

A mobile application for field officers to collect parking and road sign data in Victoria, Australia, following Australian / Victorian Standards (AS 1742.11).

## Color Scheme & Brand
- **Palette**: Claude-style cream background (`#F5F4ED`), white cards (`#FFFFFF`), charcoal text (`#141413`), clay / terracotta accent (`#D97757`, active: `#C15F3C`), warm grey borders (`#E3E0D3`).
- **Dark Theme**: Support for auto system preference + manual toggle (`◐`).
- **Typography**: Georgia serif headings, system sans body, monospace identifiers.
- **Logo**: SVG rounded clay square with cream pole, rotated cream diamond sign, and Georgia serif 'e'.

## Screens Implemented
1. **Login Screen**: Logo, wordmark, tagline, email (`inspector@esigns.com`), password, sign in, forgot password modal, backend connection status badge.
2. **New / Edit Sign Report**:
   - Client name dropdown (includes *City of Greater Geelong*).
   - Suburb dropdown (*Geelong*, *Northbridge*, *Riverside*, *Hillcrest*).
   - Dependent street name dropdowns (updates dynamically based on selected suburb).
   - Between streets (*From* and *To* dropdowns).
   - Side of street dropdown (*North*, *South*, *East*, *West*, *Odd numbers*, *Even numbers*).
   - Address and multi-line notes.
   - Dynamic Sign Details:
     - Add multiple signs with round `+` button.
     - Select Sign Type.
     - Add multiple Conditions per sign.
     - Restriction rules (1P, 2P, Meter, Ticket, No Stopping, Bus Zone, etc.).
     - Directional arrows (`←`, `→`, `↔`, No arrow).
     - Days (All days, Mon–Fri, Select days with interactive day toggle chips `Mon`–`Sun`).
     - Times (All times, presets, Custom start & finish times).
   - Live Victorian AS 1742.11 Sign Previews:
     - Green plates for permitted parking.
     - Red plates for restrictions (No Stopping, Loading, Bus, Taxi).
     - Blue plates for Disabled Parking.
     - Large restriction text, METER / TICKET sub-header, days, times, and arrows.
   - Photos section (up to 5 photos with camera / gallery picker and delete `✕` buttons).
   - Validation & submission.
3. **Submitted Screen**:
   - Checkmark circle `✓`.
   - Report reference number (`ESG-YYYYMMDD-XXXXX`).
   - Unique sign code box (`SGN-XXXX-XXXX`).
   - Rendered Vector QR Code encoding compact JSON payload.
   - Download QR code PDF / Print action.
   - Collapsible Backend record (JSON, keyed by reference no.).
   - Navigation buttons (View submitted reports, Start new report, Sign out).
4. **Submitted Reports Screen**:
   - Filter bar: From date, To date, Suburb filter, Condition filter.
   - Clear filters button.
   - `⬇ Officer PDF` export button.
   - Report cards list with Edit (`✎`) and PDF buttons.

## Backend Configuration (.env)
The app reads the backend URL from `.env`:
```env
# For Android Emulator:
API_BASE_URL=http://10.0.2.2:5000/api

# For iOS Simulator:
API_BASE_URL=http://localhost:5000/api

# For Physical Android/iOS Device on same Wi-Fi network:
API_BASE_URL=http://<YOUR_COMPUTER_IP>:5000/api
```

## Running the App
```bash
cd eSigns
npm start
```
To run on Android:
```bash
npm run android
```
To run on iOS:
```bash
npm run ios
```
