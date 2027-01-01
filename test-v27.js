const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const fresh=html.match(/function fresh\(\)\{[\s\S]*?\nfunction load\(\)/);
if(!fresh)throw Error('fresh/load source not found');
const load=html.match(/function load\(\)\{[\s\S]*?\}function save\(/);
if(!load)throw Error('load source not found');
const source=fresh[0].replace(/\nfunction load\(\)$/,'')+'\n'+load[0].replace(/\}function save\($/,'}');
function run(raw,failRecovery=false){const store=new Map();if(raw!==null)store.set('simple-ledger-v1',raw);const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>{if(failRecovery&&k==='simple-ledger-corrupt-recovery-v1')throw Error('quota');store.set(k,v)},removeItem:k=>store.delete(k)};const ctx={localStorage,KEY:'simple-ledger-v1',RECOVERY_KEY:'simple-ledger-corrupt-recovery-v1',storageIssue:null,Date,JSON,Array,Object,Number,String,Math};vm.createContext(ctx);vm.runInContext(source+';this.result=load();this.issue=storageIssue;',ctx);return {data:ctx.result,issue:ctx.issue,store}}
let passed=0;function test(name,fn){fn();passed++;console.log('PASS',name)}
test('empty storage creates fresh baseline',()=>{const r=run(null);assert.equal(r.data.accounts.length,2);assert.equal(r.data.transactions.length,0);assert.equal(r.issue,null)});
test('legacy minimal V1 data loads with missing collections normalized',()=>{const r=run(JSON.stringify({settings:{budget:1200},accounts:[{id:'a',name:'Cash',type:'cash',balance:80}],transactions:[]}));assert.equal(r.data.settings.budget,1200);assert.equal(r.data.goals.length,0);assert.equal(r.data.bills.length,0);assert.equal(r.data.accounts[0].openingBalance,null)});
test('legacy credit account gets statement defaults',()=>{const r=run(JSON.stringify({settings:{},accounts:[{id:'cc',name:'Card',type:'credit',balance:300,creditLimit:2000}],transactions:[]}));assert.equal(r.data.accounts[0].statementDay,1);assert.equal(r.data.accounts[0].dueDay,20);assert.deepEqual(Array.from(r.data.accounts[0].statements),[])});
test('legacy goals and bills get safe defaults',()=>{const r=run(JSON.stringify({accounts:[],transactions:[],goals:[{id:'g',name:'Goal'}],bills:[{id:'b',name:'Bill'}]}));assert.equal(r.data.goals[0].mode,'manual');assert.equal(r.data.goals[0].saved,0);assert.deepEqual(Array.from(r.data.bills[0].paidMonths),[])});
test('corrupt storage is preserved in recovery key and write lock is raised',()=>{const raw='{broken json';const r=run(raw);const recovery=JSON.parse(r.store.get('simple-ledger-corrupt-recovery-v1'));assert.equal(recovery.raw,raw);assert.ok(r.issue);assert.equal(r.data.accounts.length,2)});
test('recovery-copy failure still raises protective issue',()=>{const r=run('{bad',true);assert.ok(r.issue);assert.equal(r.data.transactions.length,0)});
console.log(`${passed}/6 compatibility and recovery tests passed`);
