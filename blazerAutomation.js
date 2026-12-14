/**
 * Blazer Rental Form Generator
 * Generates rental forms from Google Form submissions
 */

// Configuration
const CONFIG = {
  TEMPLATE_ID: "[FOLDER_ID]",
  FOLDER_ID: "[TEMPLATE_ID]",
  COSTS: {
    BLAZER: 6,
    PANTS_SKIRT: 4,
    TIE: 2
  },
  RENTAL_DURATION_DAYS: 7
};

/**
 * Parses date string in DD/MM/YY format
 * @param {string} dateStr - Date string to parse
 * @returns {Date} Parsed date object
 * @throws {Error} If date format is invalid
 */
function parseDDMMYY(dateStr) {
  const s = String(dateStr).trim();

  // Handle YYYY-MM-DD from Google Forms Date questions
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (isoMatch) {
    const [, year, month, day] = isoMatch.map(Number);
    const date = new Date(year, month - 1, day);
    if (date.getDate() !== day || date.getMonth() !== month - 1) {
      throw new Error("Invalid date: `${dateStr}` does not exist");
    }
    return date;
  } throw new Error("Invalid Date Format: `${dateStr}`. Expected YYYY-MM-DD")
}
  
//   const match = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(String(dateStr).trim());
//   Logger.log(match)
//   if (!match) {
//     throw new Error('Invalid date format: `${dateStr}`. Expected DD/MM/YY');
//   }  
  
//   const [day, month, year] = match.slice(1).map(Number);
//   const fullYear = year < 100 ? 2000 + year: year;
//   const date = new Date(fullYear, month - 1, day);

//   if (date.getDate() !== day || date.getMonth() !== month - 1) {
//       throw new Error('Invalid date: `${dateStr}` does not exist');
//   }

//   return date;
// }

/**
 * Calculates return date based on event date
 * @param {Date} eventDate - The event date
 * @param {number} daysToAdd - Number of days to add
 * @returns {string} Formatted return date
 */
function calculateReturnDate(eventDate, daysToAdd) {
  const returnDate = new Date(eventDate);
  returnDate.setDate(returnDate.getDate() + daysToAdd);
  return Utilities.formatDate(returnDate, Session.getScriptTimeZone(), "dd/MM/yyyy");
}

/**
 * Extracts form data from event object
 * @param {Object} e - Event object from form submission
 * @returns {Object} Structured form data
 */
function extractFormData(e) {
    const a = {};
  e.response.getItemResponses().forEach(ir => {
    const r = ir.getResponse();
    a[ir.getItem().getTitle().trim()] = Array.isArray(r) ? r.join(', ') : String(r);
  });

  const get = title => {
    if (!(title in a)) Logger.log('Missing answer for: "' + title + '"');
    return a[title] || '';
  };
  return {
    name: get("Full Name") || 'NO_NAME',
    studentClass: get("Class") || 'NO_CLASS',
    phoneNumber: get("Contact Number") || 'NO_NUMBER',
    choice: get("Do you need the No.1 Uniform or the No.2 Uniform?") || 'NO_CHOICE',
    dateOfEvent: get("Date of Event") || '',
    reason: get("What event are you renting the No.1 Uniform for? (e.g Secondary School Awards Presentation)") || 'NO_REASON',
    eventNameAndTIC: get("What event are you renting the No.2 Uniform for? (e.g Secondary School Awards Presentation)") || 'NO_EVENTNAME_AND_TIC',
    pantsSkirtChoice: get("Will you be renting Blazer Pants or Skirt?") || 'NO_PANTS_SKIRT_CHOICE',
    tieChoice: get("Do you need a tie?") || 'NO_TIE_CHOICE'
  };
}
  
/**
 * Calculates rental items and costs based on choice
 * @param {string} choice - The rental package choice
 * @param {string} pantsSkirtChoice - Pants or skirt selection
 * @param {string} tieChoice - Tie selection
 * @returns {Object} Rental details with quantities and costs
 */
function calculateRentalDetails(choice, pantsSkirtChoice, tieChoice) {
  const isFullPackage = choice === 'No.1 (Blazer, Skirt/Trousers and Tie)';
  
  const quantities = {
    blazer: isFullPackage ? 1 : 0,
    pantsSkirt: isFullPackage ? 1 : 0,
    tie: tieChoice === "Yes" ? 1 : 0
  };
  
  const costs = {
    blazer: CONFIG.COSTS.BLAZER * quantities.blazer,
    pantsSkirt: CONFIG.COSTS.PANTS_SKIRT * quantities.pantsSkirt,
    tie: CONFIG.COSTS.TIE * quantities.tie
  };
  
  const total = costs.blazer + costs.pantsSkirt + costs.tie;
  
  return {
    quantities,
    costs,
    unitCosts: CONFIG.COSTS,
    total,
    pantsSkirt: isFullPackage ? pantsSkirtChoice : 'N/A',
    tieChoice: isFullPackage ? tieChoice : "Yes"
  };
}

