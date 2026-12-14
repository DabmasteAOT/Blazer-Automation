# Blazer Rental Invoice Automation

A Google Apps Script that automates the creation of blazer rental invoices/slip generation for the 50th Students' Council Blazer ICs whenever a student submits a Google Form request.

## Demo
https://github.com/user-attachments/assets/cb9202f4-a1c8-48c4-a490-74171cb04e58

## How it works
1. **Upon Form submission:** It will run `generateBlazerSlip(e)` automatically when a student submits a Google Form response.
2. **Data Extraction:** Reads the student's details, uniform selection, and other data using the form response (`extractFormData`)
3. **Date and Cost Calculation:** Sets the return date to 7 days after the date of event, and calculates the amount payable based on item quantity and price (`parseDDMMYY`. `calculateReturnDate`, `calculateRentalDetails`).
4. **Invoice Creation:** Copies a Google Doc Template into the intended Google Drive Folder, then replaces placeholder strings `{{placeholder_string}}` with their respective values (`createDocumentCopy`, `fillDocumentTemplate`).

## Pricing & Defaults
Configured in `CONFIG`:
- **Blazer:** \$6
- **Pants / Skirt:** \$4
- **Tie:** \$2
- **Rental Duration:** 7 Days
- **Template:** template is under the repo as template.docx

## Setup
1. Open the Google Form you want to use, click **⋮ → Script editor**
2. Paste the code into `Code.gs`
3. Update `CONFIG` with your Google Docs template ID and destination Google Drive folder ID:
   ```javascript
   const CONFIG = {
     TEMPLATE_ID: "your-google-doc-template-id",
     FOLDER_ID: "your-destination-drive-folder-id",
     ...
   };
   ```
4. Ensure your Google Docs template includes these placeholders:
   - **Student info:** `{{Name}}`, `{{Class}}`, `{{Students_Phone_Number}}`
   - **Selections:** `{{Skirt_or_Pants}}`, `{{tie_choice}}`
   - **Quantities:** `{{qty_blazer}}`, `{{qty_pants_skirt}}`, `{{qty_tie}}`
   - **Unit costs:** `{{blazer_cost}}`, `{{pants_skirt_cost}}`, `{{tie_cost}}`
   - **Totals:** `{{blazer_total}}`, `{{pants_skirt_total}}`, `{{tie_total}}`, `{{total_amount_collected}}`
   - **Dates:** `{{return_by_date}}`
5. In Apps Script, go to **Triggers → Add Trigger** and set `generateBlazerSlip` to run **From form → On form submit**.
6. Grant Drive and Docs permissions when prompted.
