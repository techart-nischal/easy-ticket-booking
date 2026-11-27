<div align="center">
  <h1>Easy Ticket Booking</h1>
  <p>Playwright end-to-end automation suite for authentication and counter ticket booking workflows.</p>
  <p>
    <a href="https://playwright.dev/">
      <img src="https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white" alt="Playwright" />
    </a>
    <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript">
      <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
    </a>
    <img src="https://img.shields.io/badge/Suite-Active-brightgreen?style=for-the-badge" alt="Suite Status" />
  </p>
</div>

<hr />

<h2>Test Suites</h2>

<details open>
  <summary><strong>1. Sign In</strong> — Authentication, session check, and state capture</summary>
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
  <summary><strong>2. Counter Sale</strong> — Trip selection, seat lock, passenger entry, and receipt check</summary>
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
  </tbody>
</table>

<div align="center">
  <p><sub>Playwright End-to-End Automation • Easy Ticket Booking</sub></p>
</div>