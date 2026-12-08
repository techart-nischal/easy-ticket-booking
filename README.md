<div align="center">
  <h1>Easy Ticket Booking</h1>
  <p>Playwright end-to-end automation suite for authentication and counter ticket booking workflows.</p>
</div>

<hr />

<h2>Test Suites</h2>

<details open>
  <summary><strong>1. Sign In</strong> - Authentication, session check, and state capture  (<code>sign-in.spec.js</code>) </summary>
  <br />
  <ul>
    <li>
      <strong>Opens the site &amp; navigates to login:</strong> Loads <code>BASE_URL</code>, checks that the page title contains <code>"Easy Ticket Booking"</code>, clicks the <strong>Sign in</strong> link, and verifies the URL moves to <code>/login</code>.
    </li>
    <li>
      <strong>Fills &amp; submits the form:</strong> Locates the form containing <code>"Keep me signed in"</code>, enters the email (<code>ETB_USER</code> or fallback) and <code>#password</code> (<code>ETB_PASSWORD</code> or fallback), checks <strong>Keep me signed in</strong>, confirms it is checked, and clicks <strong>Sign in</strong>.
    </li>
    <li>
      <strong>Verifies login &amp; captures state:</strong> Confirms the URL is no longer <code>/login</code>, waits for network activity to settle (<code>networkidle</code>), logs the resulting URL and page title to the console, saves a full-page screenshot (<code>after-login.png</code>), and pauses execution (<code>page.pause()</code>) to open the Playwright Inspector.
    </li>
  </ul>
</details>

<br />

