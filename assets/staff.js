const fields = ['CODE','NAME','UNIT','STOCK','DEAL','FREE','PUR_DEAL','PUR_FREE','COST','VALUE','MRP','PUR_RATE','RATE','COMPANY','MANUFACT','RACKNO'];
let inventory = [];
let publicColumns = {};
let role = '';
let staffLinkToggle=document.querySelector('#showStaffLoginLink');
(function createStaffLinkToggle(){if(staffLinkToggle)return;const row=document.querySelector('.visibility-action-row');if(!row)return;const label=document.createElement('label');label.className='toggle-row pharmacist-toggle';label.innerHTML='<span>Show Staff Login Link on Product Listing</span><input id="showStaffLoginLink" type="checkbox">';row.insertBefore(label,row.querySelector('.pharmacist-select'));staffLinkToggle=document.querySelector('#showStaffLoginLink')})();

async function api(url, options = {}) {
  const requestOptions = {
    ...options,
    cache: 'no-store',
    headers: { ...(options.headers || {}), 'Cache-Control': 'no-cache' }
  };
  const response = await fetch(url, requestOptions);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value;
  return element.innerHTML;
}

async function loadInventory() {
  const data = await api('/api/staff/inventory?_=' + Date.now());
  inventory = data.items;
  publicColumns = data.publicColumns;
  renderInventory();
  renderVisibility();
  renderHistory(data.importHistory || []);
}

function renderInventory() {
  const search = document.querySelector('#staffSearch').value.toLowerCase();
  const rows = inventory.filter(row =>
    Object.values(row).some(value => String(value).toLowerCase().includes(search))
  );

  document.querySelector('#staffHead').innerHTML =
    '<tr><th>Serial Number</th>' + fields.map(field => '<th>' + field + '</th>').join('') + '</tr>';
  document.querySelector('#staffBody').innerHTML = rows.length
    ? rows.map((row, index) =>
        '<tr><td>' + (index + 1) + '</td>' +
        fields.map(field => '<td>' + escapeHtml(row[field] ?? '') + '</td>').join('') + '</tr>'
      ).join('')
    : '<tr><td colspan="17">No inventory loaded.</td></tr>';
}

function renderVisibility() {
  const names = ['NAME','MRP','PUR_RATE','COMPANY','STOCK'];
  document.querySelector('#visibilityControls').innerHTML = names.map(column =>
    '<label class="toggle-row"><span>' + column + '</span>' +
    '<input type="checkbox" data-column="' + column + '" ' +
    (publicColumns[column] ? 'checked ' : '') +
    (role === 'MANAGER' ? 'disabled' : '') + '></label>'
  ).join('');
}

function renderHistory(items) {
  document.querySelector('#history').innerHTML = items.length
    ? items.map(item =>
        '<div class="user-card"><div><strong>' + escapeHtml(item.filename) + '</strong><br>' +
        '<small>' + new Date(item.timestamp).toLocaleString() + ' · ' +
        escapeHtml(item.uploadedBy) + ' · ' + item.totalProducts + ' products</small></div></div>'
      ).join('')
    : '<p>No imports yet.</p>';
}

async function loadUsers() {
  if (role !== 'SUPER_ADMIN') return;
  const users = await api('/api/users?_=' + Date.now());
  document.querySelector('#userList').innerHTML = users.map((user) => {
    const protectedAccount = user.role === 'SUPER_ADMIN';
    return '<div class="user-card"><div><strong>' + escapeHtml(user.name) + '</strong><br>' +
      '<small>' + escapeHtml(user.email) + ' · ' + user.role + ' · ' +
      (user.active ? 'Active' : 'Inactive') + '</small></div><div>' +
      '<button class="secondary" data-toggle="' + user.id + '" data-active="' + user.active + '" ' +
      (protectedAccount ? 'disabled title="Super Admin cannot be deactivated"' : '') + '>' +
      (user.active ? 'Deactivate' : 'Activate') + '</button>' +
      '<button class="secondary" data-reset="' + user.id + '" ' +
      (protectedAccount ? 'disabled title="Super Admin password cannot be reset here"' : '') + '>Reset password</button>' +
      '<button class="secondary" data-remove="' + user.id + '" ' +
      (protectedAccount ? 'disabled title="Super Admin cannot be removed"' : '') + '>Remove</button></div></div>';
  }).join('');
}

