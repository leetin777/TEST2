const DB_URL = 'https://academy-8829d-default-rtdb.asia-southeast1.firebasedatabase.app';
const ADMIN_PASS = '1234';

let students = {};
let classes = {};
let editingStudentId = null;

/* ---------- Login ---------- */
function tryLogin() {
  const pass = document.getElementById('loginPass').value;
  if (pass === ADMIN_PASS) {
    sessionStorage.setItem('rachelAdminAuth', '1');
    enterAdmin();
  } else {
    alert('비밀번호가 틀렸습니다');
  }
}

function logout() {
  sessionStorage.removeItem('rachelAdminAuth');
  document.getElementById('adminWrap').style.display = 'none';
  document.getElementById('loginWrap').style.display = 'flex';
}

function enterAdmin() {
  document.getElementById('loginWrap').style.display = 'none';
  document.getElementById('adminWrap').style.display = 'flex';
  initAdmin();
}

document.getElementById('loginPass').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') tryLogin();
});

/* ---------- Tabs ---------- */
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

/* ---------- Init ---------- */
let initialized = false;
async function initAdmin() {
  if (initialized) return;
  initialized = true;

  const today = new Date();
  document.getElementById('attDate').value = today.toISOString().slice(0, 10);

  await loadClasses();
  await loadStudents();
  await loadAttendance();

  document.getElementById('studentSearch').addEventListener('input', renderStudentTable);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

/* ---------- Classes ---------- */
async function loadClasses() {
  const res = await fetch(`${DB_URL}/classes.json`);
  classes = (await res.json()) || {};
  renderClassTable();
  renderClassOptions();
}

function renderClassOptions() {
  const sel = document.getElementById('sClass');
  const current = sel.value;
  sel.innerHTML = '<option value="">선택 안 함</option>' +
    Object.keys(classes).map(id => `<option value="${escapeHtml(classes[id].name)}">${escapeHtml(classes[id].name)}</option>`).join('');
  sel.value = current;
}

function renderClassTable() {
  const body = document.getElementById('classTableBody');
  const ids = Object.keys(classes);
  if (ids.length === 0) {
    body.innerHTML = '<tr class="empty-row"><td colspan="2">등록된 반이 없습니다</td></tr>';
    return;
  }
  body.innerHTML = ids.map(id => `
    <tr>
      <td>${escapeHtml(classes[id].name)}</td>
      <td><button class="btn-danger" onclick="deleteClass('${id}')">삭제</button></td>
    </tr>
  `).join('');
}

document.getElementById('classForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('cName').value.trim();
  if (!name) return;
  await fetch(`${DB_URL}/classes.json`, {
    method: 'POST',
    body: JSON.stringify({ name })
  });
  document.getElementById('cName').value = '';
  await loadClasses();
});

async function deleteClass(id) {
  if (!confirm('이 반을 삭제하시겠습니까?')) return;
  await fetch(`${DB_URL}/classes/${id}.json`, { method: 'DELETE' });
  await loadClasses();
}

/* ---------- Students ---------- */
async function loadStudents() {
  const res = await fetch(`${DB_URL}/students.json`);
  students = (await res.json()) || {};
  renderStudentTable();
}

function renderStudentTable() {
  const body = document.getElementById('studentTableBody');
  const query = document.getElementById('studentSearch').value.trim().toLowerCase();
  const ids = Object.keys(students).filter(id => {
    if (!query) return true;
    return (students[id].name || '').toLowerCase().includes(query);
  });

  if (ids.length === 0) {
    body.innerHTML = '<tr class="empty-row"><td colspan="8">등록된 학생이 없습니다</td></tr>';
    return;
  }

  body.innerHTML = ids.map(id => {
    const s = students[id];
    return `
      <tr>
        <td>${escapeHtml(s.name)}</td>
        <td>${escapeHtml(s.school)}</td>
        <td>${escapeHtml(s.grade)}</td>
        <td>${escapeHtml(s.className)}</td>
        <td>${escapeHtml(s.pname)}</td>
        <td>${escapeHtml(s.phone)}</td>
        <td>${escapeHtml(s.pin)}</td>
        <td>
          <button class="btn-edit" onclick="editStudent('${id}')">수정</button>
          <button class="btn-danger" onclick="deleteStudent('${id}')">삭제</button>
        </td>
      </tr>
    `;
  }).join('');
}

function computePin(phone, order) {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length < 4) return '';
  return digits.slice(-4) + order;
}

document.getElementById('sPhone').addEventListener('input', autoFillPin);
document.getElementById('sOrder').addEventListener('change', autoFillPin);

