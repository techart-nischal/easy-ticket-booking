// @ts-check
import { test, expect } from "@playwright/test";

const BASE_URL =
  process.env.BASE_URL || "https://easyticketbooking.techarttrekkies.com.np/";

// eSewa test account. Set these as environment variables instead of
// writing them in the file, so they don't end up in git.
// The fallbacks are the shared eSewa test accounts. If logging in with one
// ID fails, the test tries the next.
const ESEWA_IDS = process.env.ESEWA_ID
  ? [process.env.ESEWA_ID]
  : ["9711111111", "9711111112", "9711111113"];
const ESEWA_PASSWORD = process.env.ESEWA_PASSWORD || "Test@123";
const ESEWA_TOKEN = process.env.ESEWA_TOKEN || "123456";

// Picks the first real option in a <select> (skips the "Choose..." placeholder).
async function selectFirstRealOption(select) {
  const value = await select
    .locator('option:not([value=""]):not([disabled])')
    .first()
    .getAttribute("value");
  if (value) await select.selectOption(value);
}

test("passenger can book a ticket from the Routes section and pay with eSewa", async ({
  page,
}) => {
  // Booking plus an eSewa payment takes longer than the default 30 seconds
  // (extra time in case the reCAPTCHA needs solving by hand)
  test.setTimeout(240_000);

  // Open the home page and click "Routes" in the navbar
  await page.goto(BASE_URL);
  await expect(page).toHaveTitle(/Easy Ticket Booking/);

  await page
    .locator("header")
    .getByRole("link", { name: /^routes$/i })
    .click();
  await expect(page).toHaveURL(/#routes/);

  // Read every route card's name and link before leaving the home page
  const routeCards = page.locator("#routes li a");
  await expect(routeCards.first()).toBeVisible();

  const routes = [];
  for (const card of await routeCards.all()) {
    routes.push({
      name: (await card.locator("span.font-semibold").innerText()).trim(),
      url: await card.getAttribute("href"),
    });
  }

  // Try each route until one has a departure we can still book.
  // A route can link to today's date, and once today's buses have left
  // there is no "Select seats" button to click.
  const selectSeats = page
    .getByRole("link", { name: /select seats?/i })
    .or(page.getByRole("button", { name: /select seats?/i }))
    .first();

  let routeName = null;
  for (const route of routes) {
    await page.goto(route.url);
    await expect(page).toHaveURL(/\/search\?/);

    const bookable = await selectSeats
      .waitFor({ state: "visible", timeout: 5_000 })
      .then(() => true)
      .catch(() => false);

    if (bookable) {
      routeName = route.name;
      break;
    }
    console.log(
      `Route ${route.name} has no bookable departures, trying the next one`,
    );
  }

  if (!routeName) {
    throw new Error(
      `None of the ${routes.length} routes has a bookable departure`,
    );
  }
  console.log("Route:", routeName);

  // Click "Select seats" on the first departure in the results
  await selectSeats.click();

  // "Continue to Passenger Details" should stay disabled until a seat is picked
  const continueButton = page.getByRole("button", {
    name: /continue to passenger details/i,
  });
  await expect(continueButton).toBeDisabled();

  // Seat buttons are toggle buttons (aria-pressed), the same as on the counter sale page.
  // They are in the DOM from top to bottom, so we walk them in order.
  const seats = page.locator('button[type="button"][aria-pressed]');
  await expect(seats.first()).toBeVisible();

  const totalSeats = await seats.count();
  let chosenSeat = null;

  for (let i = 0; i < totalSeats; i++) {
    const seat = seats.nth(i);
    // The first <span> holds just the seat number ("A1"); the rest of the
    // button text is the seat type and fare.
    const label = (await seat.locator("span").first().innerText()).trim();

    // Booked or held seats are disabled, so skip them
    if (await seat.isDisabled()) {
      console.log(`Seat ${label} is unavailable, trying the next one`);
      continue;
    }

    await seat.click();

    // Check that the click actually selected it. The hold can fail if
    // someone else grabbed the seat a moment earlier.
    try {
      await expect(seat).toHaveAttribute("aria-pressed", "true", {
        timeout: 3_000,
      });
      chosenSeat = label;
      break;
    } catch {
      console.log(`Seat ${label} could not be selected, trying the next one`);
    }
  }

  if (!chosenSeat) {
    throw new Error(`No available seat out of ${totalSeats}`);
  }
  console.log("Selected seat:", chosenSeat);

  // Continue to passenger details
  await expect(continueButton).toBeEnabled();
  await continueButton.click();

  // Boarding and dropping points, if this page has them
  for (const id of ["#boarding", "#dropping"]) {
    const select = page.locator(id);
    if (await select.count()) await selectFirstRealOption(select);
  }

  // Passenger card (same field names as the counter sale form)
  const passengerName = page
    .locator('input[name^="passengers["][name$="[name]"]')
    .first();
  await expect(
    passengerName,
    `Passenger form did not open. Seat ${chosenSeat} was probably taken by another test running at the same time`,
  ).toBeVisible({ timeout: 10_000 });
  await passengerName.fill("Nischal Shrestha");
  await page
    .locator('input[name^="passengers["][name$="[age]"]')
    .first()
    .fill("26");
  await page
    .locator('select[name^="passengers["][name$="[gender]"]')
    .first()
    .selectOption("male");
  await page
    .locator('select[name^="passengers["][name$="[nationality]"]')
    .first()
    .selectOption("NP");
  await page
    .locator('select[name^="passengers["][name$="[document_type]"]')
    .first()
    .selectOption("Citizenship");
  await page
    .locator('input[name^="passengers["][name$="[document_number]"]')
    .first()
    .fill("12-34-56-7890");

  // Upload a copy of the document (required). We send a tiny 1x1 PNG image
  // built in memory, so no sample file is needed in the project.
  const documentUpload = page
    .getByRole("group", { name: /passenger in seat/i })
    .locator('input[type="file"]')
    .first();
  await documentUpload.setInputFiles({
    name: "citizenship.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    ),
  });

  // Contact details
  await page.locator("#contact_name").fill("Nischal Shrestha");
  await page.locator("#contact_phone").fill("9861741852");
  await page.locator("#contact_email").fill("passenger@example.test");

  // Terms checkbox, if there is one
  const terms = page.getByRole("checkbox", { name: /terms|agree/i });
  if (await terms.count()) await terms.check();

  // The passenger details page IS the checkout page: /checkout/<booking reference>
  await expect(page).toHaveURL(/\/checkout\/EASY-\d{2}-\d+$/);
  const reference = page.url().match(/EASY-\d{2}-\d+/)[0];
  console.log(
    `Holding seat ${chosenSeat} on ${routeName}. Reference: ${reference}`,
  );

  // ---------------------------------------------------------------------------
  // Pay with eSewa (test environment). Steps follow the Jam recording.
  // ---------------------------------------------------------------------------

  // "How would you like to pay?": pick eSewa
  const esewaRadio = page.getByRole("radio", { name: "eSewa" });
  await esewaRadio.check();
  await expect(esewaRadio).toBeChecked();

  await page.screenshot({
    path: "test-results/checkout-filled.png",
    fullPage: true,
  });

  // The page has two submit buttons (coupon "Apply" and "Pay NPR ..."), so pick Pay by name
  await page.getByRole("button", { name: /^pay npr/i }).click();

  // Our site posts to /checkout/<ref>/pay, which forwards to eSewa's test login page.
  // If we never get there, report WHY: the browser blocks a submit when a
  // required field is empty or invalid, without any message in the page.
  const reachedEsewa = await page
    .waitForURL(/rc-epay\.esewa\.com\.np/, { timeout: 30_000 })
    .then(() => true)
    .catch(() => false);

  if (!reachedEsewa) {
    const problems = await page.evaluate(() => ({
      invalidFields: [
        ...document.querySelectorAll(
          "input:invalid, select:invalid, textarea:invalid",
        ),
      ].map((el) => `${el.name || el.id || el.type} (${el.validationMessage})`),
      messages: [
        ...document.querySelectorAll(
          '[role="alert"], .invalid-feedback, .text-danger, [class*="text-red"]',
        ),
      ]
        .map((el) => el.innerText.trim())
        .filter(Boolean),
    }));
    throw new Error(
      `"Pay" did not open eSewa. Still on ${page.url()}\n` +
        `Invalid fields: ${problems.invalidFields.join("; ") || "none"}\n` +
        `Messages on page: ${problems.messages.join(" | ") || "none"}`,
    );
  }
  await expect(page).toHaveURL(/rc-epay\.esewa\.com\.np\/auth/, {
    timeout: 30_000,
  });

  // ---- eSewa page 1: login (eSewa ID + password + reCAPTCHA) ----
  const idInput = page.locator('input[type="text"]').first();
  const passwordInput = page.locator('input[type="password"]');
  const loginButton = page.getByRole("button", { name: /^login$/i });

  let loggedInAs = null;
  for (const esewaId of ESEWA_IDS) {
    await idInput.fill(esewaId);
    await passwordInput.fill(ESEWA_PASSWORD);
    await tickRecaptcha(page);
    await loginButton.click();

    // A good login moves on to /auth/verification.
    // A bad one stays on /auth and shows "Invalid eSewa ID or password".
    const loggedIn = await page
      .waitForURL(/\/auth\/verification/, { timeout: 15_000 })
      .then(() => true)
      .catch(() => false);

    if (loggedIn) {
      loggedInAs = esewaId;
      break;
    }
    console.log(`eSewa login failed for ${esewaId}, trying the next ID`);
  }

  if (!loggedInAs) {
    throw new Error(
      `Could not log in to eSewa with any of: ${ESEWA_IDS.join(", ")}`,
    );
  }
  console.log("Logged in to eSewa as", loggedInAs);

  // ---- eSewa page 2: verification token ----
  const tokenInput = page.locator('input[type="text"]').first();
  await expect(tokenInput).toBeVisible();
  await tokenInput.fill(ESEWA_TOKEN);
  await page.getByRole("button", { name: /^verify$/i }).click();

  // ---- eSewa page 3: payment summary ----
  await expect(page).toHaveURL(/rc-epay\.esewa\.com\.np\/epay/, {
    timeout: 30_000,
  });
  await page.getByRole("button", { name: /^continue$/i }).click();
  await page.getByRole("button", { name: /pay via esewa/i }).click();

  // ---- Back on our site ----
  // eSewa redirects to /payment/<transaction id>/return?data=<base64 JSON>
  await expect(page).toHaveURL(/\/payment\/[0-9a-f-]+\/return\?data=/, {
    timeout: 60_000,
  });

  // The "data" parameter is base64-encoded JSON from eSewa. Decode it and
  // check that eSewa reported the payment as COMPLETE.
  const data = new URL(page.url()).searchParams.get("data");
  const esewaResult = JSON.parse(Buffer.from(data, "base64").toString("utf8"));
  console.log("eSewa result:", esewaResult);
  expect(esewaResult.status).toBe("COMPLETE");

  await page.screenshot({
    path: "test-results/after-esewa-payment.png",
    fullPage: true,
  });
  console.log(
    `Paid NPR ${esewaResult.total_amount} for ${reference}. eSewa code: ${esewaResult.transaction_code}`,
  );
});

// eSewa's login page has a Google reCAPTCHA. We tick the box; if Google then
// shows a picture puzzle, a person has to solve it (run with --headed).
// Tests should never try to get around a CAPTCHA.
async function tickRecaptcha(page) {
  const captcha = page.frameLocator('iframe[title="reCAPTCHA"]');
  const checkbox = captcha.locator("#recaptcha-anchor");

  if ((await checkbox.getAttribute("aria-checked")) === "true") return;

  await checkbox.click();
  try {
    await expect(checkbox).toHaveAttribute("aria-checked", "true", {
      timeout: 5_000,
    });
  } catch {
    console.log(
      "reCAPTCHA wants a picture puzzle. Solve it in the browser window (you have 90 seconds)...",
    );
    await expect(checkbox).toHaveAttribute("aria-checked", "true", {
      timeout: 90_000,
    });
  }
}