async function loadPharmacistSettings(){
 try{
  const settings=await api('/api/staff/settings?_='+Date.now());
  const visibility=document.querySelector('#pharmacistVisibility'); visibility.checked=!!settings.pharmacistListVisible; visibility.disabled=role==='MANAGER';
  const selected=document.querySelector('#selectedPharmacist'); selected.disabled=role==='MANAGER'; selected.innerHTML=(settings.pharmacists||[]).filter(p=>p.active).map(p=>'<option value="'+p.id+'" '+(p.id===settings.selectedPharmacistId?'selected':'')+'>'+escapeHtml(p.name)+' — '+escapeHtml(p.registrationNumber)+'</option>').join('');
  const pharmacy=settings.pharmacyDetails||{};
  document.querySelector('#pharmacyLicenseNumber').value=pharmacy.licenseNumber||'';
  document.querySelector('#pharmacyGSTNumber').value=pharmacy.gstNumber||'';
  document.querySelector('#pharmacyFSSAINumber').value=pharmacy.fssaiNumber||'';
  document.querySelector('#pharmacyPremisesAddress').value=pharmacy.address||'';
  const pharmacyFields=['#pharmacyLicenseNumber','#pharmacyGSTNumber','#pharmacyFSSAINumber','#pharmacyPremisesAddress'];
  pharmacyFields.forEach(selector=>{document.querySelector(selector).disabled=role!=='SUPER_ADMIN'});
  document.querySelector('#savePharmacyRegistration').hidden=role!=='SUPER_ADMIN';
  document.querySelectorAll('#pharmacistForm input, #pharmacistForm textarea').forEach(field=>{field.disabled=role!=='SUPER_ADMIN'});
  document.querySelector('#allowAddPharmacistControl').hidden=role!=='SUPER_ADMIN';
  document.querySelector('#allowAddPharmacist').checked=settings.allowAddPharmacist!==false;
  document.querySelector('#allowAddPharmacist').disabled=role!=='SUPER_ADMIN';
  document.querySelector('#addPharmacistButton').hidden=!(role==='SUPER_ADMIN'&&settings.allowAddPharmacist!==false);
  if(role==='SUPER_ADMIN'){
   document.querySelector('#pharmacistDetailVisibility').style.display='grid';
   document.querySelectorAll('[data-pharmacist-visible]').forEach(input=>{input.checked=!!(settings.pharmacistPublicVisibility||{})[input.dataset.pharmacistVisible]});
  }else{document.querySelector('#pharmacistDetailVisibility').style.display='none'}
  document.querySelector('#pharmacistAdminList').innerHTML=(settings.pharmacists||[]).length
   ? '<table class="pharmacist-list-table"><thead><tr><th>Sr.</th><th>Photo</th><th>Name</th><th>Registration No.</th><th>Degree</th><th>Mobile</th><th>Address</th><th>Status</th>'+ (role==='SUPER_ADMIN'?'<th>Action</th>':'')+'</tr></thead><tbody>'+ (settings.pharmacists||[]).map((p,i)=>'<tr><td>'+String(i+1)+'</td><td><img class="pharmacist-list-photo" src="'+escapeHtml(p.photoUrl||'/images/phamacist.JPG')+'" alt="'+escapeHtml(p.name)+'"></td><td>'+escapeHtml(p.name)+'</td><td>'+escapeHtml(p.registrationNumber)+'</td><td>'+escapeHtml(p.degree||'-')+'</td><td>'+escapeHtml(p.mobileNumber||'-')+'</td><td class="table-address" title="'+escapeHtml(p.pharmacistAddress||'')+'">'+escapeHtml(p.pharmacistAddress||'-')+'</td><td>'+ (p.active?'Active':'Inactive')+'</td>'+ (role==='SUPER_ADMIN'?'<td><button class="secondary edit-pharmacist-button" data-edit-pharmacist="'+p.id+'">Edit</button><button class="secondary remove-pharmacist-button" data-remove-pharmacist="'+p.id+'">Remove</button><form class="photo-form" data-photo-form="'+p.id+'"><input class="photo-input" type="file" accept="image/jpeg,image/png,image/webp"><button class="secondary" type="submit">Photo</button></form></td>':'')+'</tr>').join('')+'</tbody></table>'
   : '<p>No pharmacists added.</p>';
   document.querySelectorAll('#pharmacistAdminList .pharmacist-list-photo').forEach((img,index)=>{const p=(settings.pharmacists||[])[index];if(!p||!p.photoUrl){img.remove();const placeholder=document.createElement('div');placeholder.className='pharmacist-no-photo';placeholder.textContent='No photo available';img.parentElement.appendChild(placeholder)}});
   const viewProductListToggle=document.querySelector('#viewProductListVisible'); if(viewProductListToggle){viewProductListToggle.checked=settings.viewProductListVisible!==false;viewProductListToggle.disabled=role==='MANAGER'}
   const purchaseRateNote=document.querySelector('#purchaseRateNoteInput'); if(purchaseRateNote){purchaseRateNote.value=settings.purchaseRateNote||'';purchaseRateNote.disabled=role==='MANAGER'}
   const saveButton=document.querySelector('#saveVisibility'); if(saveButton){saveButton.hidden=role==='MANAGER';saveButton.disabled=role==='MANAGER'}
 }catch(error){console.error(error)}
}

