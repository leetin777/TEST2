const DB_URL = 'https://academy-8829d-default-rtdb.asia-southeast1.firebasedatabase.app';

let num = '';

function pressKey(digit) {
  if (num.length >= 5) return;
  num += digit;
  updateDisplay();
}

function clearInput() {
  num = '';
  updateDisplay();
}

function updateDisplay() {
  const masked = num.padEnd(5, '•');
  document.getElementById('display').textContent = masked.split('').join(' ');
}

function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function timeStr() {
  const d = new Date();
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function timeStrKorean() {
  const d = new Date();
  let h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const ampm = h < 12 ? '오전' : '오후';
  h = h % 12;
  if (h === 0) h = 12;
  return `${ampm} ${h}:${m}`;
}

async function findStudentByPin(pin) {
  const res = await fetch(`${DB_URL}/students.json`);
  const students = (await res.json()) || {};
  for (const id in students) {
    if (students[id].pin === pin) {
      return { id, ...students[id] };
    }
  }
  return null;
}

async function recordAttendance(type) {
  if (num.length !== 5) {
    alert('5자리 출결코드를 입력해주세요.');
    return;
  }

  let student;
  try {
    student = await findStudentByPin(num);
  } catch (err) {
    alert('출결코드 확인 중 오류가 발생했습니다. 다시 시도해주세요.');
    return;
  }

  if (!student) {
    alert('일치하는 학생을 찾을 수 없습니다. 코드를 다시 확인해주세요.');
    num = '';
    updateDisplay();
    return;
  }

  const dateKey = todayKey();
  const recordKey = `${student.id}_${Date.now()}`;

  try {
    await fetch(`${DB_URL}/attendance/${dateKey}/${recordKey}.json`, {
      method: 'PUT',
      body: JSON.stringify({
        name: student.name,
        type,
        time: timeStr()
      })
    });
  } catch (err) {
    alert('출결 기록 저장 중 오류가 발생했습니다.');
    return;
  }

  showModal(student.name, type, timeStrKorean());
  loadRecords();
}

function checkIn() {
  recordAttendance('checkin');
}

function checkOut() {
  recordAttendance('checkout');
}

function showModal(name, type, time) {
  document.getElementById('modalIcon').textContent = type === 'checkin' ? '✅' : '👋';
  document.getElementById('modalName').textContent = `${name}님`;
  document.getElementById('modalText').textContent = type === 'checkin' ? '등원하였습니다' : '하원하였습니다';
  document.getElementById('modalTime').textContent = time;
  document.getElementById('modal').classList.add('show');

  setTimeout(() => {
    document.getElementById('modal').classList.remove('show');
    num = '';
    updateDisplay();
  }, 500);
}

function updateDate() {
  const d = new Date();
  document.getElementById('recordDate').textContent = d.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short'
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function loadRecords() {
  const listEl = document.getElementById('recordList');
  try {
    const res = await fetch(`${DB_URL}/attendance/${todayKey()}.json`);
    const data = await res.json();

    if (!data) {
      listEl.innerHTML = '<div class="record-empty">아직 출결 기록이 없어요</div>';
      return;
    }

    const sorted = Object.keys(data).map(k => data[k]).reverse();
    listEl.innerHTML = sorted.map(r => `
      <div class="record-row">
        <span class="rname">${escapeHtml(r.name)}</span>
        <span class="rmeta">
          <span class="record-tag ${r.type === 'checkin' ? 'checkin' : 'checkout'}">${r.type === 'checkin' ? '등원' : '하원'}</span>
          <span class="rtime">${escapeHtml(r.time)}</span>
        </span>
      </div>
    `).join('');
  } catch (err) {
    listEl.innerHTML = '<div class="record-empty">기록을 불러올 수 없습니다</div>';
  }
}

function goAdmin() {
  const pass = prompt('관리자 비번을 입력하세요:');
  if (pass === '1234') {
    window.location.href = 'admin/';
  } else if (pass !== null) {
    alert('비번이 틀렸습니다');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  updateDisplay();
  updateDate();
  loadRecords();
  setInterval(loadRecords, 15000);
});
