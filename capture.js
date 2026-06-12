const { chromium } = require('playwright');
const path = require('path');

async function captureTargetWebsite(targetUrl) {
  console.log(`\n🚀 Initializing pipeline for: ${targetUrl}`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
  });

  const page = await context.newPage();

  try {
    console.log('🌐 Navigating to target URL...');
    await page.goto(targetUrl, {
      waitUntil: 'load',
      timeout: 45000
    });

    try {
      console.log('⏳ Waiting briefly for initial network requests...');
      await page.waitForLoadState('networkidle', { timeout: 3000 });
    } catch (e) {
      console.log('⚠️ Primary page structure is ready; proceeding.');
    }

    // --- NEW: SMART SCROLLING LOGIC ---
    console.log('📜 Simulating human scroll to trigger lazy-loading and animations...');

    // This executes a smooth scroll function directly inside the headless browser tab
    await page.evaluate(async () => {
      await new Promise((resolve) => {
        let totalHeight = 0;
        const distance = 200; // Scroll 200 pixels at a time
        const timer = setInterval(() => {
          const scrollHeight = document.body.scrollHeight;
          window.scrollBy(0, distance);
          totalHeight += distance;

          // Stop scrolling once we hit the absolute bottom of the page
          if (totalHeight >= scrollHeight) {
            clearInterval(timer);
            resolve();
          }
        }, 100); // Wait 100ms between each micro-scroll
      });
    });

    // Wait 2 seconds at the very bottom for any final scroll-triggered animations to settle
    console.log('⏳ Giving animations 2 seconds to settle...');
    await page.waitForTimeout(2000);

    // Scroll back to the top so headers look correct if fixed/sticky
    await page.evaluate(() => window.scrollTo(0, 0));
    // ----------------------------------

    const filename = 'target-ui-snapshot.png';
    const outputPath = path.join(__dirname, filename);

    console.log('📸 Snapping FULL PAGE structural image...');
    await page.screenshot({
      path: outputPath,
      fullPage: true // <-- WE CHANGED THIS TO TRUE TO CAPTURE EVERYTHING
    });

    console.log(`\n✅ STEP 2 COMPLETE! Full webpage snapshot saved to: \n📍 ${outputPath}`);

  } catch (error) {
    console.error('❌ Pipeline broke during ingestion:', error.message);
  } finally {
    await browser.close();
    console.log('🔒 Browser closed cleanly. Ingestion stage finalized.');
  }
}

const urlFromTerminal = process.argv[2] || 'https://vercel.com';
captureTargetWebsite(urlFromTerminal);