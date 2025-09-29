// script.js - Report Card logic

// Utilities
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));

// Elements
const reportForm = $('#reportForm');
const subjectsWrap = $('#subjects');
const addSubjectBtn = $('#addSubject');
const resultEl = $('#result');
const downloadBtn = $('#downloadBtn');
const saveLocalBtn = $('#saveLocal');
const clearSavedBtn = $('#clearSaved');
const resetBtn = $('#resetBtn');

// Init - attach remove button listeners on initial rows
function attachRemoveListeners() {
  $$('.remove-sub', subjectsWrap).forEach(btn => {
    btn.removeEventListener('click', removeSubjectRow);
    btn.addEventListener('click', removeSubjectRow);
  });
}
attachRemoveListeners();

// Add subject row
addSubjectBtn.addEventListener('click', () => {
  const row = document.createElement('div');
  row.className = 'subject-row';
  row.innerHTML = `
    <input class="sub-name" placeholder="Subject name (e.g. Physics)" required />
    <input class="sub-marks" type="number" min="0" max="100" placeholder="Marks (0-100)" required />
    <button type="button" class="remove-sub" title="Remove subject">✖</button>
  `;
  subjectsWrap.appendChild(row);
  attachRemoveListeners();
  row.querySelector('.sub-name').focus();
});

// Remove subject row
function removeSubjectRow(e) {
  const row = e.target.closest('.subject-row');
  if (!row) return;
  // Do not allow removing to zero subjects: keep at least one
  const rows = $$('.subject-row', subjectsWrap);
  if (rows.length <= 1) {
    // clear fields instead
    row.querySelector('.sub-name').value = '';
    row.querySelector('.sub-marks').value = '';
    return;
  }
  row.remove();
}

// Form submit - generate report
reportForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  generateReport();
});

function generateReport() {
  const name = $('#name').value.trim();
  const roll = $('#roll').value.trim();
  const subNames = $$('.sub-name', subjectsWrap).map(i => i.value.trim());
  const subMarksInputs = $$('.sub-marks', subjectsWrap);
  const marks = subMarksInputs.map(i => {
    const v = parseFloat(i.value);
    return Number.isFinite(v) ? v : 0;
  });

  // validation: ensure at least one subject and all names and marks
  if (!name || !roll) {
    alert('Please enter student name and roll number.');
    return;
  }
  if (subNames.length === 0) {
    alert('Add at least one subject.');
    return;
  }
  for (let i = 0; i < subNames.length; i++) {
    if (!subNames[i]) { alert('Enter all subject names.'); return; }
    if (isNaN(marks[i]) || marks[i] < 0 || marks[i] > 100) { alert('Enter valid marks (0-100).'); return; }
  }

  const total = marks.reduce((a,b)=>a+b,0);
  const maxTotal = marks.length * 100;
  const percentage = (total / maxTotal) * 100;
  let grade = '';
  if (percentage >= 90) grade = 'A+';
  else if (percentage >= 75) grade = 'A';
  else if (percentage >= 60) grade = 'B';
  else if (percentage >= 45) grade = 'C';
  else grade = 'Fail';

  const status = (grade === 'Fail') ? 'Fail' : 'Pass';

  // Build HTML
  const rowsHtml = subNames.map((s, idx) => {
    return `<tr><td>${escapeHtml(s)}</td><td>${marks[idx]}</td><td>${(marks[idx]/100*100).toFixed(2)}%</td></tr>`;
  }).join('');

  const gradeClass = grade === 'Fail' ? 'grade-F' : (grade === 'A+' || grade === 'A' ? 'grade-A' : (grade === 'B' ? 'grade-B' : 'grade-C'));

  const resultHTML = `
    <div class="report-top">
      <div>
        <div class="report-title">🏆 Official Report Card</div>
        <div class="student-meta">
          <div><strong>${escapeHtml(name)}</strong> • Roll: ${escapeHtml(roll)}</div>
          <div class="meta-row">
            <div>Total Marks: <strong>${total} / ${maxTotal}</strong></div>
            <div>Percentage: <strong>${percentage.toFixed(2)}%</strong></div>
            <div>Result: <strong>${status}</strong></div>
          </div>
        </div>
      </div>
      <div style="text-align:right">
        <div class="grade-badge ${gradeClass}">${grade}</div>
      </div>
    </div>

    <div class="marks-table">
      <table>
        <thead>
          <tr><th>Subject</th><th>Marks</th><th>%</th></tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>

    <div style="margin-top:12px; font-size:13px; color:#d9eaff;">
      <em>Generated on: ${new Date().toLocaleString()}</em>
    </div>
  `;

  // Show result
  resultEl.innerHTML = resultHTML;
  resultEl.classList.remove('hidden');
  resultEl.classList.remove('pass', 'fail');
  if (status === 'Pass') resultEl.classList.add('pass');
  else resultEl.classList.add('fail');

  // Show download button
  downloadBtn.classList.remove('hidden');

  // Auto-scroll into view (UX)
  resultEl.scrollIntoView({behavior:'smooth', block:'center'});
}

