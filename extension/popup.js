const DEFAULT_SITES = ['vnexpress.net', 'dantri.com.vn', 'tuoitre.vn'];

let sites = [];

// Load danh sách sites đã lưu
chrome.storage.local.get({ allowedSites: DEFAULT_SITES }, (result) => {
  sites = result.allowedSites;
  renderList();
});

function renderList() {
  const list = document.getElementById('siteList');
  document.getElementById('count').textContent = sites.length;
  list.innerHTML = sites.map((site, i) => `
    <li class="site-item">
      <span class="domain">🌐 ${site}</span>
      <button class="remove-btn" onclick="removeSite(${i})">✕</button>
    </li>
  `).join('');
}

function addSite() {
  const input = document.getElementById('newSiteInput');
  let val = input.value.trim().toLowerCase();
  if (!val) return;

  // Chuẩn hoá: loại bỏ http/https và www nếu người dùng gõ vào
  val = val.replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (!val.includes('.')) {
    alert('Vui lòng nhập domain hợp lệ. Ví dụ: baomoi.com');
    return;
  }
  if (sites.includes(val)) {
    alert('Domain này đã tồn tại trong danh sách!');
    return;
  }
  sites.push(val);
  input.value = '';
  renderList();
}

function removeSite(index) {
  if (sites.length <= 1) {
    alert('Cần ít nhất 1 website trong danh sách!');
    return;
  }
  sites.splice(index, 1);
  renderList();
}

function saveSites() {
  chrome.storage.local.set({ allowedSites: sites }, () => {
    // Thông báo cho background.js
    chrome.runtime.sendMessage({ action: 'UPDATE_SITES', sites });
    const status = document.getElementById('status');
    status.textContent = '✅ Đã lưu thành công!';
    setTimeout(() => (status.textContent = ''), 2000);
  });
}
