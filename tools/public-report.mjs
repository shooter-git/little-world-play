// Show the result on public CI without printing test titles, fixture contents,
// logs or assertion diffs. Node still determines the process exit status.
export default async function* report(events){
 let passed=0,failed=0,skipped=0;
 for await(const {type,data} of events){
  if(type!=='test:pass'&&type!=='test:fail')continue;
  if(data.skip||data.todo)skipped++;
  else if(type==='test:fail')failed++;
  else passed++;
 }
 yield `Checks passed ${passed} · Failed ${failed} · Skipped or pending ${skipped}\n`;
 if(failed)yield 'Run node --test tests/*.test.mjs locally at this commit for details.\n';
}
