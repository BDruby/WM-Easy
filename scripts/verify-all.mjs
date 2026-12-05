import { getBaseUrl, loadEnvFile } from './verify-utils.mjs';
import { runR1Verification } from './verify-r1-images.mjs';
import { runR2Verification } from './verify-r2-seo.mjs';
import { runR3Verification } from './verify-r3-leads.mjs';

loadEnvFile();

async function main() {
  const baseUrl = getBaseUrl();
  console.log(`ArmorTherm Acceptance Verification Suite`);
  console.log(`Target Base URL: ${baseUrl}`);

  const results = [];
  results.push(await runR1Verification(baseUrl));
  results.push(await runR2Verification(baseUrl));
  results.push(await runR3Verification(baseUrl));

  console.log('\n========================================');
  console.log('FINAL ACCEPTANCE VERIFICATION SUMMARY');
  console.log('========================================');

  let totalPassed = 0;
  let totalFailed = 0;
  for (const r of results) {
    totalPassed += r.passed;
    totalFailed += r.failed;
    console.log(`${r.suiteName}: ${r.passed}/${r.total} passed, ${r.failed} failed`);
  }

  console.log(`TOTAL: ${totalPassed}/${totalPassed + totalFailed} passed, ${totalFailed} failed.`);
  process.exit(totalFailed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('verify-all crashed:', err);
  process.exit(1);
});
