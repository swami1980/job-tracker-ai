chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
  if (message.type === 'STORE_JD') {
    fetch('http://localhost:8002/api/jobs/' + message.job_id + '/jd', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jd_text: message.jd_text })
    }).catch(function() {});
    return;
  }

  if (message.type !== 'INGEST') return;

  fetch('http://localhost:8002/api/jobs/ingest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jobs: message.jobs })
  })
  .then(function(r) { return r.json(); })
  .then(function(data) {
    chrome.storage.local.set({
      last_run: new Date().toLocaleTimeString(),
      last_sent: message.jobs.length,
      last_inserted: data.inserted || 0
    });
    sendResponse({ ok: true, inserted: data.inserted });
  })
  .catch(function(err) {
    sendResponse({ ok: false, error: err.message });
  });

  return true; // keep channel open for async sendResponse
});