/**
 * Creates a copy of the template document
 * @param {string} name - Student name for filename
 * @returns {GoogleAppsScript.Drive.File} The copied file
 */
function createDocumentCopy(name) {
  let templateFile;
  try {
    templateFile = DriveApp.getFileById(CONFIG.TEMPLATE_ID);
  } catch (err) {
    Logger.log('Template access error: ' + err.toString());
    throw new Error('Cannot access template file. Check TEMPLATE_ID and ensure the script has Editor access.');
  }
  
  let copyFile;
  try {
    const folder = DriveApp.getFolderById(CONFIG.FOLDER_ID);
    const timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd_HHmmss");
    const filename = `${name}_${timestamp}_Blazer_Rental_Form`;
    copyFile = templateFile.makeCopy(filename, folder);
  } catch (err) {
    Logger.log('Copy creation error: ' + err.toString());
    throw new Error('Cannot create document copy. Check FOLDER_ID and folder permissions.');
  }
  
  return copyFile;
}

/**
 * Replaces placeholders in the document with actual values
 * @param {GoogleAppsScript.Drive.File} file - The document file
 * @param {Object} data - Form data
 * @param {Object} rental - Rental details
 * @param {string} returnDate - Formatted return date
 */
function fillDocumentTemplate(file, data, rental, returnDate) {
  try {
    const doc = DocumentApp.openById(file.getId());
    const body = doc.getBody();
    
// Personal information
    body.replaceText("{{Name}}", data.name);
    body.replaceText("{{Class}}", data.studentClass);
    body.replaceText("{{Students_Phone_Number}}", data.phoneNumber);
    
    // Rental items
    body.replaceText("{{Skirt_or_Pants}}", rental.pantsSkirt);
    body.replaceText("{{tie_choice}}", rental.tieChoice);
    
    // Quantities
    body.replaceText("{{qty_blazer}}", rental.quantities.blazer.toString());
    body.replaceText("{{qty_pants_skirt}}", rental.quantities.pantsSkirt.toString());
    body.replaceText("{{qty_tie}}", rental.quantities.tie.toString());
    
    // Unit costs
    body.replaceText("{{blazer_cost}}", rental.unitCosts.BLAZER.toString());
    body.replaceText("{{pants_skirt_cost}}", rental.unitCosts.PANTS_SKIRT.toString());
    body.replaceText("{{tie_cost}}", rental.unitCosts.TIE.toString());
    
    // Totals
    body.replaceText("{{blazer_total}}", rental.costs.blazer.toString());
    body.replaceText("{{pants_skirt_total}}", rental.costs.pantsSkirt.toString());
    body.replaceText("{{tie_total}}", rental.costs.tie.toString());
    body.replaceText("{{total_amount_collected}}", rental.total.toString());
    
    //dates
    body.replaceText("{{return_by_date}}", returnDate)
    
    doc.saveAndClose();
    
    Logger.log(`Document successfully created: ${file.getName()}`);
  } catch (err) {
    Logger.log('Document editing error: ' + err.toString());
    throw new Error('Failed to edit document template. Check template placeholders.');
  }
}

function generateBlazerSlip(e) {
  try {
    Logger.log("Starting blazer slip generation...");
    Logger.log("Event data: " + JSON.stringify(e));
    
    // Extract form data
    const formData = extractFormData(e);
    
    // Parse and validate event date
    let eventDate, returnDate;
    try {
      eventDate = parseDDMMYY(formData.dateOfEvent);
      returnDate = calculateReturnDate(eventDate, CONFIG.RENTAL_DURATION_DAYS);
      Logger.log(`Event date: ${formData.dateOfEvent}, Return date: ${returnDate}`);
    } catch (err) {
      Logger.log('Date parsing failed: ' + err.toString());
      throw new Error(`Invalid event date: ${err.message}`);
    }
    
    // Calculate rental details
    const rentalDetails = calculateRentalDetails(
      formData.choice,
      formData.pantsSkirtChoice,
      formData.tieChoice
    );
    Logger.log(`Rental total: $${rentalDetails.total}`);
    
    // Create document
    const documentCopy = createDocumentCopy(formData.name);
    Logger.log("Document copy created");
    
    // Fill template
    fillDocumentTemplate(documentCopy, formData, rentalDetails, returnDate);
    
    Logger.log("Blazer slip generation completed successfully!");
    
  } catch (err) {
    Logger.log('ERROR in generateBlazerSlip: ' + err.toString());
    Logger.log('Stack trace: ' + err.stack);
    throw err; // Re-throw to ensure the error is visible
  }
}