function renderPharmacistVisibility() {
  const visibility = document.querySelector('#pharmacistVisibility');
  visibility.checked = publicColumns['pharmacistListVisible'] ?? false;
  visibility.disabled = role === 'MANAGER';
}

async function initialize() {
  try {
    const staff = await api('/api/staff/me?_=' + Date.now());
    role = staff.role;
    document.querySelector('#staffName').textContent = staff.name + ' · ' + role.replace('_', ' ');

    if (role === 'SUPER_ADMIN') document.querySelector('#usersNav').hidden = false;
    if (role !== 'MANAGER') document.querySelector('#uploadForm').hidden = false;
    if (role === 'MANAGER') document.querySelector('#saveVisibility').hidden = true;
    if (role === 'SUPER_ADMIN' || role === 'ADMIN') {
      document.querySelector('#profileNav').hidden = false;
      document.querySelector('#changePasswordNav').hidden = false;
    }

    await Promise.allSettled([loadInventory(), loadUsers(), loadPharmacistSettings(), loadProfile()]);
  } catch (error) {
    window.location.href = '/staff-login.html';
  }
}

document.querySelector('#staffSearch').oninput = renderInventory;

document.querySelector('#saveVisibility').onclick = async function () {
  if (role === 'MANAGER') return;
  const publicColumns = {};
  document.querySelectorAll('[data-column]').forEach(input => {
    publicColumns[input.dataset.column] = input.checked;
  });
  const pharmacistPublicVisibility = {};
  document.querySelectorAll('[data-pharmacist-visible]').forEach(input => {
    pharmacistPublicVisibility[input.dataset.pharmacistVisible] = input.checked;
  });
  const payload = {
    publicColumns,
    viewProductListVisible: document.querySelector('#viewProductListVisible')?.checked !== false,
    pharmacistListVisible: document.querySelector('#pharmacistVisibility')?.checked === true,
    selectedPharmacistId: document.querySelector('#selectedPharmacist')?.value || '',
    pharmacistPublicVisibility,
    showStaffLoginLink: document.querySelector('#showStaffLoginLink')?.checked !== false
  };
  if (role === 'SUPER_ADMIN') {
    payload.purchaseRateNote = document.querySelector('#purchaseRateNoteInput')?.value || '';
  }
  try {
    await api('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    await loadPharmacistSettings();
    showToast('Public visibility settings saved.');
  } catch (error) {
    showToast(error.message || 'Unable to save public visibility settings.', 'error');
  }
};

document.querySelector('#uploadForm').onsubmit = async function (event) {
  event.preventDefault();

  const fileInput = document.querySelector('#xmlFile');
  const file = fileInput.files[0];
  const message = document.querySelector('#uploadMsg');
  if (!file) {
    message.textContent = 'Please select an XML file.';
    return;
  }
  if (!file.name.toLowerCase().endsWith('.xml')) {
    message.textContent = 'Only XML (.xml) files are accepted.';
    return;
  }

  const formData = new FormData();
  formData.append('inventory', file, file.name);
  message.textContent = 'Uploading and refreshing inventory...';

  try {
    const response = await fetch('/api/upload-xml?_=' + Date.now(), {
      method: 'POST',
      body: formData,
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { 'Cache-Control': 'no-cache' }
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Upload failed');

    message.textContent = 'Imported ' + result.totalProducts + ' products successfully. Public inventory refreshed.';
    fileInput.value = '';
    await loadInventory();
  } catch (error) {
    message.textContent = error.message;
  }
};

document.querySelectorAll('[data-tab]').forEach(button => {
  button.onclick = function () {
    document.querySelectorAll('[data-tab]').forEach(item => item.classList.remove('nav-active'));
    button.classList.add('nav-active');
    document.querySelectorAll('.tab').forEach(tab => { tab.hidden = true; });
    document.querySelector('#' + button.dataset.tab + 'Tab').hidden = false;
    if (button.dataset.tab === 'profile') loadProfile();
  };
});

document.querySelector('#logout').onclick = async function () {
  await api('/api/logout', { method: 'POST' });
  window.location.href = '/staff-login.html';
};

document.querySelector('#userForm').onsubmit = async function (event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target));
  if (!/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9]{10,}$/.test(data.password)) {
    return showToast('Password must be at least 10 characters and contain letters and numbers.', 'error');
  }
  try {
    await api('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    event.target.reset();
    await loadUsers();
    showToast('Staff account created successfully.');
  } catch (error) {
    showToast(error.message || 'Unable to create staff account.', 'error');
  }
};

document.querySelector('#userList').onclick = async function (event) {
  const button = event.target.closest('button');
  if (!button) return;

  if (button.dataset.toggle) {
    await api('/api/users/' + button.dataset.toggle, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: button.dataset.active === 'false' })
    });
    await loadUsers();
  }

  if (button.dataset.remove && window.confirm('Remove this staff account?')) {
    await api('/api/users/' + button.dataset.remove, { method: 'DELETE' });
    await loadUsers();
  }

  if (button.dataset.reset) {
    const password = window.prompt('Enter a new temporary password (10+ characters, letters and numbers):');
    if (!password) return;
    if (!/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9]{10,}$/.test(password)) {
      return showToast('Password must be at least 10 characters and contain letters and numbers.', 'error');
    }
    const confirmation = window.prompt('Confirm the new temporary password:');
    if (confirmation !== password) return showToast('Password confirmation does not match.', 'error');
    try {
      await api('/api/users/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: button.dataset.reset, password: password })
      });
      showToast('Password reset successfully.');
    } catch (error) {
      showToast(error.message || 'Unable to reset password.', 'error');
    }
  }
};

