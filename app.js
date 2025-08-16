// ====== Simple Online-Ready Result Portal (LocalStorage) ======
const ADMIN_PASSWORD = "Shahid123"; // পরিবর্তন করতে চাইলে এখানে বদলান

const App = (() => {
  const LS_KEY = "rps_records_v1";

  const gradeFromMark = (m) => {
    if (m >= 80) return "A+";
    if (m >= 70) return "A";
    if (m >= 60) return "A-";
    if (m >= 50) return "B";
    if (m >= 40) return "C";
    if (m >= 33) return "D";
    return "F";
  };

  const calcSummary = (subjects) => {
    const total = subjects.reduce((s, x) => s + Number(x.marks || 0), 0);
    const max = subjects.length * 100;
    const pct = subjects.length ? Math.round((total / max) * 1000)/10 : 0;
    const toPoints = g => ({'A+':5,'A':4,'A-':3.5,'B':3,'C':2,'D':1,'F':0}[g]);
    const toGrade = p => p>=4.8?'A+':p>=4?'A':p>=3.5?'A-':p>=3?'B':p>=2?'C':p>=1?'D':'F';
    const avgPoint = subjects.length ? subjects.map(s => toPoints(gradeFromMark(Number(s.marks||0)))).reduce((a,b)=>a+b,0)/subjects.length : 0;
    const grade = toGrade(avgPoint);
    return { total, pct, grade };
  };

  const load = () => {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || "[]"); }
    catch { return []; }
  };
  const saveAll = (arr) => localStorage.setItem(LS_KEY, JSON.stringify(arr));

  const upsertRecord = (rec) => {
    const all = load();
    const idx = all.findIndex(x => x.roll === rec.roll && x.exam === rec.exam);
    if (idx >= 0) all[idx] = rec; else all.push(rec);
    saveAll(all);
  };

  const removeRecord = (roll, exam) => {
    const all = load().filter(x => !(x.roll === roll && x.exam === exam));
    saveAll(all);
  };

  const examsList = () => {
    const set = new Set(load().map(r => r.exam));
    return Array.from(set).sort();
  };

  // ===== Student =====
  const initStudent = () => {
    const examSelect = document.getElementById('examSelect');
    const rolls = document.getElementById('rollInput');
    const searchBtn = document.getElementById('searchBtn');
    const resultArea = document.getElementById('resultArea');
    const notFound = document.getElementById('notFound');

    // populate exam list
    const ex = examsList();
    examSelect.innerHTML = ex.length ? ex.map(e => `<option>${e}</option>`).join('') : `<option>ডাটা নেই</option>`;

    const renderResult = (rec) => {
      const { total, pct, grade } = calcSummary(rec.subjects);
      document.getElementById('studentName').textContent = rec.name || '—';
      document.getElementById('metaInfo').textContent = `${rec.institute || ''} • ${rec.klass || ''} • ${rec.examDate || ''}`;
      document.getElementById('totalMarks').textContent = `${total}`;
      document.getElementById('percentage').textContent = `${pct}%`;
      document.getElementById('grade').textContent = `${grade}`;
      document.getElementById('gradeTag').textContent = grade;

      const tbody = document.querySelector('#marksTable tbody');
      tbody.innerHTML = rec.subjects.map(s => 
        `<tr><td>${s.name}</td><td>${s.marks}</td><td>${gradeFromMark(Number(s.marks||0))}</td></tr>`
      ).join('');

      resultArea.classList.remove('hidden');
      notFound.classList.add('hidden');

      // simple PDF via print dialog
      const dlBtn = document.getElementById('downloadPdfBtn');
      dlBtn.onclick = () => window.print();
    };

    const doSearch = () => {
      const roll = (rolls.value || '').trim();
      const exam = examSelect.value;
      const rec = load().find(r => r.roll === roll && r.exam === exam);
      if (rec) renderResult(rec);
      else {
        resultArea.classList.add('hidden');
        notFound.classList.remove('hidden');
      }
    };

    searchBtn.addEventListener('click', doSearch);
    rolls.addEventListener('keyup', e => { if (e.key === 'Enter') doSearch(); });
  };

  // ===== Admin =====
  const initAdmin = () => {
    // ---- Login ----
    const overlay = document.getElementById("loginOverlay");
    const loginBtn = document.getElementById("loginBtn");
    const pwInput  = document.getElementById("loginPassword");
    const errMsg   = document.getElementById("loginError");

    overlay.style.display = "flex";
    const allowIn = () => { overlay.style.display = "none"; };

    loginBtn.onclick = () => {
      const val = pwInput.value;
      if (val === ADMIN_PASSWORD) allowIn();
      else errMsg.style.display = "block";
    };
    pwInput.addEventListener("keyup", e => { if (e.key === "Enter") loginBtn.click(); });

    // ---- Elements ----
    const addRow = document.getElementById('addRow');
    const tbody = document.querySelector('#subjectTable tbody');
    const saveBtn = document.getElementById('saveRecord');
    const previewBox = document.getElementById('preview');
    const previewBody = document.getElementById('previewBody');
    const calcBtn = document.getElementById('calcPreview');
    const exportBtn = document.getElementById('exportBtn');
    const importBtn = document.getElementById('importBtn');
    const fileInput = document.getElementById('fileImport');
    const recordsTable = document.querySelector('#recordsTable tbody');

    const rowHtml = (name='', marks='') => `<tr>
      <td><input placeholder="বাংলা" value="${name}"></td>
      <td><input type="number" min="0" max="100" placeholder="80" value="${marks}"></td>
      <td class="no-print"><button class="btn ghost" onclick="this.closest('tr').remove()">মুছুন</button></td>
    </tr>`;

    addRow.addEventListener('click', () => tbody.insertAdjacentHTML('beforeend', rowHtml()));

    const collectSubjects = () => {
      return Array.from(tbody.querySelectorAll('tr')).map(tr => ({
        name: tr.querySelectorAll('input')[0].value.trim(),
        marks: Number(tr.querySelectorAll('input')[1].value || 0)
      })).filter(x => x.name);
    };

    const calcSummaryLocal = (rec) => calcSummary(rec.subjects);

    const renderRecordsTable = () => {
      const all = load();
      recordsTable.innerHTML = all.map(r => {
        const sum = calcSummaryLocal(r);
        return `<tr>
          <td>${r.roll}</td>
          <td>${r.name}</td>
          <td>${r.exam}</td>
          <td>${r.klass||''}</td>
          <td>${r.examDate||''}</td>
          <td>${sum.total}</td>
          <td>
            <button class="btn ghost" data-edit="${r.roll}|||${r.exam}">এডিট</button>
            <button class="btn" data-del="${r.roll}|||${r.exam}">ডিলিট</button>
          </td>
        </tr>`;
      }).join('');
      recordsTable.querySelectorAll('button[data-edit]').forEach(b => {
        b.onclick = () => {
          const [roll, exam] = b.getAttribute('data-edit').split('|||');
          const rec = load().find(x => x.roll===roll && x.exam===exam);
          if (!rec) return;
          document.getElementById('roll').value = rec.roll;
          document.getElementById('name').value = rec.name;
          document.getElementById('klass').value = rec.klass||'';
          document.getElementById('examName').value = rec.exam;
          document.getElementById('institute').value = rec.institute||'';
          document.getElementById('examDate').value = rec.examDate||'';
          tbody.innerHTML = '';
          rec.subjects.forEach(s => tbody.insertAdjacentHTML('beforeend', rowHtml(s.name, s.marks)));
          window.scrollTo({top:0,behavior:'smooth'});
        };
      });
      recordsTable.querySelectorAll('button[data-del]').forEach(b => {
        b.onclick = () => {
          const [roll, exam] = b.getAttribute('data-del').split('|||');
          if (confirm('এই রেকর্ডটি মুছে ফেলতে চান?')) {
            removeRecord(roll, exam);
            renderRecordsTable();
          }
        };
      });
    };

    const buildRecord = () => ({
      roll: (document.getElementById('roll').value||'').trim(),
      name: (document.getElementById('name').value||'').trim(),
      klass: (document.getElementById('klass').value||'').trim(),
      exam: (document.getElementById('examName').value||'').trim(),
      institute: (document.getElementById('institute').value||'').trim(),
      examDate: (document.getElementById('examDate').value||'').trim(),
      subjects: collectSubjects()
    });

    calcBtn.addEventListener('click', () => {
      const rec = buildRecord();
      const { total, pct, grade } = calcSummary(rec.subjects);
      previewBox.classList.remove('hidden');
      previewBody.innerHTML = `
        <div class="kpi">
          <div class="item"><div>নাম</div><strong>${rec.name||'—'}</strong></div>
          <div class="item"><div>রোল</div><strong>${rec.roll||'—'}</strong></div>
          <div class="item"><div>মোট</div><strong>${total}</strong></div>
          <div class="item"><div>শতকরা</div><strong>${pct}%</strong></div>
          <div class="item"><div>গ্রেড</div><strong>${grade}</strong></div>
        </div>`;
    });

    saveBtn.addEventListener('click', () => {
      const rec = buildRecord();
      if (!rec.roll || !rec.name || !rec.exam) {
        alert('রোল, নাম এবং পরীক্ষা নাম আবশ্যক।');
        return;
      }
      if (!rec.subjects.length) {
        alert('অন্তত একটি বিষয় যোগ করুন।');
        return;
      }
      upsertRecord(rec);
      alert('সেভ হয়েছে!');
      renderRecordsTable();
    });

    exportBtn.addEventListener('click', () => {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(load(), null, 2));
      const dl = document.createElement('a');
      dl.setAttribute('href', dataStr);
      dl.setAttribute('download', 'results_export.json');
      dl.click();
    });

    importBtn.addEventListener('click', async () => {
      const file = fileInput.files?.[0];
      if (!file) { alert('ফাইল নির্বাচন করুন'); return; }
      const text = await file.text();
      let imported = [];
      if (file.name.endsWith('.json')) {
        try { imported = JSON.parse(text); } catch { alert('ভুল JSON'); return; }
      } else if (file.name.endsWith('.csv')) {
        const lines = text.split(/\r?\n/).filter(Boolean);
        const headers = lines.shift().split(',');
        const idx = (k)=>headers.indexOf(k);
        imported = lines.map(line=>{
          const parts = line.split(','); 
          let subj = [];
          try { subj = JSON.parse(parts[idx('subjects')]||'[]'); } catch {}
          return {
            roll: parts[idx('roll')]||'',
            name: parts[idx('name')]||'',
            klass: parts[idx('klass')]||'',
            exam: parts[idx('exam')]||'',
            institute: parts[idx('institute')]||'',
            examDate: parts[idx('examDate')]||'',
            subjects: subj
          };
        });
      } else {
        alert('শুধু CSV বা JSON ইমপোর্ট করুন।'); return;
      }
      const all = load();
      imported.forEach(rec => {
        const i = all.findIndex(x => x.roll===rec.roll && x.exam===rec.exam);
        if (i>=0) all[i]=rec; else all.push(rec);
      });
      saveAll(all);
      alert(`ইমপোর্ট সম্পন্ন: ${imported.length} রেকর্ড`);
      renderRecordsTable();
    });

    // initial state
    tbody.innerHTML = rowHtml('বাংলা', 80) + rowHtml('ইংরেজি', 75);
    renderRecordsTable();
  };

  return { initStudent, initAdmin };
})();
