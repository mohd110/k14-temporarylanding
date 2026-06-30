/* -------------------------------------------------------------
 * BookMyTabarruk - Core Logic & Interactions
 * Handles form validation, date restrictions, and submit overlay
 * ------------------------------------------------------------- */

// ⚙️ CONFIGURE: Paste your Google Apps Script Web App URL here after setup
// Follow the instructions in google_sheets_setup.md to get this URL
const GOOGLE_SHEETS_URL = 'https://script.google.com/macros/s/AKfycbyimOhlVFuLa6W1TwDhfYLCuV7iVxcfQzOiiFDl3DsQuPXTNkuiAVAaB8W97qWdHyxY/exec';

// Fallback to local Express API if Google Sheets URL is not yet configured
const USE_LOCAL_SERVER = GOOGLE_SHEETS_URL === 'YOUR_GOOGLE_APPS_SCRIPT_URL_HERE';


document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('orderForm');
  const fullName = document.getElementById('fullName');
  const mobileNumber = document.getElementById('mobileNumber');
  const dateOfMajlis = document.getElementById('dateOfMajlis');
  const orderNotes = document.getElementById('orderNotes');
  
  const nameError = document.getElementById('nameError');
  const phoneError = document.getElementById('phoneError');
  const dateError = document.getElementById('dateError');
  
  const successOverlay = document.getElementById('successOverlay');
  const closeSuccessBtn = document.getElementById('closeSuccessBtn');
  const submitBtn = document.getElementById('submitBtn');

  // Set minimum date of Majlis to today's date
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  const formattedToday = `${yyyy}-${mm}-${dd}`;
  dateOfMajlis.min = formattedToday;

  // Validation functions
  const validateName = () => {
    const val = fullName.value.trim();
    if (!val) {
      fullName.closest('.input-group').classList.add('invalid');
      nameError.textContent = 'Please enter your name';
      return false;
    }
    fullName.closest('.input-group').classList.remove('invalid');
    return true;
  };

  const validatePhone = () => {
    const val = mobileNumber.value.trim();
    const phoneRegex = /^[0-9]{10}$/;
    if (!val) {
      mobileNumber.closest('.input-group').classList.add('invalid');
      phoneError.textContent = 'Please enter a mobile number';
      return false;
    }
    if (!phoneRegex.test(val)) {
      mobileNumber.closest('.input-group').classList.add('invalid');
      phoneError.textContent = 'Please enter a valid 10-digit mobile number';
      return false;
    }
    mobileNumber.closest('.input-group').classList.remove('invalid');
    return true;
  };

  const validateDate = () => {
    const val = dateOfMajlis.value;
    if (!val) {
      dateOfMajlis.closest('.input-group').classList.add('invalid');
      dateError.textContent = 'Please select a date';
      return false;
    }
    const selectedDate = new Date(val);
    // Reset hours to compare dates only
    selectedDate.setHours(0, 0, 0, 0);
    const checkDate = new Date();
    checkDate.setHours(0, 0, 0, 0);

    if (selectedDate < checkDate) {
      dateOfMajlis.closest('.input-group').classList.add('invalid');
      dateError.textContent = 'Date cannot be in the past';
      return false;
    }
    dateOfMajlis.closest('.input-group').classList.remove('invalid');
    return true;
  };

  // Input listeners to clear error dynamically
  fullName.addEventListener('input', validateName);
  mobileNumber.addEventListener('input', validatePhone);
  dateOfMajlis.addEventListener('change', validateDate);

  // Form submission
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const isNameValid = validateName();
    const isPhoneValid = validatePhone();
    const isDateValid = validateDate();

    if (isNameValid && isPhoneValid && isDateValid) {
      // Disable button during submit
      submitBtn.disabled = true;
      const originalText = submitBtn.querySelector('.btn-text').textContent;
      submitBtn.querySelector('.btn-text').textContent = 'PROCESSING...';

      // Generate Reference ID on client for Vercel compatibility
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, '0');
      const MM = String(now.getMonth() + 1).padStart(2, '0');
      const YY = String(now.getFullYear()).slice(-2);
      const randNum = Math.floor(Math.random() * 9000) + 1000;
      const refId = `ORD-k14-${dd}${MM}${YY}-${randNum}`;

      const data = {
        referenceId: refId,
        fullName: fullName.value.trim(),
        mobileNumber: mobileNumber.value.trim(),
        dateOfMajlis: dateOfMajlis.value,
        orderNotes: orderNotes.value.trim(),
        timestamp: now.toISOString()
      };

      let submitPromise;

      if (USE_LOCAL_SERVER) {
        // ── Local development: POST to Express server ──
        submitPromise = fetch('/api/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        }).then(res => {
          if (!res.ok) throw new Error('Server error');
          return res.json();
        });
      } else {
        // ── Production (Vercel): POST to Google Sheets via Apps Script ──
        // Must use URLSearchParams (form-encoded) with no-cors.
        // JSON + no-cors blocks the Content-Type header, leaving e.postData empty.
        const formData = new URLSearchParams();
        formData.append('referenceId', data.referenceId);
        formData.append('fullName', data.fullName);
        formData.append('mobileNumber', data.mobileNumber);
        formData.append('dateOfMajlis', data.dateOfMajlis);
        formData.append('orderNotes', data.orderNotes);
        formData.append('timestamp', data.timestamp);

        submitPromise = fetch(GOOGLE_SHEETS_URL, {
          method: 'POST',
          mode: 'no-cors',
          body: formData
        }).then(() => ({ success: true, referenceId: refId }));
      }

      submitPromise
        .then(() => {
          // Redirect to success page with Reference ID
          window.location.href = `success.html?ref=${refId}`;
        })
        .catch(err => {
          console.error('Error submitting form:', err);
          alert('Something went wrong. Please check your network and try again.');
        })
        .finally(() => {
          submitBtn.disabled = false;
          submitBtn.querySelector('.btn-text').textContent = originalText;
        });
    }
  });

  // Close success modal
  closeSuccessBtn.addEventListener('click', () => {
    successOverlay.classList.remove('show');
    form.reset();
  });

  // Soft visual feedback when clicking quick badges
  const badgeItems = document.querySelectorAll('.badge-item');
  badgeItems.forEach(badge => {
    badge.addEventListener('click', () => {
      // Simulate selecting a section in order notes
      const category = badge.querySelector('.badge-label').textContent;
      orderNotes.value = `Regarding ${category[0] + category.slice(1).toLowerCase()}: \n`;
      orderNotes.focus();
      // Scroll to textarea smoothly
      orderNotes.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });
});