function autoFillPin() {
  const pinField = document.getElementById('sPin');
  if (pinField.dataset.manual === '1') return;
  const phone = document.getElementById('sPhone').value;
  const order = document.getElementById('sOrder').value;
  pinField.value = computePin(phone, order);
}

document.getElementById('sPin').addEventListener('input', (e) => {
  e.target.dataset.manual = '1';
});

document.getElementById('studentForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const data = {
    name: document.getElementById('sName').value.trim(),
    school: document.getElementById('sSchool').value.trim(),
    grade: document.getElementById('sGrade').value ? Number(document.getElementById('sGrade').value) : null,
    className: document.getElementById('sClass').value,
    pname: document.getElementById('sPname').value.trim(),
    phone: document.getElementById('sPhone').value.trim(),
    pin: document.getElementById('sPin').value.trim()
  };

  if (!data.name || !data.pin) {
    alert('이름과 출결코드는 필수입니다.');
    return;
  }

  if (data.pin.length !== 5) {
    alert('출결코드는 5자리여야 합니다.');
    return;
  }

  const duplicate = Object.keys(students).find(id => students[id].pin === data.pin && id !== editingStudentId);
  if (duplicate) {
    alert('이미 사용 중인 출결코드입니다.');
    return;
  }

  if (editingStudentId) {
    await fetch(`${DB_URL}/students/${editingStudentId}.json`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  } else {
    await fetch(`${DB_URL}/students.json`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  resetStudentForm();
  await loadStudents();
});

function editStudent(id) {
  const s = students[id];
  editingStudentId = id;
  document.getElementById('studentId').value = id;
  document.getElementById('sName').value = s.name || '';
  document.getElementById('sSchool').value = s.school || '';
  document.getElementById('sGrade').value = s.grade || '';
  document.getElementById('sClass').value = s.className || '';
  document.getElementById('sPname').value = s.pname || '';
  document.getElementById('sPhone').value = s.phone || '';
  document.getElementById('sOrder').value = '1';
  const pinField = document.getElementById('sPin');
  pinField.value = s.pin || '';
  pinField.dataset.manual = '1';

  document.getElementById('studentSubmitBtn').textContent = '학생 수정';
  document.getElementById('studentCancelBtn').style.display = 'inline-flex';
  document.getElementById('studentForm').scrollIntoView({ behavior: 'smooth' });
}

function resetStudentForm() {
  editingStudentId = null;
  document.getElementById('studentForm').reset();
  const pinField = document.getElementById('sPin');
  pinField.value = '';
  pinField.dataset.manual = '';
  document.getElementById('studentSubmitBtn').textContent = '학생 추가';
  document.getElementById('studentCancelBtn').style.display = 'none';
}

async function deleteStudent(id) {
  if (!confirm('이 학생을 삭제하시겠습니까?')) return;
  await fetch(`${DB_URL}/students/${id}.json`, { method: 'DELETE' });
  await loadStudents();
}

/* ---------- Attendance ---------- */
async function loadAttendance() {
  const date = document.getElementById('attDate').value;
  const body = document.getElementById('attTableBody');
  if (!date) return;

  const res = await fetch(`${DB_URL}/attendance/${date}.json`);
  const data = (await res.json()) || {};
  const keys = Object.keys(data);

  if (keys.length === 0) {
    body.innerHTML = '<tr class="empty-row"><td colspan="4">출결 기록이 없습니다</td></tr>';
    return;
  }

  const sorted = keys.sort((a, b) => (data[a].time > data[b].time ? 1 : -1));

  body.innerHTML = sorted.map(key => {
    const r = data[key];
    return `
      <tr>
        <td>${escapeHtml(r.name)}</td>
        <td><span class="tag ${r.type === 'checkin' ? 'checkin' : 'checkout'}">${r.type === 'checkin' ? '등원' : '하원'}</span></td>
        <td>${escapeHtml(r.time)}</td>
        <td><button class="btn-danger" onclick="deleteAttendance('${date}', '${key}')">삭제</button></td>
      </tr>
    `;
  }).join('');
}

async function deleteAttendance(date, key) {
  if (!confirm('이 기록을 삭제하시겠습니까?')) return;
  await fetch(`${DB_URL}/attendance/${date}/${key}.json`, { method: 'DELETE' });
  await loadAttendance();
}

/* ---------- Boot ---------- */
document.addEventListener('DOMContentLoaded', () => {
  if (sessionStorage.getItem('rachelAdminAuth') === '1') {
    enterAdmin();
  }
});
