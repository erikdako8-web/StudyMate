(() => {
  const STORAGE_KEY = 'tugasku_v2_state';

  const defaultState = {
    theme: 'dark',
    sound: true,
    profile: {
      name: 'Erikh Kurniawan Dako',
      email: '',
      nim: '01301425068',
      semester: '4',
      univ: 'Universitas Negeri Gorontalo',
      faculty: 'Fakultas Ilmu Pendidikan',
      major: 'Manajemen Pendidikan'
    },
    tasks: [],
    courses: [],
    certificates: [],
    events: [],
    focusHistory: [],
    activity: []
  };

  let state = loadState();
  let calDate = new Date();
  let timerInterval = null;
  let timerSeconds = 25 * 60;
  let timerMode = 'focus';

  const OFFICIAL_PORTALS = [
    { title: 'Kemdiktisaintek', cat: 'Informasi Akademik', org: 'Kementerian Pendidikan Tinggi, Sains, dan Teknologi', url: 'https://kemdiktisaintek.go.id', desc: 'Portal resmi kebijakan, program, dan informasi pendidikan tinggi nasional.' },
    { title: 'KIP Kuliah', cat: 'Beasiswa', org: 'Kemdiktisaintek', url: 'https://kip-kuliah.kemdiktisaintek.go.id', desc: 'Informasi resmi pendaftaran dan bantuan biaya pendidikan KIP Kuliah.' },
    { title: 'Beasiswa LPDP', cat: 'Beasiswa', org: 'Kementerian Keuangan RI', url: 'https://lpdp.kemenkeu.go.id', desc: 'Program beasiswa pascasarjana dan pendanaan riset nasional.' },
    { title: 'Simbelmawa', cat: 'Peluang Mahasiswa', org: 'Kemdiktisaintek', url: 'https://simbelmawa.kemdiktisaintek.go.id', desc: 'PKM, kompetisi nasional, dan program kemahasiswaan.' },
    { title: 'BRIN — Talenta Riset', cat: 'Pelatihan & Sertifikasi', org: 'Badan Riset dan Inovasi Nasional', url: 'https://www.brin.go.id', desc: 'Informasi riset, webinar ilmiah, dan pengembangan talenta.' },
    { title: 'Bank Indonesia Scholarship', cat: 'Beasiswa', org: 'Bank Indonesia', url: 'https://www.bi.go.id', desc: 'Informasi resmi program beasiswa dan komunitas GenBI.' },
    { title: 'Portal Seminar & Webinar Nasional', cat: 'Seminar & Webinar', org: 'Terverifikasi (Menunggu Integrasi Feed)', url: 'https://www.brin.go.id', desc: 'Bagian khusus seminar & webinar akan terisi otomatis saat konektor RSS/API Supabase diaktifkan.' }
  ];

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...defaultState, ...JSON.parse(saved) } : structuredClone(defaultState);
    } catch {
      return structuredClone(defaultState);
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function addActivity(text) {
    state.activity.unshift({ text, time: new Date().toLocaleString('id-ID') });
    state.activity = state.activity.slice(0, 8);
    saveState();
  }

  function toast(msg) {
    const c = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function playChime() {
    if (!state.sound) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.46);
    } catch {}
  }

  // Theme
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const sel = document.getElementById('setting-theme');
    if (sel) sel.value = state.theme;
    const icon = state.theme === 'dark' ? 'sun' : 'moon';
    document.getElementById('theme-toggle-btn').innerHTML = `<i data-lucide="${icon}"></i>`;
    lucide.createIcons();
  }

  // Navigation
  const viewTitles = {
    dashboard: ['Dashboard', 'Ringkasan aktivitas akademik hari ini'],
    tasks: ['Tugas Saya', 'Kelola deadline, prioritas, dan status tugas'],
    calendar: ['Kalender Akademik', 'Jadwal kuliah, ujian, dan agenda penting'],
    courses: ['Mata Kuliah', 'Daftar mata kuliah, dosen, dan jadwal'],
    info: ['Informasi Mahasiswa', 'Direktori resmi nasional & kategori seminar'],
    certificates: ['Sertifikat Saya', 'Arsip sertifikat dan pratinjau lokal'],
    focus: ['Mode Fokus', 'Pomodoro timer dan statistik belajar'],
    assistant: ['AI Study Assistant', 'Pendamping belajar akademik'],
    settings: ['Profil & Pengaturan', 'Data mahasiswa, tema, suara, dan backup']
  };

  function switchView(view) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(`view-${view}`)?.classList.add('active');
    document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.view === view));
    const [t, s] = viewTitles[view] || ['TUGASKU 2.0', ''];
    document.getElementById('page-title').textContent = t;
    document.getElementById('page-subtitle').textContent = s;
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-backdrop').classList.remove('show');
    if (view === 'calendar') renderCalendar();
  }

  // Dashboard
  function renderDashboard() {
    const h = new Date().getHours();
    const greet = h < 11 ? 'Selamat pagi,' : h < 15 ? 'Selamat siang,' : h < 18 ? 'Selamat sore,' : 'Selamat malam,';
    document.getElementById('greeting-text').textContent = greet;
    document.getElementById('hero-name').textContent = state.profile.name || 'Mahasiswa';
    document.getElementById('hero-meta').textContent = `${state.profile.major || 'Program Studi'} • ${state.profile.univ || 'Universitas'}`;
    document.getElementById('topbar-name').textContent = (state.profile.name || 'M').split(' ')[0];
    document.getElementById('topbar-avatar').textContent = (state.profile.name || 'M')[0].toUpperCase();

    const total = state.tasks.length;
    const done = state.tasks.filter(t => t.status === 'Selesai').length;
    const upcoming = state.tasks.filter(t => t.status !== 'Selesai').length;
    const pct = total ? Math.round((done / total) * 100) : 0;

    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-done').textContent = done;
    document.getElementById('stat-upcoming').textContent = upcoming;
    document.getElementById('stat-certs').textContent = state.certificates.length;
    document.getElementById('nav-task-count').textContent = upcoming;
    document.getElementById('completion-pct').textContent = `${pct}%`;
    document.getElementById('progress-fill').style.width = `${pct}%`;
    document.getElementById('progress-caption').textContent = total
      ? `${done} dari ${total} tugas telah selesai.`
      : 'Belum ada tugas. Mulai tambahkan tugas pertamamu.';

    const dl = document.getElementById('dashboard-deadlines');
    const pending = state.tasks.filter(t => t.status !== 'Selesai').sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 4);
    dl.innerHTML = pending.length
      ? pending.map(t => `<div class="list-item"><div><strong>${t.name}</strong><div class="muted-text">${t.course || 'Umum'} • ${t.deadline}</div></div><span class="badge">${t.priority}</span></div>`).join('')
      : '<p class="muted-text">Tidak ada deadline aktif.</p>';

    const dc = document.getElementById('dashboard-courses');
    dc.innerHTML = state.courses.length
      ? state.courses.slice(0, 4).map(c => `<div class="list-item"><div><strong>${c.name}</strong><div class="muted-text">${c.lecturer || '-'}</div></div><span class="badge ok">${c.schedule || 'Terjadwal'}</span></div>`).join('')
      : '<p class="muted-text">Belum ada mata kuliah ditambahkan.</p>';

    const da = document.getElementById('dashboard-activity');
    da.innerHTML = state.activity.length
      ? state.activity.slice(0, 5).map(a => `<div class="list-item"><span>${a.text}</span><span class="muted-text">${a.time}</span></div>`).join('')
      : '<p class="muted-text">Belum ada aktivitas.</p>';
  }

  // Tasks
  function renderTasks() {
    const q = (document.getElementById('task-search').value || '').toLowerCase();
    const f = document.getElementById('task-filter-status').value;
    const list = state.tasks.filter(t => {
      const matchQ = `${t.name} ${t.course} ${t.lecturer}`.toLowerCase().includes(q);
      const matchF = f === 'all' || t.status === f;
      return matchQ && matchF;
    });

    const c = document.getElementById('tasks-container');
    c.innerHTML = list.length ? list.map(t => `
      <div class="card">
        <div class="card-header">
          <span class="badge ${t.status === 'Selesai' ? 'ok' : t.status === 'Terlambat' ? 'danger' : ''}">${t.status}</span>
          <span class="badge warn">${t.priority}</span>
        </div>
        <h4>${t.name}</h4>
        <p class="muted-text">${t.desc || 'Tidak ada deskripsi.'}</p>
        <p class="muted-text" style="margin-top:8px"><strong>Matkul:</strong> ${t.course || '-'}<br><strong>Dosen:</strong> ${t.lecturer || '-'}<br><strong>Deadline:</strong> ${t.deadline}</p>
        <div style="display:flex;gap:8px;margin-top:12px">
          <button class="btn btn-ghost" onclick="window.__toggleTask('${t.id}')">${t.status === 'Selesai' ? 'Batal Selesai' : 'Selesaikan'}</button>
          <button class="btn btn-danger" onclick="window.__delTask('${t.id}')">Hapus</button>
        </div>
      </div>
    `).join('') : '<div class="card"><p class="muted-text">Belum ada tugas yang cocok.</p></div>';
  }

  window.__toggleTask = (id) => {
    const t = state.tasks.find(x => x.id === id);
    if (!t) return;
    t.status = t.status === 'Selesai' ? 'Sedang dikerjakan' : 'Selesai';
    addActivity(`Tugas "${t.name}" diubah menjadi ${t.status}`);
    playChime();
    renderAll();
  };

  window.__delTask = (id) => {
    state.tasks = state.tasks.filter(x => x.id !== id);
    addActivity('Menghapus satu tugas');
    toast('Tugas dihapus');
    renderAll();
  };

  // Courses
  function renderCourses() {
    const c = document.getElementById('courses-container');
    const dl = document.getElementById('course-datalist');
    dl.innerHTML = state.courses.map(x => `<option value="${x.name}">`).join('');
    c.innerHTML = state.courses.length ? state.courses.map(x => `
      <div class="card">
        <div class="card-header"><h4>${x.name}</h4><button class="icon-btn" onclick="window.__delCourse('${x.id}')"><i data-lucide="trash-2"></i></button></div>
        <p class="muted-text"><strong>Dosen:</strong> ${x.lecturer || '-'}</p>
        <p class="muted-text"><strong>Jadwal:</strong> ${x.schedule || '-'}</p>
        <p class="muted-text" style="margin-top:6px">${x.desc || ''}</p>
      </div>
    `).join('') : '<div class="card"><p class="muted-text">Belum ada mata kuliah. Klik "Tambah Mata Kuliah".</p></div>';
    lucide.createIcons();
  }
  window.__delCourse = (id) => {
    state.courses = state.courses.filter(x => x.id !== id);
    addActivity('Menghapus mata kuliah');
    renderAll();
  };

  // Calendar
  function renderCalendar() {
    const y = calDate.getFullYear(), m = calDate.getMonth();
    const label = calDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    document.getElementById('cal-month-label').textContent = label;
    const firstDay = (new Date(y, m, 1).getDay() + 6) % 7;
    const days = new Date(y, m + 1, 0).getDate();
    const todayStr = new Date().toISOString().slice(0, 10);

    let html = '';
    for (let i = 0; i < firstDay; i++) html += '<div class="cal-day empty"></div>';
    for (let d = 1; d <= days; d++) {
      const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const hasTask = state.tasks.some(t => t.deadline === ds);
      const hasEv = state.events.some(e => e.date === ds);
      html += `<div class="cal-day ${ds === todayStr ? 'today' : ''}"><strong>${d}</strong><div class="cal-dot-list">${hasTask ? '<span class="cal-dot" style="background:#f59e0b" title="Deadline"></span>' : ''}${hasEv ? '<span class="cal-dot" title="Agenda"></span>' : ''}</div></div>`;
    }
    document.getElementById('calendar-grid').innerHTML = html;

    const monthKey = `${y}-${String(m + 1).padStart(2, '0')}`;
    const items = [
      ...state.events.filter(e => e.date.startsWith(monthKey)).map(e => ({ title: e.title, date: e.date, type: e.type })),
      ...state.tasks.filter(t => t.deadline.startsWith(monthKey)).map(t => ({ title: `Deadline: ${t.name}`, date: t.deadline, type: 'Tugas' }))
    ].sort((a, b) => a.date.localeCompare(b.date));

    document.getElementById('calendar-events-list').innerHTML = items.length
      ? items.map(i => `<div class="list-item"><div><strong>${i.title}</strong><div class="muted-text">${i.date}</div></div><span class="badge">${i.type}</span></div>`).join('')
      : '<p class="muted-text">Belum ada agenda bulan ini.</p>';
  }

  // Info Nasional
  function renderInfo(cat = 'Semua') {
    const list = cat === 'Semua' ? OFFICIAL_PORTALS : OFFICIAL_PORTALS.filter(i => i.cat === cat);
    document.getElementById('info-container').innerHTML = list.map(i => `
      <div class="card">
        <div class="card-header"><span class="badge">${i.cat}</span><span class="badge ok">Resmi</span></div>
        <h4>${i.title}</h4>
        <p class="muted-text" style="margin:6px 0">${i.desc}</p>
        <p class="muted-text"><strong>Sumber:</strong> ${i.org}</p>
        <a href="${i.url}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="margin-top:12px;text-decoration:none">Kunjungi Portal Resmi</a>
      </div>
    `).join('');
  }

  // Certificates
  function renderCerts() {
    const q = (document.getElementById('cert-search').value || '').toLowerCase();
    const cat = document.getElementById('cert-filter-cat').value;
    const list = state.certificates.filter(x => {
      const mQ = `${x.title} ${x.org} ${x.no || ''}`.toLowerCase().includes(q);
      const mC = cat === 'all' || x.cat === cat;
      return mQ && mC;
    });
    document.getElementById('certs-container').innerHTML = list.length ? list.map(x => `
      <div class="card">
        <div class="card-header"><span class="badge ok">${x.cat}</span><button class="icon-btn" onclick="window.__delCert('${x.id}')"><i data-lucide="trash-2"></i></button></div>
        <h4>${x.title}</h4>
        <p class="muted-text">${x.org} • ${x.date}</p>
        ${x.no ? `<p class="muted-text">No: ${x.no}</p>` : ''}
        ${x.fileName ? `<p class="muted-text">File: ${x.fileName}</p>` : ''}
      </div>
    `).join('') : '<div class="card"><p class="muted-text">Belum ada sertifikat tersimpan.</p></div>';
    lucide.createIcons();
  }
  window.__delCert = (id) => {
    state.certificates = state.certificates.filter(x => x.id !== id);
    addActivity('Menghapus sertifikat');
    renderAll();
  };

  // Focus Timer
  function updateTimerUI() {
    const m = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
    const s = String(timerSeconds % 60).padStart(2, '0');
    document.getElementById('timer-display').textContent = `${m}:${s}`;
  }
  function renderFocusStats() {
    const today = new Date().toISOString().slice(0, 10);
    const todays = state.focusHistory.filter(h => h.date === today);
    document.getElementById('focus-sessions-today').textContent = todays.length;
    document.getElementById('focus-minutes-today').textContent = todays.reduce((a, b) => a + b.minutes, 0);
    document.getElementById('focus-history').innerHTML = state.focusHistory.length
      ? state.focusHistory.slice(0, 6).map(h => `<div class="list-item"><span>Sesi ${h.minutes} menit</span><span class="muted-text">${h.time}</span></div>`).join('')
      : '<p class="muted-text">Belum ada riwayat sesi fokus.</p>';
  }

  function renderProfileForm() {
    document.getElementById('prof-name').value = state.profile.name || '';
    document.getElementById('prof-email').value = state.profile.email || '';
    document.getElementById('prof-nim').value = state.profile.nim || '';
    document.getElementById('prof-semester').value = state.profile.semester || '';
    document.getElementById('prof-univ').value = state.profile.univ || '';
    document.getElementById('prof-faculty').value = state.profile.faculty || '';
    document.getElementById('prof-major').value = state.profile.major || '';
    document.getElementById('setting-sound').checked = !!state.sound;
  }

  function renderAll() {
    renderDashboard();
    renderTasks();
    renderCourses();
    renderCerts();
    renderFocusStats();
    renderProfileForm();
    applyTheme();
    lucide.createIcons();
  }

  // Events binding
  document.querySelectorAll('.nav-item, .profile-chip').forEach(b => b.addEventListener('click', () => switchView(b.dataset.view)));
  document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => switchView(b.dataset.goto)));
  document.getElementById('open-sidebar').onclick = () => {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebar-backdrop').classList.add('show');
  };
  document.getElementById('close-sidebar').onclick = document.getElementById('sidebar-backdrop').onclick = () => {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-backdrop').classList.remove('show');
  };

  document.getElementById('theme-toggle-btn').onclick = () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState(); applyTheme();
  };
  document.getElementById('setting-theme').onchange = (e) => {
    state.theme = e.target.value; saveState(); applyTheme();
  };
  document.getElementById('sound-toggle-btn').onclick = () => {
    state.sound = !state.sound; saveState(); renderProfileForm();
    toast(state.sound ? 'Suara diaktifkan' : 'Suara dimatikan');
  };
  document.getElementById('setting-sound').onchange = (e) => {
    state.sound = e.target.checked; saveState();
  };

  // Modals
  const openModal = id => document.getElementById(id).classList.add('open');
  const closeModal = id => document.getElementById(id).classList.remove('open');
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => closeModal(b.dataset.close));
  document.getElementById('btn-open-task-modal').onclick = () => openModal('modal-task');
  document.getElementById('btn-open-course-modal').onclick = () => openModal('modal-course');
  document.getElementById('btn-open-cert-modal').onclick = () => openModal('modal-cert');
  document.getElementById('btn-add-event').onclick = () => openModal('modal-event');

  document.getElementById('task-form').onsubmit = (e) => {
    e.preventDefault();
    const task = {
      id: Date.now().toString(),
      name: document.getElementById('task-name').value.trim(),
      desc: document.getElementById('task-desc').value.trim(),
      course: document.getElementById('task-course').value.trim(),
      lecturer: document.getElementById('task-lecturer').value.trim(),
      deadline: document.getElementById('task-deadline').value,
      priority: document.getElementById('task-priority').value,
      status: document.getElementById('task-status').value
    };
    state.tasks.push(task);
    addActivity(`Menambahkan tugas "${task.name}"`);
    e.target.reset(); closeModal('modal-task'); playChime(); toast('Tugas disimpan'); renderAll();
  };

  document.getElementById('course-form').onsubmit = (e) => {
    e.preventDefault();
    const c = {
      id: Date.now().toString(),
      name: document.getElementById('course-name').value.trim(),
      lecturer: document.getElementById('course-lecturer').value.trim(),
      schedule: document.getElementById('course-schedule').value.trim(),
      desc: document.getElementById('course-desc').value.trim()
    };
    state.courses.push(c);
    addActivity(`Menambahkan mata kuliah "${c.name}"`);
    e.target.reset(); closeModal('modal-course'); toast('Mata kuliah ditambahkan'); renderAll();
  };

  document.getElementById('cert-form').onsubmit = (e) => {
    e.preventDefault();
    const f = document.getElementById('cert-file').files[0];
    const cert = {
      id: Date.now().toString(),
      title: document.getElementById('cert-title').value.trim(),
      org: document.getElementById('cert-org').value.trim(),
      date: document.getElementById('cert-date').value,
      cat: document.getElementById('cert-cat').value,
      no: document.getElementById('cert-no').value.trim(),
      fileName: f ? f.name : ''
    };
    state.certificates.push(cert);
    addActivity(`Menyimpan sertifikat "${cert.title}"`);
    e.target.reset(); closeModal('modal-cert'); toast('Sertifikat disimpan'); renderAll();
  };

  document.getElementById('event-form').onsubmit = (e) => {
    e.preventDefault();
    state.events.push({
      id: Date.now().toString(),
      title: document.getElementById('event-title').value.trim(),
      date: document.getElementById('event-date').value,
      type: document.getElementById('event-type').value
    });
    addActivity('Menambahkan agenda kalender');
    e.target.reset(); closeModal('modal-event'); renderCalendar(); toast('Agenda ditambahkan');
  };

  document.getElementById('task-search').oninput = renderTasks;
  document.getElementById('task-filter-status').onchange = renderTasks;
  document.getElementById('cert-search').oninput = renderCerts;
  document.getElementById('cert-filter-cat').onchange = renderCerts;
  document.getElementById('cal-prev').onclick = () => { calDate.setMonth(calDate.getMonth() - 1); renderCalendar(); };
  document.getElementById('cal-next').onclick = () => { calDate.setMonth(calDate.getMonth() + 1); renderCalendar(); };

  document.querySelectorAll('#info-tabs .pill').forEach(p => {
    p.onclick = () => {
      document.querySelectorAll('#info-tabs .pill').forEach(x => x.classList.remove('active'));
      p.classList.add('active'); renderInfo(p.dataset.cat);
    };
  });

  // Focus controls
  document.querySelectorAll('[data-mode]').forEach(b => {
    b.onclick = () => {
      document.querySelectorAll('[data-mode]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      timerMode = b.dataset.mode;
      clearInterval(timerInterval); timerInterval = null;
      const mins = timerMode === 'focus' ? +document.getElementById('set-focus-min').value : timerMode === 'short' ? +document.getElementById('set-short-min').value : 15;
      timerSeconds = mins * 60; updateTimerUI();
    };
  });
  document.getElementById('timer-start').onclick = () => {
    if (timerInterval) return;
    timerInterval = setInterval(() => {
      if (timerSeconds > 0) { timerSeconds--; updateTimerUI(); }
      else {
        clearInterval(timerInterval); timerInterval = null; playChime();
        if (timerMode === 'focus') {
          state.focusHistory.unshift({ minutes: +document.getElementById('set-focus-min').value, date: new Date().toISOString().slice(0, 10), time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) });
          addActivity('Menyelesaikan 1 sesi Mode Fokus');
          renderFocusStats();
        }
        toast('Sesi selesai!');
      }
    }, 1000);
  };
  document.getElementById('timer-pause').onclick = () => { clearInterval(timerInterval); timerInterval = null; };
  document.getElementById('timer-reset').onclick = () => {
    clearInterval(timerInterval); timerInterval = null;
    timerSeconds = (+document.getElementById('set-focus-min').value || 25) * 60; updateTimerUI();
  };

  // AI Assistant placeholder handler
  const chatForm = document.getElementById('chat-form');
  const appendChat = (text, who) => {
    const b = document.createElement('div');
    b.className = `chat-bubble ${who}`; b.textContent = text;
    const box = document.getElementById('chat-messages');
    box.appendChild(b); box.scrollTop = box.scrollHeight;
  };
  chatForm.onsubmit = (e) => {
    e.preventDefault();
    const val = document.getElementById('chat-input').value.trim();
    if (!val) return;
    appendChat(val, 'user');
    document.getElementById('chat-input').value = '';
    setTimeout(() => appendChat('Status: API AI backend (Supabase Edge Function) belum dihubungkan. Pesanmu sudah tercatat di antarmuka — setelah backend aktif, jawaban AI akan muncul di sini.', 'bot'), 350);
  };
  document.querySelectorAll('.chip').forEach(c => c.onclick = () => {
    document.getElementById('chat-input').value = c.dataset.prompt;
    chatForm.dispatchEvent(new Event('submit'));
  });

  // Profile & Backup
  document.getElementById('profile-form').onsubmit = (e) => {
    e.preventDefault();
    state.profile = {
      name: document.getElementById('prof-name').value.trim(),
      email: document.getElementById('prof-email').value.trim(),
      nim: document.getElementById('prof-nim').value.trim(),
      semester: document.getElementById('prof-semester').value.trim(),
      univ: document.getElementById('prof-univ').value.trim(),
      faculty: document.getElementById('prof-faculty').value.trim(),
      major: document.getElementById('prof-major').value.trim()
    };
    saveState(); addActivity('Memperbarui profil mahasiswa'); renderDashboard(); toast('Profil disimpan');
  };
  document.getElementById('btn-export-data').onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'tugasku-2-backup.json'; a.click();
  };
  document.getElementById('btn-reset-data').onclick = () => {
    if (!confirm('Hapus semua data lokal Tugasku 2.0?')) return;
    localStorage.removeItem(STORAGE_KEY); state = structuredClone(defaultState); renderAll(); toast('Data direset');
  };

  // Init
  renderInfo('Semua');
  renderAll();
  setTimeout(() => {
    document.getElementById('splash-screen').classList.add('hide');
  }, 2200);
})();
