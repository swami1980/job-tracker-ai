chrome.storage.local.get(['last_run', 'last_sent', 'last_inserted'], function(data) {
  document.getElementById('last_run').textContent = data.last_run || '-';
  document.getElementById('last_sent').textContent = data.last_sent || '-';
  document.getElementById('last_inserted').textContent = data.last_inserted || '-';
});