document.querySelector('#pharmacistForm [name="active"]').addEventListener('change',async function(){
  if(this.checked)return;
  const form=document.querySelector('#pharmacistForm');
  const id=form.elements.id.value;
  if(!id)return;
  try{
    const settings=await api('/api/staff/settings?_='+Date.now());
    const existing=(settings.pharmacists||[]).find(p=>p.id===id);
    if(existing&&existing.active&&settings.selectedPharmacistId===id){this.checked=true;return showToast('This pharmacist is currently selected as the Publicly Selected Pharmacist. Please select another pharmacist before deactivating.','error')}
    if(existing&&existing.active&&(settings.pharmacists||[]).filter(p=>p.active).length<=1){this.checked=true;return showToast('At least one pharmacist must remain active.','error')}
  }catch(error){this.checked=true;showToast('Unable to validate pharmacist status.','error')}
});

document.querySelector('#pharmacistForm').onsubmit=async function(event){
  event.preventDefault();if(role!=='SUPER_ADMIN')return showToast('Only Super Admin can manage pharmacists.','error');
  const form=event.target;const data=Object.fromEntries(new FormData(form));data.active=form.elements.active.checked;
  if(!data.name.trim()||!data.registrationNumber.trim())return showToast('Name and pharmacist registration number are required.','error');
  const editing=!!data.id;
  const settings=await api('/api/staff/settings?_='+Date.now());
  const normalizedReg=String(data.registrationNumber).trim().replace(/\s+/g,'').toUpperCase();
  const normalizedMobile=String(data.mobileNumber||'').replace(/\D/g,'');
  if((settings.pharmacists||[]).some(p=>p.id!==data.id&&String(p.registrationNumber||'').trim().replace(/\s+/g,'').toUpperCase()===normalizedReg))return showToast('Pharmacist registration number already exists.','error');
  if(normalizedMobile&&(settings.pharmacists||[]).some(p=>p.id!==data.id&&String(p.mobileNumber||'').replace(/\D/g,'')===normalizedMobile))return showToast('Pharmacist mobile number already exists.','error');
  if(data.id&&!data.active){
    const existing=(settings.pharmacists||[]).find(p=>p.id===data.id);
    if(existing&&existing.active&&settings.selectedPharmacistId===data.id)return showToast('This pharmacist is currently selected as the Publicly Selected Pharmacist. Please select another pharmacist before deactivating.','error');
    if(existing&&existing.active&&(settings.pharmacists||[]).filter(p=>p.active).length<=1)return showToast('At least one pharmacist must remain active.','error');
  }
  try{
    const result=await api('/api/settings/pharmacists/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const photoFile=form.elements.photo&&form.elements.photo.files&&form.elements.photo.files[0];if(photoFile){const fd=new FormData();fd.append('photo',photoFile,photoFile.name);const photoResponse=await fetch('/api/settings/pharmacists/'+result.pharmacist.id+'/photo',{method:'POST',body:fd,credentials:'same-origin',cache:'no-store'});const photoResult=await photoResponse.json();if(!photoResponse.ok)throw new Error(photoResult.error||'Unable to upload pharmacist photo')}form.reset();form.elements.id.value='';form.elements.active.checked=true;form.hidden=true;document.querySelector('#savePharmacistButton').textContent='Save Pharmacist';await loadPharmacistSettings();showToast(editing?'Pharmacist details updated successfully.':'Pharmacist added successfully.')}catch(error){showToast(error.message||'Unable to save pharmacist.','error')}
};

document.querySelector('#pharmacistAdminList').onclick=async function(event){
  const button=event.target.closest('[data-remove-pharmacist],[data-edit-pharmacist]');if(!button)return;
  if(button.dataset.removePharmacist&&confirm('Remove this pharmacist?')){try{await api('/api/settings/pharmacists/'+button.dataset.removePharmacist,{method:'DELETE'});await loadPharmacistSettings();showToast('Pharmacist removed successfully.')}catch(error){showToast(error.message||'Unable to remove pharmacist.','error')}}
  if(button.dataset.editPharmacist){const settings=await api('/api/staff/settings?_='+Date.now());const p=(settings.pharmacists||[]).find(item=>item.id===button.dataset.editPharmacist);if(!p)return;const form=document.querySelector('#pharmacistForm');form.hidden=false;form.elements.id.value=p.id;form.elements.name.value=p.name;form.elements.registrationNumber.value=p.registrationNumber;form.elements.degree.value=p.degree||'';form.elements.pharmacistAddress.value=p.pharmacistAddress||'';form.elements.mobileNumber.value=p.mobileNumber||'';form.elements.notes.value=p.notes||'';form.elements.active.checked=p.active;document.querySelector('#savePharmacistButton').textContent='Update Pharmacist';form.scrollIntoView({behavior:'smooth',block:'center'})}
};

document.querySelector('#pharmacistAdminList').addEventListener('submit',async function(event){const form=event.target.closest('[data-photo-form]');if(!form)return;event.preventDefault();if(role!== 'SUPER_ADMIN')return;const file=form.querySelector('input[type="file"]').files[0];if(!file)return showToast('Select a photo first.','error');const fd=new FormData();fd.append('photo',file,file.name);const response=await fetch('/api/settings/pharmacists/'+form.dataset.photoForm+'/photo?_='+Date.now(),{method:'POST',body:fd,credentials:'same-origin',cache:'no-store'});const data=await response.json();if(!response.ok)return showToast(data.error||'Photo upload failed','error');await loadPharmacistSettings();showToast('Pharmacist photo updated successfully.')});

document.querySelector('#savePharmacyRegistration').onclick = async function () {
  if (role !== 'SUPER_ADMIN') return showToast('Only Super Admin can edit pharmacist details.', 'error');
  const mobile = (document.querySelector('#pharmacyRegistrationMobile')?.value || '').trim();
  if (mobile && !/^[6-9]\d{9}$/.test(mobile)) {
    return showToast('Enter a valid 10-digit Indian pharmacy mobile number.', 'error');
  }
  const pharmacyDetails = {
    licenseNumber: document.querySelector('#pharmacyLicenseNumber').value,
    gstNumber: document.querySelector('#pharmacyGSTNumber').value,
    fssaiNumber: document.querySelector('#pharmacyFSSAINumber').value,
    address: document.querySelector('#pharmacyPremisesAddress').value,
    mobileNumber: mobile
  };
  try {
    await api('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pharmacyDetails })
    });
    showToast('Pharmacy registration details saved.');
  } catch (error) {
    showToast(error.message || 'Unable to save pharmacy registration details.', 'error');
  }
};

function showToast(message,type='success'){const container=document.querySelector('#toastContainer');if(!container)return;const toast=document.createElement('div');toast.className='toast '+type;toast.textContent=message;container.appendChild(toast);setTimeout(()=>toast.remove(),4000)}

const originalInitialize=initialize;
initialize=async function(){await originalInitialize();await loadPharmacistSettings();};
initialize();
document.querySelector('#addPharmacistButton').onclick=function(){const form=document.querySelector('#pharmacistForm');form.reset();form.elements.id.value='';form.elements.active.checked=true;document.querySelector('#savePharmacistButton').textContent='Save Pharmacist';form.hidden=false;form.scrollIntoView({behavior:'smooth',block:'center'})};
document.querySelector('#cancelPharmacistEdit').onclick=function(){const form=document.querySelector('#pharmacistForm');form.reset();form.elements.id.value='';form.elements.active.checked=true;document.querySelector('#savePharmacistButton').textContent='Save Pharmacist';form.hidden=true};

const initializeStaffLinkToggle=async function(){try{const settings=await api('/api/staff/settings?_='+Date.now());const toggle=document.querySelector('#showStaffLoginLink');if(toggle){toggle.checked=settings.showStaffLoginLink!==false;toggle.disabled=role==='MANAGER'}}catch(error){}};
setTimeout(initializeStaffLinkToggle,300);

async function loadProfile() {
  if (role !== 'SUPER_ADMIN' && role !== 'ADMIN') return;
  const profile = await api('/api/staff/profile?_=' + Date.now());
  document.querySelector('#profileName').value = profile.name;
  document.querySelector('#profileEmail').value = profile.email;
  document.querySelector('#profileRole').value = profile.role.replace('_', ' ');
  document.querySelector('#profileMobile').value = profile.mobileNumber || '';
  renderProfilePhoto(profile.photoUrl);
}

function renderProfilePhoto(photoUrl) {
  const preview = document.querySelector('#profilePhotoPreview');
  if (photoUrl) {
    preview.innerHTML = '<img src="' + escapeHtml(photoUrl) + '?_=' + Date.now() + '" alt="Profile photo"><span>Current profile photo</span>';
  } else {
    preview.innerHTML = '<div class="profile-no-photo">No photo available.</div>';
  }
}

document.querySelector('#saveProfileMobile').onclick = async function () {
  if (role !== 'SUPER_ADMIN' && role !== 'ADMIN') return;
  const mobileNumber = document.querySelector('#profileMobile').value.trim();
  if (mobileNumber && !/^\d{10}$/.test(mobileNumber)) {
    return showToast('Enter a valid 10-digit mobile number.', 'error');
  }
  try {
    await api('/api/staff/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobileNumber })
    });
    await loadProfile();
    showToast('Mobile number saved successfully.');
  } catch (error) {
    showToast(error.message || 'Unable to save mobile number.', 'error');
  }
};

