// @ts-check
import { test, expect } from '@playwright/test';

const BASE_URL = 'https://easyticketbooking.techarttrekkies.com.np/'; //Sets the root URL of the target application
const USERNAME = process.env.ETB_USER || 'company@example.test';
const PASSWORD = process.env.ETB_PASSWORD || 'asdfgh137';

//Sign In & Open Counter Sale
test.describe('Counter Sale', () => {
  test.beforeEach(async ({ page }) => {  
    await page.goto(BASE_URL);
    await expect(page).toHaveTitle(/Easy Ticket Booking/);

    await page.getByRole('link', { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/login/);

    //Locates the <form> element that contains the "Keep me signed in" text to scope subsequent queries.
    const signInForm = page.locator('form', {
      has: page.getByText('Keep me signed in'),
    });

    await signInForm.getByLabel(/email address/i).fill(USERNAME);
    await signInForm.getByRole('textbox', { name: /^password$/i }).fill(PASSWORD);
    await signInForm.getByLabel('Keep me signed in').check();
    await expect(signInForm.getByLabel('Keep me signed in')).toBeChecked();
    await signInForm.getByRole('button', { name: /^sign in$/i }).click();

    await expect(page).not.toHaveURL(/\/login/);

    await page.getByRole('link', { name: /counter sale/i }).click();
    await expect(page).toHaveURL(/\/admin\/counter/);
    await expect(page).toHaveTitle(/Counter sale/i);
  });

  //Booking & Verification - Opening a Trip & Seat Selection Form
  test('can sell a ticket from counter sale', async ({ page }) => {
    //Finds the first link pointing to /admin/counter/... or button containing "sell" (case-insensitive).
    const sellAction = page.locator('a[href*="/admin/counter/"], button', {
      hasText: /sell/i,
    }).first();

    //Opens the seat selection view for that trip/schedule.
    await sellAction.click();
    await expect(page).toHaveURL(/\/admin\/counter\/\d+/);

    //locates the seat selection form and verifies its visibility.
    const seatForm = page.locator('form#seat-selection');
    await expect(seatForm).toBeVisible();

    // Verifies that the "Complete Sale" button is initially disabled.
    const submitButton = seatForm.getByRole('button', { name: /^complete sale$/i });
    await expect(submitButton).toBeDisabled();

    //Picking a Free Seat

    //Selects the first non-disabled toggle button (aria-pressed="false") representing an available seat.
    const freeSeat = seatForm.locator('button[type="button"][aria-pressed="false"]:not([disabled])').first();

    //Reads and trims the visible seat text (such as "A1" or "12") from the first <span> inside the seat button.
    const seatLabel = (await freeSeat.locator('span').first().innerText()).trim();

    //Reads the title attribute of the seat button (used later to re-locate it by title).
    const seatTitle = await freeSeat.getAttribute('title');

    //Throws an error if the selected free seat does not have a title attribute.
    if (!seatTitle) {
      throw new Error('Selected free seat did not have a title');
    }

    //Clicks the available seat to select it.
    await freeSeat.click();

    //Confirms the seat button switched to aria-pressed="true".
    await expect(seatForm.getByTitle(seatTitle, { exact: true })).toHaveAttribute('aria-pressed', 'true');

    //Verifies that selecting a seat enables the "Complete sale" button.
    await expect(submitButton).toBeEnabled();

    //Select required boarding and dropping stops
    await seatForm.locator('#boarding').selectOption({ label: 'Kalanki Bus Park' });
    await seatForm.locator('#dropping').selectOption({ label: 'Prithvi Chowk' });

    //Fill the dynamically rendered passenger card for the selected seat
    const passengerNameInput = seatForm.locator('input[name^="passengers["][name$="[name]"]').first();
    await expect(passengerNameInput).toBeVisible();
    await passengerNameInput.fill('Nischal Shrestha');
    await seatForm.locator('input[name^="passengers["][name$="[age]"]').first().fill('26');
    await seatForm.locator('select[name^="passengers["][name$="[gender]"]').first().selectOption('male');
    await seatForm.locator('input[name^="passengers["][name$="[note]"]').first().fill('Window seat');
    await seatForm.locator('select[name^="passengers["][name$="[nationality]"]').first().selectOption('NP');
    await seatForm.locator('select[name^="passengers["][name$="[document_type]"]').first().selectOption('Citizenship');
    await seatForm.locator('input[name^="passengers["][name$="[document_number]"]').first().fill('12-34-56-7890');

    //Fill booking contact details
    await seatForm.locator('#contact_name').fill('Nischal Shrestha');
    await seatForm.locator('#contact_phone').fill('9861741852');
    await seatForm.locator('#contact_email').fill('passenger@example.test');

    //Confirm payment option & add optional office note
    const cashTakenCheckbox = seatForm.locator('input[type="checkbox"][name="collect_now"]');
    await expect(cashTakenCheckbox).toBeChecked();
    await seatForm.locator('#note').fill('Automated counter sale test');

    //Complete the sale
    await submitButton.click();

    //Verify success banner and printed receipt details
    await expect(page.getByText('Sold. Give the passenger their reference.')).toBeVisible();

    const receipt = page.locator('main .receipt');
    await expect(receipt).toBeVisible();
    await expect(receipt.getByText(/^EASY-\d{2}-\d+$/)).toBeVisible();
    await expect(receipt.getByText(new RegExp(`^${seatLabel}$`))).toBeVisible();
    await expect(receipt.getByText(/Kalanki Bus Park/)).toBeVisible();
    await expect(receipt.getByText(/Prithvi Chowk/)).toBeVisible();
    await expect(receipt.getByText(/Nischal Shrestha/).first()).toBeVisible();
    await expect(receipt.getByText(/9861741852/)).toBeVisible();
    await expect(receipt.getByText(/NPR\s*1,200\.00/).first()).toBeVisible();

    await expect(page.getByRole('link', { name: /print receipt/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /sell another/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /open booking/i })).toBeVisible();
  });
});