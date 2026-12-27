import { UasStore } from '../server/uasStore';

async function main() {
  const store = new UasStore();
  const report = await store.migrate();
  console.log('UAS Migration Complete:', JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error('UAS Migration Failed:', err);
  process.exit(1);
});