document.querySelector('#profilePhotoInput').onchange = function () {
  const file = this.files[0];
  if (!file) return;
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) return showToast('Only JPG, PNG or WebP photos are accepted.', 'error');
  if (file.size > 5 * 1024 * 1024) return showToast('Profile photo must be 5 MB or smaller.', 'error');
  const reader = new FileReader();
  reader.onload = function () {
    document.querySelector('#profilePhotoPreview').innerHTML = '<img src="' + reader.result + '" alt="Selected profile photo"><span>Selected photo preview</span>';
  };
  reader.readAsDataURL(file);
};

document.querySelector('#profilePhotoForm').onsubmit = async function (event) {
  event.preventDefault();
  if (role !== 'SUPER_ADMIN' && role !== 'ADMIN') return;
  const file = document.querySelector('#profilePhotoInput').files[0];
  if (!file) return showToast('Select a JPG, PNG or WebP photo first.', 'error');
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) return showToast('Only JPG, PNG or WebP photos are accepted.', 'error');
  if (file.size > 5 * 1024 * 1024) return showToast('Profile photo must be 5 MB or smaller.', 'error');
  const formData = new FormData();
  formData.append('photo', file, file.name);
  try {
    const response = await fetch('/api/staff/profile/photo?_=' + Date.now(), {
      method: 'POST', body: formData, cache: 'no-store', credentials: 'same-origin'
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Unable to upload profile photo');
    await loadProfile();
    document.querySelector('#profilePhotoInput').value = '';
    showToast('Profile photo updated successfully.');
  } catch (error) {
    showToast(error.message, 'error');
  }
};

function openStaffTab(tabName) {
  document.querySelectorAll('[data-tab]').forEach(item => item.classList.remove('nav-active'));
  const navButton = document.querySelector('[data-tab="' + tabName + '"]');
  if (navButton) navButton.classList.add('nav-active');
  document.querySelectorAll('.tab').forEach(tab => { tab.hidden = true; });
  const tab = document.querySelector('#' + tabName + 'Tab');
  if (tab) tab.hidden = false;
  if (tabName === 'profile') loadProfile();
}
