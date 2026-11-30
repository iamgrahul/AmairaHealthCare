let page=1,limit=100,total=0,sort='',dir='asc',columns={},timer;
const thead=document.querySelector('#thead'),tbody=document.querySelector('#tbody');
document.querySelector('#year').textContent=new Date().getFullYear();
async function load(){
 const q=document.querySelector('#search').value.trim();
 const params=new URLSearchParams({page,limit,q,sort,dir});
 const res=await fetch('/api/public/products?'+params+'&_='+Date.now(),{cache:'no-store',headers:{'Cache-Control':'no-cache'}});
 const data=await res.json();columns=data.columns;
 const names=['NAME','MRP','PUR_RATE','COMPANY','STOCK'].filter(c=>data.columns[c]);
 thead.innerHTML='<tr><th>Serial Number</th>'+names.map(c=>`<th><button data-sort="${c}">${c}${sort===c?(dir==='asc'?' ▲':' ▼'):''}</button></th>`).join('')+'</tr>';
 tbody.innerHTML=data.items.length?data.items.map(row=>'<tr><td>'+row._serial+'</td>'+names.map(c=>'<td>'+escapeHtml(row[c]??'')+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="100%">No products found.</td></tr>';
 total=data.total;document.querySelector('#pageInfo').textContent=`Page ${data.page} of ${Math.max(1,data.pages)} · ${data.total} products`;
 document.querySelector('#prev').disabled=page<=1;document.querySelector('#next').disabled=page>=data.pages;
 document.querySelector('#gstNote').hidden=!data.columns.PUR_RATE;
 document.querySelector('#gstNote').textContent=data.purchaseRateNote || 'Purchase Rate (PUR_RATE): Exclusive of GST.';
}
function escapeHtml(v){const d=document.createElement('div');d.textContent=v;return d.innerHTML}
document.querySelector('#search').addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{page=1;load()},250)});
thead.addEventListener('click',e=>{if(!e.target.dataset.sort)return;const c=e.target.dataset.sort;dir=sort===c&&dir==='asc'?'desc':'asc';sort=c;page=1;load()});
document.querySelector('#prev').onclick=()=>{if(page>1){page--;load()}};document.querySelector('#next').onclick=()=>{page++;load()};
document.querySelector('#pageSize').addEventListener('change', event => { limit=Number(event.target.value)||100; page=1; load(); });
async function loadLicensing(){
 try{
  const response=await fetch('/api/public/licensing?_='+Date.now(),{cache:'no-store'});
  const data=await response.json();
  const section=document.querySelector('#pharmacistSection');
  if(!data.visible||!data.pharmacists||!data.pharmacists.length){section.hidden=true;return}
  section.hidden=false;
  const pharmacy=data.pharmacy||{};
  document.querySelector('#pharmacistList').innerHTML=data.pharmacists.map(p=>'<article class="pharmacist-card"><img src="'+escapeHtml(p.photoUrl)+'" alt="'+escapeHtml(p.name)+'"><div><h3>'+escapeHtml(p.name)+'</h3><p><strong>Pharmacist Registration No:</strong> '+escapeHtml(p.registrationNumber)+'</p>'+ (p.degree?'<p><strong>Degree:</strong> '+escapeHtml(p.degree)+'</p>':'')+(pharmacy.licenseNumber?'<p><strong>Pharmacy Licence No:</strong> '+escapeHtml(pharmacy.licenseNumber)+'</p>':'')+(pharmacy.gstNumber?'<p><strong>GST Number:</strong> '+escapeHtml(pharmacy.gstNumber)+'</p>':'')+(pharmacy.fssaiNumber?'<p><strong>FSSAI Number:</strong> '+escapeHtml(pharmacy.fssaiNumber)+'</p>':'')+(pharmacy.mobileNumber?'<p><strong>Mobile:</strong> '+escapeHtml(pharmacy.mobileNumber)+'</p>':'')+'<p><strong>Pharmacy Address:</strong> '+escapeHtml(pharmacy.address)+'</p></div></article>').join('');
  document.querySelectorAll('#pharmacistList .pharmacist-card img').forEach((img,index)=>{const p=(data.pharmacists||[])[index];if(!p||!p.photoUrl){const parent=img.parentElement;const placeholder=document.createElement('div');placeholder.className='pharmacist-no-photo public-no-photo';placeholder.textContent='No photo available';parent.insertBefore(placeholder,img);img.remove()}});
 }catch(error){document.querySelector('#pharmacistSection').hidden=true}
}
async function loadStaffLoginLink(){try{const res=await fetch('/api/public/site-settings?_='+Date.now(),{cache:'no-store'});const settings=await res.json();const link=document.querySelector('#staffLoginLink');if(link)link.style.display=settings.showStaffLoginLink!==false?'inline-flex':'none'}catch(error){}}
load();
loadLicensing();
loadStaffLoginLink();
setInterval(load, 60000);
window.addEventListener('focus', () => { load(); loadLicensing(); loadStaffLoginLink(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { load(); loadLicensing(); loadStaffLoginLink(); } });
