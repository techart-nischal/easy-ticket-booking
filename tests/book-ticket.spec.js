// @ts-check
import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'https://easyticketbooking.techarttrekkies.com.np/';

// Picks the first real option in a <select> (skips the "Choose..." placeholder).
async function selectFirstRealOption(select) {
  const value = await select
    .locator('option:not([value=""]):not([disabled])')
    .first()
    .getAttribute('value');
  if (value) await select.selectOption(value);
}

test('passenger can book a ticket from the Routes section', async ({ page }) => {
  // Open the home page and click "Routes" in the navbar
  await page.goto(BASE_URL);
  await expect(page).toHaveTitle(/Easy Ticket Booking/);

  await page.locator('header').getByRole('link', { name: /^routes$/i }).click();
  await expect(page).toHaveURL(/#routes/);

  // Read every route card's name and link before leaving the home page
  const routeCards = page.locator('#routes li a');
  await expect(routeCards.first()).toBeVisible();

  const routes = [];
  for (const card of await routeCards.all()) {
    routes.push({
      name: (await card.locator('span.font-semibold').innerText()).trim(),
      url: await card.getAttribute('href'),
    });
  }

  // Try each route until one has a departure we can still book.
  // A route can link to today's date, and once today's buses have left
  // there is no "Select seats" button to click.
  const selectSeats = page.getByRole('link', { name: /select seats?/i })
    .or(page.getByRole('button', { name: /select seats?/i }))
    .first();

  let routeName = null;
  for (const route of routes) {
    await page.goto(route.url);
    await expect(page).toHaveURL(/\/search\?/);

    const bookable = await selectSeats
      .waitFor({ state: 'visible', timeout: 5_000 })
      .then(() => true)
      .catch(() => false);

    if (bookable) {
      routeName = route.name;
      break;
    }
    console.log(`Route ${route.name} has no bookable departures, trying the next one`);
  }

  if (!routeName) {
    throw new Error(`None of the ${routes.length} routes has a bookable departure`);
  }
  console.log('Route:', routeName);

  // Click "Select seats" on the first departure in the results
  await selectSeats.click();

  // "Continue to Passenger Details" should stay disabled until a seat is picked
  const continueButton = page.getByRole('button', { name: /continue to passenger details/i });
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
    const label = (await seat.locator('span').first().innerText()).trim();

    // Booked or held seats are disabled, so skip them
    if (await seat.isDisabled()) {
      console.log(`Seat ${label} is unavailable, trying the next one`);
      continue;
    }

    await seat.click();

    // Check that the click actually selected it. The hold can fail if
    // someone else grabbed the seat a moment earlier.
    try {
      await expect(seat).toHaveAttribute('aria-pressed', 'true', { timeout: 3_000 });
      chosenSeat = label;
      break;
    } catch {
      console.log(`Seat ${label} could not be selected, trying the next one`);
    }
  }

  if (!chosenSeat) {
    throw new Error(`No available seat out of ${totalSeats}`);
  }
  console.log('Selected seat:', chosenSeat);

  // Continue to passenger details
  await expect(continueButton).toBeEnabled();
  await continueButton.click();

  // Boarding and dropping points, if this page has them
  for (const id of ['#boarding', '#dropping']) {
    const select = page.locator(id);
    if (await select.count()) await selectFirstRealOption(select);
  }

  // Passenger card (same field names as the counter sale form)
  const passengerName = page.locator('input[name^="passengers["][name$="[name]"]').first();
  await expect(
    passengerName,
    `Passenger form did not open. Seat ${chosenSeat} was probably taken by another test running at the same time`
  ).toBeVisible({ timeout: 10_000 });
  await passengerName.fill('Nischal Shrestha');
  await page.locator('input[name^="passengers["][name$="[age]"]').first().fill('26');
  await page.locator('select[name^="passengers["][name$="[gender]"]').first().selectOption('male');
  await page.locator('select[name^="passengers["][name$="[nationality]"]').first().selectOption('NP');
  await page.locator('select[name^="passengers["][name$="[document_type]"]').first().selectOption('Citizenship');
  await page.locator('input[name^="passengers["][name$="[document_number]"]').first().fill('12-34-56-7890');

  // Contact details
  await page.locator('#contact_name').fill('Nischal Shrestha');
  await page.locator('#contact_phone').fill('9861741852');
  await page.locator('#contact_email').fill('passenger@example.test');

  // Terms checkbox, if there is one
  const terms = page.getByRole('checkbox', { name: /terms|agree/i });
  if (await terms.count()) await terms.check();

  await page.screenshot({ path: 'test-results/passenger-details-filled.png', fullPage: true });

  // Book the ticket
  await page.getByRole('button', { name: /book|confirm|pay/i }).first().click();

  // A successful booking lands on /checkout/<booking reference>, e.g. /checkout/EASY-26-00103
  await expect(page).toHaveURL(/\/checkout\/EASY-\d{2}-\d+$/, { timeout: 30_000 });

  console.log(`Booked seat ${chosenSeat} on ${routeName}. Ended at ${page.url()}`);
});