// Download PDF
downloadBtn.addEventListener('click', () => {
  if (resultEl.classList.contains('hidden')) { alert('Generate the report first'); return; }

  // Create a wrapper so PDF looks clean
  const opt = {
    margin:       12,
    filename:     'ReportCard.pdf',
    image:        { type: 'jpeg', quality: 0.98 },
    html2canvas:  { scale: 2, useCORS: true },
    jsPDF:        { unit: 'pt', format: 'a4', orientation: 'portrait' }
  };

  // clone to avoid UI buttons in PDF
  const clone = resultEl.cloneNode(true);
  // inline style adjustments for PDF (white background)
  clone.style.background = '#0b1220';
  clone.style.padding = '24px';
  clone.style.borderRadius = '8px';
  document.body.appendChild(clone);
  html2pdf().from(clone).set(opt).save().then(() => {
    clone.remove();
  }).catch(()=>{ clone.remove(); alert('PDF export failed.'); });
});

// Save to localStorage
saveLocalBtn.addEventListener('click', () => {
  const payload = {
    name: $('#name').value,
    roll: $('#roll').value,
    subjects: $$('.subject-row', subjectsWrap).map(r => {
      return {
        name: r.querySelector('.sub-name').value,
        marks: r.querySelector('.sub-marks').value
      };
    }),
    savedAt: new Date().toISOString()
  };
  localStorage.setItem('reportCardDraft', JSON.stringify(payload));
  alert('Draft saved locally (localStorage).');
});

// Load saved if exists on page load
(function loadSavedIfAny(){
  try {
    const raw = localStorage.getItem('reportCardDraft');
    if (!raw) return;
    const data = JSON.parse(raw);
    if (!data) return;
    $('#name').value = data.name || '';
    $('#roll').value = data.roll || '';
    // clear subjects
    subjectsWrap.innerHTML = '';
    const subs = data.subjects && data.subjects.length ? data.subjects : [{name:'',marks:''}];
    subs.forEach(s => {
      const row = document.createElement('div');
      row.className = 'subject-row';
      row.innerHTML = `
        <input class="sub-name" placeholder="Subject name (e.g. English)" required />
        <input class="sub-marks" type="number" min="0" max="100" placeholder="Marks (0-100)" required />
        <button type="button" class="remove-sub" title="Remove subject">✖</button>
      `;
      subjectsWrap.appendChild(row);
      row.querySelector('.sub-name').value = s.name || '';
      row.querySelector('.sub-marks').value = s.marks || '';
    });
    attachRemoveListeners();
  } catch(e) { console.warn('Load saved failed', e); }
})();

// Clear saved
clearSavedBtn.addEventListener('click', () => {
  localStorage.removeItem('reportCardDraft');
  alert('Saved draft cleared.');
});

// Reset behavior: hide result + download
resetBtn.addEventListener('click', () => {
  setTimeout(() => { // wait for HTML reset to apply
    downloadBtn.classList.add('hidden');
    resultEl.classList.add('hidden');
    resultEl.innerHTML = '';
  }, 50);
});

// Small helper to escape html
function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&#039;');
}
