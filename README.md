<div align="center">
  <h1>Easy Ticket Booking</h1>
  <p>This repository contains all of the automation script for Easy Ticket Bookings.</p>
  <h2>Sign In</h2>
  <p>
    <ui>Opens the site & navigates to login: Loads BASE_URL, checks that the page title contains "Easy Ticket Booking", clicks the Sign in link, and verifies the URL moves to /login.</ui>
    <ui>Fills & submits the form: Locates the form containing "Keep me signed in", enters the email (ETB_USER or fallback) and #password (ETB_PASSWORD or fallback), checks Keep me signed in, confirms it is checked, and clicks Sign in.</ui>
    <ui>Verifies login & captures state: Confirms the URL is no longer /login, waits for network activity to settle (networkidle), logs the resulting URL and page title to the console, saves a full-page screenshot (after-login.png), and pauses execution (page.pause()) to open the Playwright Inspector.</ui>
  </p>
    <h2>Counter Sale</h2>
  <p>
    <ui>Signs in & opens Counter Sale (beforeEach): Loads BASE_URL, checks the title, navigates to /login, fills the email (ETB_USER or fallback) and password (ETB_PASSWORD or fallback) in the form containing "Keep me signed in", checks Keep me signed in, submits the form, confirms redirect away from /login, clicks Counter Sale, and verifies /admin/counter.</ui>
    <ui>Opens a trip & selects a free seat: Clicks the first matching Sell link/button (/admin/counter/\d+), verifies form#seat-selection is visible with Complete sale disabled, picks the first available seat (aria-pressed="false"), captures its label and title, confirms aria-pressed="true", and verifies Complete sale becomes enabled.</ui>
    <ui>Selects route stops & fills passenger details: Chooses Kalanki Bus Park (#boarding) and Prithvi Chowk (#dropping), then populates the dynamically rendered passenger fields (name, age, gender, note, nationality, document_type, and document_number).</ui>
    <ui>Enters contact info, confirms payment & submits: Fills #contact_name, #contact_phone, and #contact_email, verifies collect_now is checked, adds an office note in #note, and clicks Complete sale.</ui>
    <ui>Verifies confirmation, receipt & post-sale links: Checks for "Sold. Give the passenger their reference.", asserts main .receipt displays the EASY- reference code, selected seat label, stops, passenger name, phone, and NPR 1,200.00 fare, and confirms Print receipt, Sell another, and Open booking links are visible.</ui>
  </p>
</div>