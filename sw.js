(() => {
  // PENGAMAN 1: Pastikan layar opening PASTI tertutup dalam 2 detik
  const hideSplash = () => {
    const sp = document.getElementById('splash-screen');
    if (sp) {
      sp.classList.add('hide');
      sp.style.opacity = '0';
      sp.style.visibility = 'hidden';
      sp.style.pointerEvents = 'none';
    }
  };
  setTimeout(hideSplash, 2000);

  // Helper aman untuk ikon Lucide
  const refreshIcons = () => {
    try {
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    } catch (e) {}
  };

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

  function safeClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...defaultState, ...JSON.parse(saved) } : safeClone(defaultState);
    } catch {
      return safeClone(defaultState);
    }
  }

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

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function addActivity(text) {
    state.activity.unshift({ text, time: new Date().toLocaleString('id-ID') });
    state.activity = state.activity.slice(0, 8);
    saveState();
  }

  function toast(msg) {
    const c = document.getElementById('toast-container');
    if (!c) return;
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

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme || 'dark');
    const sel = document.getElementById('setting-theme');
    if (sel) sel.value = state.theme || 'dark';
    const btn = document.getElementById('theme-toggle-btn');
    if (btn) {
      const icon = state.theme === 'dark' ? 'sun' : 'moon';
      btn.innerHTML = `<i data-lucide="${icon}"></i>`;
    }
    refreshIcons();
  }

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
    const pt = document.getElementById('page-title');
    const ps = document.getElementById('page-subtitle');
    if (pt) pt.textContent = t;
    if (ps) ps.textContent = s;
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebar-backdrop')?.classList.remove('show');
    if (view === 'calendar') renderCalendar();
  }

  function renderDashboard() {
    const h = new Date().getHours();
    const greet = h < 11 ? 'Selamat pagi,' : h < 15 ? 'Selamat siang,' : h < 18 ? 'Selamat sore,' : 'Selamat malam,';
    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

    setText('greeting-text', greet);
    setText('hero-name', state.profile.name || 'Mahasiswa');
    setText('hero-meta', `${state.profile.major || 'Program Studi'} • ${state.profile.univ || 'Universitas'}`);
    setText('topbar-name', (state.profile.name || 'M').split(' ')[0]);
    setText('topbar-avatar', (state.profile.name || 'M')[0].toUpperCase());

    const total = state.tasks.length;
    const done = state.tasks.filter(t => t.status === 'Selesai').length;
    const upcoming = state.tasks.filter(t => t.status !== 'Selesai').length;
    const pct = total ? Math.round((done / total) * 100) : 0;

    setText('stat-total', total);
    setText('stat-done', done);
    setText('stat-upcoming', upcoming);
    setText('stat-certs', state.certificates.length);
    setText('nav-task-count', upcoming);
    setText('completion-pct', `${pct}%`);
    const fill = document.getElementById('progress-fill');
    if (fill) fill.style.width = `${pct}%`;
    setText('progress-caption', total ? `${done} dari ${total} tugas telah selesai.` : 'Belum ada tugas. Mulai tambahkan tugas pertamamu.');

    const dl = document.getElementById('dashboard-deadlines');
    if (dl) {
      const pending = state.tasks.filter(t => t.status !== 'Selesai').sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 4);
      dl.innerHTML = pending.length
        ? pending.map(t => `<div class="list-item"><div><strong>${t.name}</strong><div class="muted-text">${t.course || 'Umum'} • ${t.deadline}</div></div><span class="badge">${t.priority}</span></div>`).join('')
        : '<p class="muted-text">Tidak ada deadline aktif.</p>';
    }

    const dc = document.getElementById('dashboard-courses');
    if (dc) {
      dc.innerHTML = state.courses.length
        ? state.courses.slice(0, 4).map(c => `<div class="list-item"><div><strong>${c.name}</strong><div class="muted-text">${c.lecturer || '-'}</div></div><span class="badge ok">${c.schedule || 'Terjadwal'}</span></div>`).join('')
        : '<p class="muted-text">Belum ada mata kuliah ditambahkan.</p>';
    }

    const da = document.getElementById('dashboard-activity');
    if (da) {
      da.innerHTML = state.activity.length
        ? state.activity.slice(0, 5).map(a => `<div class="list-item"><span>${a.text}</span><span class="muted-text">${a.time}</span></div>`).join('')
        : '<p class="muted-text">Belum ada aktivitas.</p>';
    }
  }

  function renderTasks() {
    const q = (document.getElementById('task-search')?.value || '').toLowerCase();
    const f = document.getElementById('task-filter-status')?.value || 'all';
    const list = state.tasks.filter(t => {
      const matchQ = `${t.name} ${t.course} ${t.lecturer}`.toLowerCase().includes(q);
      const matchF = f === 'all' || t.status === f;
      return matchQ && matchF;
    });

    const c = document.getElementById('tasks-container');
    if (!c) return;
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

  function renderCourses() {
    const c = document.getElementById('courses-container');
    const dl = document.getElementById('course-datalist');
    if (dl) dl.innerHTML = state.courses.map(x => `<option value="${x.name}">`).join('');
    if (!c) return;
    c.innerHTML = state.courses.length ? state.courses.map(x => `
      <div class="card">
        <div class="card-header"><h4>${x.name}</h4><button class="icon-btn" onclick="window.__delCourse('${x.id}')"><i data-lucide="trash-2"></i></button></div>
        <p class="muted-text"><strong>Dosen:</strong> ${x.lecturer || '-'}</p>
        <p class="muted-text"><strong>Jadwal:</strong> ${x.schedule || '-'}</p>
        <p class="muted-text" style="margin-top:6px">${x.desc || ''}</p>
      </div>
    `).join('') : '<div class="card"><p class="muted-text">Belum ada mata kuliah. Klik "Tambah Mata Kuliah".</p></div>';
    refreshIcons();
  }
  window.__delCourse = (id) => {
    state.courses = state.courses.filter(x => x.id !== id);
    addActivity('Menghapus mata kuliah');
    renderAll();
  };

  function renderCalendar() {
    const y = calDate.getFullYear(), m = calDate.getMonth();
    const lbl = document.getElementById('cal-month-label');
    if (lbl) lbl.textContent = calDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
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
    const grid = document.getElementById('calendar-grid');
    if (grid) grid.innerHTML = html;

    const monthKey = `${y}-${String(m + 1).padStart(2, '0')}`;
    const items = [
      ...state.events.filter(e => e.date.startsWith(monthKey)).map(e => ({ title: e.title, date: e.date, type: e.type })),
      ...state.tasks.filter(t => t.deadline.startsWith(monthKey)).map(t => ({ title: `Deadline: ${t.name}`, date: t.deadline, type: 'Tugas' }))
    ].sort((a, b) => a.date.localeCompare(b.date));

    const el = document.getElementById('calendar-events-list');
    if (el) {
      el.innerHTML = items.length
        ? items.map(i => `<div class="list-item"><div><strong>${i.title}</strong><div class="muted-text">${i.date}</div></div><span class="badge">${i.type}</span></div>`).join('')
        : '<p class="muted-text">Belum ada agenda bulan ini.</p>';
    }
  }

  function renderInfo(cat = 'Semua') {
    const c = document.getElementById('info-container');
    if (!c) return;
    const list = cat === 'Semua' ? OFFICIAL_PORTALS : OFFICIAL_PORTALS.filter(i => i.cat === cat);
    c.innerHTML = list.map(i => `
      <div class="card">
        <div class="card-header"><span class="badge">${i.cat}</span><span class="badge ok">Resmi</span></div>
        <h4>${i.title}</h4>
        <p class="muted-text" style="margin:6px 0">${i.desc}</p>
        <p class="muted-text"><strong>Sumber:</strong> ${i.org}</p>
        <a href="${i.url}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="margin-top:12px;text-decoration:none">Kunjungi Portal Resmi</a>
      </div>
    `).join('');
  }

  function renderCerts() {
    const c = document.getElementById('certs-container');
    if (!c) return;
    const q = (document.getElementById('cert-search')?.value || '').toLowerCase();
    const cat = document.getElementById('cert-filter-cat')?.value || 'all';
    const list = state.certificates.filter(x => {
      const mQ = `${x.title} ${x.org} ${x.no || ''}`.toLowerCase().includes(q);
      const mC = cat === 'all' || x.cat === cat;
      return mQ && mC;
    });
    c.innerHTML = list.length ? list.map(x => `
      <div class="card">
        <div class="card-header"><span class="badge ok">${x.cat}</span><button class="icon-btn" onclick="window.__delCert('${x.id}')"><i data-lucide="trash-2"></i></button></div>
        <h4>${x.title}</h4>
        <p class="muted-text">${x.org} • ${x.date}</p>
        ${x.no ? `<p class="muted-text">No: ${x.no}</p>` : ''}
        ${x.fileName ? `<p class="muted-text">File: ${x.fileName}</p>` : ''}
      </div>
    `).join('') : '<div class="card"><p class="muted-text">Belum ada sertifikat tersimpan.</p></div>';
    refreshIcons();
  }
  window.__delCert = (id) => {
    state.certificates = state.certificates.filter(x => x.id !== id);
    addActivity('Menghapus sertifikat');
    renderAll();
  };

  function updateTimerUI() {
    const el = document.getElementById('timer-display');
    if (!el) return;
    const m = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
    const s = String(timerSeconds % 60).padStart(2, '0');
    el.textContent = `${m}:${s}`;
  }

  function renderFocusStats() {
    const today = new Date().toISOString().slice(0, 10);
    const todays = state.focusHistory.filter(h => h.date === today);
    const st = document.getElementById('focus-sessions-today');
    const mt = document.getElementById('focus-minutes-today');
    const fh = document.getElementById('focus-history');
    if (st) st.textContent = todays.length;
    if (mt) mt.textContent = todays.reduce((a, b) => a + b.minutes, 0);
    if (fh) {
      fh.innerHTML = state.focusHistory.length
        ? state.focusHistory.slice(0, 6).map(h => `<div class="list-item"><span>Sesi ${h.minutes} menit</span><span class="muted-text">${h.time}</span></div>`).join('')
        : '<p class="muted-text">Belum ada riwayat sesi fokus.</p>';
    }
  }

  function renderProfileForm() {
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    setVal('prof-name', state.profile.name);
    setVal('prof-email', state.profile.email);
    setVal('prof-nim', state.profile.nim);
    setVal('prof-semester', state.profile.semester);
    setVal('prof-univ', state.profile.univ);
    setVal('prof-faculty', state.profile.faculty);
    setVal('prof-major', state.profile.major);
    const snd = document.getElementById('setting-sound');
    if (snd) snd.checked = !!state.sound;
  }

  function renderAll() {
    renderDashboard();
    renderTasks();
    renderCourses();
    renderCerts();
    renderFocusStats();
    renderProfileForm();
    applyTheme();
    refreshIcons();
  }

  // Event listeners
  document.querySelectorAll('.nav-item, .profile-chip').forEach(b => b.addEventListener('click', () => switchView(b.dataset.view)));
  document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => switchView(b.dataset.goto)));
  document.getElementById('open-sidebar')?.addEventListener('click', () => {
    document.getElementById('sidebar')?.classList.add('open');
    document.getElementById('sidebar-backdrop')?.classList.add('show');
  });
  const closeSidebar = () => {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebar-backdrop')?.classList.remove('show');
  };
  document.getElementById('close-sidebar')?.addEventListener('click', closeSidebar);
  document.getElementById('sidebar-backdrop')?.addEventListener('click', closeSidebar);

  document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState(); applyTheme();
  });
  document.getElementById('setting-theme')?.addEventListener('change', (e) => {
    state.theme = e.target.value; saveState(); applyTheme();
  });
  document.getElementById('sound-toggle-btn')?.addEventListener('click', () => {
    state.sound = !state.sound; saveState(); renderProfileForm();
    toast(state.sound ? 'Suara diaktifkan' : 'Suara dimatikan');
  });
  document.getElementById('setting-sound')?.addEventListener('change', (e) => {
    state.sound = e.target.checked; saveState();
  });

  const openModal = id => document.getElementById(id)?.classList.add('open');
  const closeModal = id => document.getElementById(id)?.classList.remove('open');
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closeModal(b.dataset.close)));
  document.getElementById('btn-open-task-modal')?.addEventListener('click', () => openModal('modal-task'));
  document.getElementById('btn-open-course-modal')?.addEventListener('click', () => openModal('modal-course'));
  document.getElementById('btn-open-cert-modal')?.addEventListener('click', () => openModal('modal-cert'));
  document.getElementById('btn-add-event')?.addEventListener('click', () => openModal('modal-event'));

  document.getElementById('task-form')?.addEventListener('submit', (e) => {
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
  });

  document.getElementById('course-form')?.addEventListener('submit', (e) => {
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
  });

  document.getElementById('cert-form')?.addEventListener('submit', (e) => {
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
  });

  document.getElementById('event-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.events.push({
      id: Date.now().toString(),
      title: document.getElementById('event-title').value.trim(),
      date: document.getElementById('event-date').value,
      type: document.getElementById('event-type').value
    });
    addActivity('Menambahkan agenda kalender');
    e.target.reset(); closeModal('modal-event'); renderCalendar(); toast('Agenda ditambahkan');
  });

  document.getElementById('task-search')?.addEventListener('input', renderTasks);
  document.getElementById('task-filter-status')?.addEventListener('change', renderTasks);
  document.getElementById('cert-search')?.addEventListener('input', renderCerts);
  document.getElementById('cert-filter-cat')?.addEventListener('change', renderCerts);
  document.getElementById('cal-prev')?.addEventListener('click', () => { calDate.setMonth(calDate.getMonth() - 1); renderCalendar(); });
  document.getElementById('cal-next')?.addEventListener('click', () => { calDate.setMonth(calDate.getMonth() + 1); renderCalendar(); });

  document.querySelectorAll('#info-tabs .pill').forEach(p => {
    p.addEventListener('click', () => {
      document.querySelectorAll('#info-tabs .pill').forEach(x => x.classList.remove('active'));
      p.classList.add('active'); renderInfo(p.dataset.cat);
    });
  });

  document.querySelectorAll('[data-mode]').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('[data-mode]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      timerMode = b.dataset.mode;
      clearInterval(timerInterval); timerInterval = null;
      const mins = timerMode === 'focus' ? +document.getElementById('set-focus-min').value : timerMode === 'short' ? +document.getElementById('set-short-min').value : 15;
      timerSeconds = mins * 60; updateTimerUI();
    });
  });
  document.getElementById('timer-start')?.addEventListener('click', () => {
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
  });
  document.getElementById('timer-pause')?.addEventListener('click', () => { clearInterval(timerInterval); timerInterval = null; });
  document.getElementById('timer-reset')?.addEventListener('click', () => {
    clearInterval(timerInterval); timerInterval = null;
    timerSeconds = (+document.getElementById('set-focus-min').value || 25) * 60; updateTimerUI();
  });

  const chatForm = document.getElementById('chat-form');
  const appendChat = (text, who) => {
    const b = document.createElement('div');
    b.className = `chat-bubble ${who}`; b.textContent = text;
    const box = document.getElementById('chat-messages');
    if (box) { box.appendChild(b); box.scrollTop = box.scrollHeight; }
  };
  chatForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = document.getElementById('chat-input');
    const val = (inp?.value || '').trim();
    if (!val) return;
    appendChat(val, 'user');
    inp.value = '';
    setTimeout(() => appendChat('Status: API AI backend (Supabase Edge Function) belum dihubungkan. Pesanmu sudah tercatat di antarmuka — setelah backend aktif, jawaban AI akan muncul di sini.', 'bot'), 350);
  });
  document.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => {
    const inp = document.getElementById('chat-input');
    if (inp && chatForm) { inp.value = c.dataset.prompt; chatForm.dispatchEvent(new Event('submit')); }
  }));

  document.getElementById('profile-form')?.addEventListener('submit', (e) => {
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
  });

  document.getElementById('btn-export-data')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'tugasku-2-backup.json'; a.click();
  });

  document.getElementById('btn-reset-data')?.addEventListener('click', () => {
    if (!confirm('Hapus semua data lokal Tugasku 2.0?')) return;
    localStorage.removeItem(STORAGE_KEY); state = safeClone(defaultState); renderAll(); toast('Data direset');
  });

  // Jalankan inisialisasi secara aman
  try {
    renderInfo('Semua');
    renderAll();
  } catch (e) {
    console.error('Init error:', e);
  }
})();
