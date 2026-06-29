var sentIds = {};
var isSending = false;

function getLeafTexts(el) {
  return [...new Set(
    [...el.querySelectorAll('*')]
      .filter(function(n) { return n.childElementCount === 0; })
      .map(function(n) { return (n.textContent || '').trim(); })
      .filter(function(t) { return t.length > 1 && t.length < 100; })
  )];
}

var JUNK = /^\$|^•$|benefit|alumni|connections|^Posted|ago$|^\d+K|Medical|Dental|Vision|401|^\d+ |early applicant|Actively recruiting|Easy Apply|Promoted|^Verified/i;
var LOCATION = /, [A-Z]{2}|Remote|Hybrid|On-site/;

function extractNewJobs() {
  var jobs = [];
  var seen = {};

  var cards = document.querySelectorAll('[componentkey*="job-card-component-ref-"]');

  for (var i = 0; i < cards.length; i++) {
    var card = cards[i];
    var key = card.getAttribute('componentkey') || '';
    var match = key.match(/job-card-component-ref-(\d+)/);
    if (!match) continue;
    var jobId = match[1];
    if (sentIds[jobId] || seen[jobId]) continue;

    // Title from componentkey div spans (reliable regardless of verified badge)
    var spans = card.querySelectorAll('span');
    var title = '';
    for (var j = 0; j < spans.length; j++) {
      var t = ((spans[j].innerText || spans[j].textContent) || '').trim()
        .replace(/\s*\(Verified job\)\s*$/, '').trim();
      if (t.length > 5 && t.length < 120 && !JUNK.test(t)) { title = t; break; }
    }
    if (!title) continue;

    // Company and location from parent div leaf texts, filtered
    var parentTexts = getLeafTexts(card.parentElement).filter(function(t) {
      if (t === title) return false;
      if (t.replace(/\s*\(Verified job\)\s*$/, '').trim() === title) return false;
      return !JUNK.test(t);
    });

    var company = 'Unknown';
    var location = '';
    for (var k = 0; k < parentTexts.length; k++) {
      var pt = parentTexts[k];
      if (!location && LOCATION.test(pt)) { location = pt; }
      else if (company === 'Unknown' && !LOCATION.test(pt)) { company = pt; }
    }

    var timeEl = card.querySelector('time');
    var postedAt = timeEl ? (timeEl.getAttribute('datetime') || '') : '';

    seen[jobId] = true;
    jobs.push({
      job_id: jobId,
      title: title,
      company: company,
      location: location,
      posted_at: postedAt,
      url: 'https://www.linkedin.com/jobs/view/' + jobId + '/'
    });
  }

  return jobs;
}

function tryExtractAndSend() {
  if (isSending) return;
  var jobs = extractNewJobs();
  if (jobs.length === 0) return;

  isSending = true;
  console.log('[Job Tracker] Sending ' + jobs.length + ' jobs via background');

  chrome.runtime.sendMessage({ type: 'INGEST', jobs: jobs }, function(response) {
    if (chrome.runtime.lastError) {
      console.warn('[Job Tracker] SW not ready, will retry');
      isSending = false;
      return;
    }
    if (response && response.ok) {
      console.log('[Job Tracker] Done. inserted=' + response.inserted);
      jobs.forEach(function(j) { sentIds[j.job_id] = true; });
    }
    isSending = false;
  });
}

// ── JD capture: fires when user selects a different job ──────────────────────
var lastJobId = null;

function extractAndStoreJD(jobId) {
  setTimeout(function() {
    var section = document.querySelector('[componentkey*="JobDetails_AboutTheJob_' + jobId + '"]');
    if (!section) {
      // Fallback: grab largest text block in the right panel area
      section = document.querySelector('[componentkey*="JobDetails_' + jobId + '"]');
    }
    if (!section) return;
    var text = (section.innerText || section.textContent || '').trim();
    if (text.length < 50) return;

    chrome.runtime.sendMessage({
      type: 'STORE_JD',
      job_id: jobId,
      jd_text: text.slice(0, 8000)
    }, function() { if (chrome.runtime.lastError) {} });
  }, 2000);
}

function checkSelectedJob() {
  var params = new URLSearchParams(window.location.search);
  var jobId = params.get('currentJobId');
  if (jobId && jobId !== lastJobId) {
    lastJobId = jobId;
    extractAndStoreJD(jobId);
  }
}

setInterval(tryExtractAndSend, 4000);
setInterval(checkSelectedJob, 1000);
setTimeout(tryExtractAndSend, 2500);
