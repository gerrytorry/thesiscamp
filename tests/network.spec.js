import { test, expect } from '@playwright/test';

test('E03: mock SDK eksplisit, loading dan mutasi jaringan gagal tidak memberi sukses', async ({ page }) => {
  await page.route('**/assets/js/config.js', route => route.fulfill({ contentType: 'text/javascript', body: `
    export const config={supabaseUrl:'https://mock.invalid',supabaseKey:'mock-public-key',sdkUrl:'/mock-sdk.js'};
    export const isLocal=true; export const demoMode=false;
  ` }));
  await page.route('**/mock-sdk.js', route => route.fulfill({ contentType: 'text/javascript', body: `
    const data={profiles:[{id:'mock-admin',display_name:'Admin mock jaringan',role:'admin',active:true}],programs:[{id:'mock-program',name:'Mock',starts_on:null}]};
    const wait=async value=>{await new Promise(resolve=>setTimeout(resolve,300));return value;};
    export function createClient(){return {
      auth:{getUser:()=>wait({data:{user:{id:'mock-admin'}}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
      from(table){const result={data:data[table]||[],error:null};return {select(){return {order(){return {range(){return wait(result);}}},then(resolve){return wait(result).then(resolve);}}}};},
      rpc(name){return name==='server_now'?wait({data:'2026-12-20T12:00:00Z',error:null}):wait({data:null,error:{message:'Jaringan uji terputus'}});}
    };}
  ` }));
  await page.goto('/thesiscamp/#pengaturan', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#app [aria-busy="true"], #app[aria-busy="true"]').first()).toBeVisible();
  await page.getByRole('button', { name: 'Edit pengaturan' }).click();
  await page.getByLabel('Nama program').fill('Perubahan yang gagal');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.locator('.form-error')).toContainText('Jaringan uji terputus');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByText('Perubahan tersimpan.', { exact: true })).toHaveCount(0);
});