<details open>
  <summary><strong>2. Counter Sale</strong> - Trip selection, seat lock, passenger entry, and receipt check  (<code>counter-sale.spec.js</code>) </summary>
  <br />
  <ul>
    <li>
      <strong>Signs in &amp; opens Counter Sale (<code>beforeEach</code>):</strong> Loads <code>BASE_URL</code>, checks the title, navigates to <code>/login</code>, fills the email (<code>ETB_USER</code> or fallback) and password (<code>ETB_PASSWORD</code> or fallback) in the form containing <code>"Keep me signed in"</code>, checks <strong>Keep me signed in</strong>, submits the form, confirms redirect away from <code>/login</code>, clicks <strong>Counter Sale</strong>, and verifies <code>/admin/counter</code>.
    </li>
    <li>
      <strong>Opens a trip &amp; selects a free seat:</strong> Clicks the first matching <strong>Sell</strong> link/button (<code>/admin/counter/\d+</code>), verifies <code>form#seat-selection</code> is visible with <strong>Complete sale</strong> disabled, picks the first available seat (<code>aria-pressed="false"</code>), captures its label and title, confirms <code>aria-pressed="true"</code>, and verifies <strong>Complete sale</strong> becomes enabled.
    </li>
    <li>
      <strong>Selects route stops &amp; fills passenger details:</strong> Chooses <strong>Kalanki Bus Park</strong> (<code>#boarding</code>) and <strong>Prithvi Chowk</strong> (<code>#dropping</code>), then populates the dynamically rendered passenger fields (<code>name</code>, <code>age</code>, <code>gender</code>, <code>note</code>, <code>nationality</code>, <code>document_type</code>, and <code>document_number</code>).
    </li>
    <li>
      <strong>Enters contact info, confirms payment &amp; submits:</strong> Fills <code>#contact_name</code>, <code>#contact_phone</code>, and <code>#contact_email</code>, verifies <code>collect_now</code> is checked, adds an office note in <code>#note</code>, and clicks <strong>Complete sale</strong>.
    </li>
    <li>
      <strong>Verifies confirmation, receipt &amp; post-sale links:</strong> Checks for <code>"Sold. Give the passenger their reference."</code>, asserts <code>main .receipt</code> displays the <code>EASY-</code> reference code, selected seat label, stops, passenger name, phone, and <strong>NPR 1,200.00</strong> fare, and confirms <strong>Print receipt</strong>, <strong>Sell another</strong>, and <strong>Open booking</strong> links are visible.
    </li>
  </ul>
</details>

<details open>
  <summary><strong>3. Book Ticket with eSewa</strong> - Route search, seat selection, checkout, and eSewa payment (<code>book-ticket-esewa.spec.js</code>)</summary>
  <br />
  <ul>
    <li>
      <strong>Opens Routes &amp; finds a bookable route:</strong> Loads <code>BASE_URL</code>, checks the title, clicks <strong>Routes</strong> in the navbar, and reads every route card under <code>#routes</code>. Opens each route's search page in turn and uses the first one that shows a <strong>Select seats</strong> button, skipping routes whose departures for the day have already left.
    </li>
    <li>
      <strong>Selects the first available seat:</strong> Clicks <strong>Select seats</strong>, confirms <strong>Continue to Passenger Details</strong> is disabled, then walks the seat buttons (<code>button[aria-pressed]</code>) from top to bottom. Disabled (booked or held) seats are skipped; the first free seat is clicked and must switch to <code>aria-pressed="true"</code>, otherwise the next seat is tried.
    </li>
    <li>
      <strong>Fills the checkout page:</strong> Continues to <code>/checkout/EASY-xx-xxxxx</code> and captures the booking reference. Picks the boarding and dropping points, fills the passenger card (<code>name</code>, <code>age</code>, <code>gender</code>, <code>nationality</code>, <code>document_type</code>, <code>document_number</code>), uploads a document image with <code>setInputFiles</code> (a 1×1 PNG built in memory, so no sample file is needed), and fills <code>#contact_name</code>, <code>#contact_phone</code>, and <code>#contact_email</code>.
    </li>
    <li>
      <strong>Starts the eSewa payment:</strong> Checks the <strong>eSewa</strong> radio under "How would you like to pay?" and clicks <strong>Pay NPR …</strong> (selected by name, because the coupon <strong>Apply</strong> button is also a submit button). If the browser does not reach eSewa, the test fails with a list of invalid form fields and any error messages on the page.
    </li>
    <li>
      <strong>Logs in to eSewa:</strong> On <code>rc-epay.esewa.com.np/auth</code>, fills the eSewa ID and password, ticks the reCAPTCHA, and clicks <strong>Login</strong>. If a login fails, it retries with the next test ID (<code>9711111111</code>, <code>9711111112</code>, <code>9711111113</code>). If reCAPTCHA shows a picture puzzle, it waits up to 90 seconds for it to be solved by hand.
    </li>
    <li>
      <strong>Verifies &amp; pays:</strong> Enters the verification token on <code>/auth/verification</code> and clicks <strong>Verify</strong>, then <strong>Continue</strong> and <strong>Pay via eSewa</strong> on the payment summary.
    </li>
    <li>
      <strong>Checks the result:</strong> Waits for the redirect back to <code>/payment/&lt;transaction id&gt;/return?data=…</code>, decodes the base64 <code>data</code> parameter, asserts <code>status</code> is <code>COMPLETE</code>, saves a screenshot (<code>test-results/after-esewa-payment.png</code>), and logs the amount and eSewa transaction code.
    </li>
  </ul>
</details>

<hr />

<h2>Environment Variables</h2>

<table width="100%">
  <thead>
    <tr>
      <th align="left">Variable</th>
      <th align="left">Purpose</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>BASE_URL</code></td>
      <td>Target base URL for Easy Ticket Booking</td>
    </tr>
    <tr>
      <td><code>ETB_USER</code></td>
      <td>Sign-in email address (uses fallback if unset)</td>
    </tr>
    <tr>
      <td><code>ETB_PASSWORD</code></td>
      <td>Sign-in password (uses fallback if unset)</td>
    </tr>
    <tr>
      <td><code>ESEWA_ID</code></td>
      <td>eSewa test ID (if unset, tries <code>9711111111</code>, <code>9711111112</code>, <code>9711111113</code> in turn)</td>
    </tr>
    <tr>
      <td><code>ESEWA_PASSWORD</code></td>
      <td>eSewa test password (uses fallback if unset)</td>
    </tr>
    <tr>
      <td><code>ESEWA_TOKEN</code></td>
      <td>eSewa verification token (uses fallback if unset)</td>
    </tr>
  </tbody>
</table>

<div align="center">
  <p><sub>Playwright End-to-End Automation • Easy Ticket Booking</sub></p>
</div>
