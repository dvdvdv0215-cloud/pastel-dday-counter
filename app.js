document.addEventListener('DOMContentLoaded', () => {
    // --- Views ---
    const viewMain = document.getElementById('view-main');
    const viewAdd = document.getElementById('view-add');
    const viewDetail = document.getElementById('view-detail');

    // --- Buttons ---
    const addEventFab = document.getElementById('addEventFab');
    const navAddEventBtn = document.getElementById('navAddEventBtn');
    const addBackBtn = document.getElementById('addBackBtn');
    const detailBackBtn = document.getElementById('detailBackBtn');
    const addBtn = document.getElementById('addBtn');
    const detailDeleteBtn = document.getElementById('detailDeleteBtn');

    // --- Data Rendering Targets ---
    const heroCardContainer = document.getElementById('heroCardContainer');
    const ddayGridList = document.getElementById('ddayGridList');
    
    // --- Input Elements ---
    const newEventName = document.getElementById('newEventName');
    const calendarGrid = document.getElementById('calendarGrid');
    const calendarMonthYear = document.getElementById('calendarMonthYear');
    const themeBtns = document.querySelectorAll('.theme-btn');

    // --- State ---
    let ddays = JSON.parse(localStorage.getItem('ddays')) || [];
    let selectedDate = null;
    let selectedTheme = 'purple';
    let currentDetailId = null;

    // --- Theme Mapping ---
    const THEME_MAP = {
        'purple': {
            card: 'bg-primary-container text-on-primary-container',
            chip: 'bg-on-primary-container/10 text-primary-dim',
            icon: 'text-primary'
        },
        'pink': {
            card: 'bg-secondary-container text-on-secondary-container',
            chip: 'bg-on-secondary-container/10 text-secondary-dim',
            icon: 'text-secondary'
        },
        'blue': {
            card: 'bg-tertiary-container text-on-tertiary-container',
            chip: 'bg-on-tertiary-container/10 text-tertiary-dim',
            icon: 'text-tertiary'
        },
        'green': {
            card: 'bg-[#e8f5e9] text-[#2e7d32]',
            chip: 'bg-[#2e7d32]/10 text-[#2e7d32]',
            icon: 'text-[#2e7d32]'
        },
        'yellow': {
            card: 'bg-[#fff8e1] text-[#f57f17]',
            chip: 'bg-[#f57f17]/10 text-[#f57f17]',
            icon: 'text-[#f57f17]'
        },
        'orange': {
            card: 'bg-[#fff3e0] text-[#e65100]',
            chip: 'bg-[#e65100]/10 text-[#e65100]',
            icon: 'text-[#e65100]'
        }
    };

    // --- Initialization ---
    initHeaderDate();
    ensureDataIntegrity();
    renderMainView();

    /* =========================================================
       Navigation & View Toggling
    ========================================================= */
    function showView(viewParam) {
        viewMain.classList.add('hidden');
        viewAdd.classList.add('hidden');
        viewDetail.classList.add('hidden');
        
        // Remove animation styles from main if present
        viewMain.style.transform = '';
        viewMain.style.opacity = '1';

        viewParam.classList.remove('hidden');
        window.scrollTo({ top: 0, behavior: 'instant' });
    }

    addEventFab.addEventListener('click', openAddMenu);
    navAddEventBtn.addEventListener('click', openAddMenu);
    
    function openAddMenu() {
        showView(viewAdd);
        const today = new Date();
        initCalendar(today.getFullYear(), today.getMonth());
        selectDate(today);
        newEventName.value = '';
    }

    addBackBtn.addEventListener('click', () => {
        showView(viewMain);
    });

    detailBackBtn.addEventListener('click', () => {
        showView(viewMain);
    });

    /* =========================================================
       Main View Rendering
    ========================================================= */
    function initHeaderDate() {
        const options = { weekday: 'long', month: 'long', day: 'numeric' };
        document.getElementById('headerDate').textContent = new Date().toLocaleDateString('en-US', options);
    }

    function renderMainView() {
        heroCardContainer.innerHTML = '';
        ddayGridList.innerHTML = '';

        if (ddays.length === 0) {
            ddayGridList.innerHTML = `<div class="text-center opacity-50 py-10">No events yet. Create one!</div>`;
            return;
        }

        // Sort by closest date
        const sortedDays = [...ddays].sort((a, b) => new Date(a.date) - new Date(b.date));
        
        // Filter future vs past
        const today = new Date();
        today.setHours(0,0,0,0);
        
        const futureEvents = sortedDays.filter(d => new Date(d.date) >= today);
        const pastEvents = sortedDays.filter(d => new Date(d.date) < today);

        // Find closest future event for Hero
        let heroEvent = null;
        let remainingList = [];

        if (futureEvents.length > 0) {
            heroEvent = futureEvents[0];
            remainingList = [...futureEvents.slice(1), ...pastEvents];
        } else {
            heroEvent = pastEvents[0];
            remainingList = pastEvents.slice(1);
        }

        renderHeroCard(heroEvent);
        
        remainingList.forEach(item => {
            renderGridCard(item);
        });
    }

    function renderHeroCard(item) {
        if (!item) return;
        const dInfo = calculateDdayInfo(item.date);
        
        heroCardContainer.innerHTML = `
            <div class="bg-primary-container text-on-primary-container p-8 rounded-lg countdown-shadow overflow-hidden relative transition-transform hover:scale-[1.01]" onclick="openDetail('${item.id}')">
                <div class="absolute -right-12 -top-12 opacity-10">
                    <span class="material-symbols-outlined text-[12rem]" style="font-variation-settings: 'FILL' 1;">flight_takeoff</span>
                </div>
                <div class="flex flex-col md:flex-row md:items-end justify-between relative z-10">
                    <div>
                        <span class="text-[0.75rem] font-bold uppercase tracking-widest opacity-70 mb-2 block">Next Up</span>
                        <h2 class="text-3xl font-extrabold leading-tight mb-1">${item.name}</h2>
                        <p class="text-sm font-medium opacity-80">${formatDate(item.date)}</p>
                    </div>
                    <div class="mt-6 md:mt-0 flex flex-col md:items-end">
                        <span class="text-[3.5rem] font-black leading-none tracking-tighter">${dInfo.badge}</span>
                        <span class="text-[0.75rem] font-bold uppercase tracking-widest opacity-70">${dInfo.isPast ? 'Days Passed' : 'Days Remaining'}</span>
                    </div>
                </div>
            </div>
        `;
    }

    function renderGridCard(item) {
        const dInfo = calculateDdayInfo(item.date);
        const theme = THEME_MAP[item.theme] || THEME_MAP['purple'];
        
        let cardHtml = '';
        if (dInfo.isPast) {
            // Past Event Style
            cardHtml = `
                <div class="bg-surface-container-high text-on-surface p-6 rounded-DEFAULT border-l-4 border-error/40 flex justify-between items-center opacity-80 grayscale-[0.2] cursor-pointer hover:translate-y-[-2px] transition-transform" onclick="openDetail('${item.id}')">
                    <div class="flex flex-col gap-1">
                        <h3 class="text-xl font-bold italic">${item.name}</h3>
                        <p class="text-xs font-semibold opacity-60">${formatDate(item.date)}</p>
                    </div>
                    <div class="text-right">
                        <div class="text-[2.5rem] font-extrabold leading-none text-error">${dInfo.badge}</div>
                        <div class="text-[10px] font-bold uppercase tracking-widest opacity-60">Days Passed</div>
                    </div>
                </div>
            `;
        } else {
            // Future/Today Event Style
            cardHtml = `
                <div class="${theme.card} p-6 rounded-DEFAULT countdown-shadow flex justify-between items-center transition-all hover:translate-y-[-4px] cursor-pointer" onclick="openDetail('${item.id}')">
                    <div class="flex flex-col gap-1">
                        <h3 class="text-xl font-bold">${item.name}</h3>
                        <p class="text-xs font-semibold opacity-60">${formatDate(item.date)}</p>
                        <div class="mt-2 text-left">
                            <span class="inline-flex items-center px-3 py-1 rounded-full ${theme.chip} text-[9px] font-black uppercase tracking-widest">Event</span>
                        </div>
                    </div>
                    <div class="text-right">
                        <div class="text-[2.5rem] font-extrabold leading-none ${theme.icon}">${dInfo.badge}</div>
                        <div class="text-[10px] font-bold uppercase tracking-widest opacity-60">Days Left</div>
                    </div>
                </div>
            `;
        }
        
        const wrap = document.createElement('div');
        wrap.innerHTML = cardHtml.trim();
        ddayGridList.appendChild(wrap.firstChild);
    }

    /* =========================================================
       Detail View Logic
    ========================================================= */
    window.openDetail = function(id) {
        currentDetailId = id;
        const item = ddays.find(d => d.id === id);
        if(!item) return;

        const dInfo = calculateDdayInfo(item.date);
        
        document.getElementById('detailTitle').textContent = item.name;
        document.getElementById('detailDate').textContent = formatDate(item.date);
        document.getElementById('detailDdayBig').textContent = dInfo.badge;

        if (dInfo.isPast) {
            document.getElementById('detailStatusText').textContent = 'Passed Since';
            document.getElementById('progressSection').style.display = 'none'; // Hide progress for past events
        } else {
            document.getElementById('detailStatusText').textContent = 'Coming Up In';
            document.getElementById('progressSection').style.display = 'block';
            
            // Calculate fake progress based on an arbitrary creation date, 
            // since we don't store creation date, let's just make it visually pleasing
            // Or roughly estimate 100 days total
            let percent = 100;
            if (dInfo.diffDays > 0) {
                // If it's more than 365 days, cap the visual
                const basis = Math.max(30, dInfo.diffDays * 1.5); 
                percent = Math.floor(((basis - dInfo.diffDays) / basis) * 100);
            }
            if(percent > 100) percent = 100;
            if(percent < 0) percent = 0;

            document.getElementById('detailProgressText').textContent = `${percent}%`;
            
            // Allow CSS transition to fire
            setTimeout(() => {
                document.getElementById('detailProgressBar').style.width = `${percent}%`;
            }, 100);

            // Set stats correctly for future
            const months = Math.floor(dInfo.diffDays / 30);
            const weeks = Math.floor((dInfo.diffDays % 30) / 7);
            const days = (dInfo.diffDays % 30) % 7;

            document.getElementById('detailStats1').textContent = months.toString().padStart(2, '0');
            document.getElementById('detailStats2').textContent = weeks.toString().padStart(2, '0');
            document.getElementById('detailStats3').textContent = days.toString().padStart(2, '0');
        }

        showView(viewDetail);
    };

    detailDeleteBtn.addEventListener('click', () => {
        if(confirm('이 일정을 삭제하시겠습니까?')) {
            ddays = ddays.filter(d => d.id !== currentDetailId);
            saveData();
            renderMainView();
            showView(viewMain);
        }
    });

    /* =========================================================
       Add View - Calendar & Form Logic
    ========================================================= */
    function initCalendar(year, month) {
        calendarGrid.innerHTML = '';
        const firstDay = new Date(year, month, 1).getDay(); 
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        
        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        calendarMonthYear.textContent = `${monthNames[month]} ${year}`;

        for (let i = 0; i < firstDay; i++) {
            const emptyCell = document.createElement('div');
            emptyCell.className = 'day-cell empty';
            calendarGrid.appendChild(emptyCell);
        }

        for (let i = 1; i <= daysInMonth; i++) {
            const cell = document.createElement('div');
            cell.className = 'day-cell';
            cell.textContent = i;
            
            if (selectedDate && 
                selectedDate.getDate() === i && 
                selectedDate.getMonth() === month && 
                selectedDate.getFullYear() === year) {
                cell.classList.add('selected');
            }

            cell.addEventListener('click', () => {
                selectDate(new Date(year, month, i));
                initCalendar(year, month);
            });
            calendarGrid.appendChild(cell);
        }
    }

    function selectDate(dateObj) {
        selectedDate = dateObj;
    }

    // Theme logic
    themeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            themeBtns.forEach(b => {
                b.classList.remove('active');
                b.style.boxShadow = 'none';
                b.classList.remove('ring-2', 'ring-offset-4');
            });
            btn.classList.add('active');
            btn.classList.add('ring-2', 'ring-offset-4');
            selectedTheme = btn.getAttribute('data-theme');
        });
    });

    addBtn.addEventListener('click', () => {
        const name = newEventName.value.trim();
        if (!name) return alert('Please enter the occasion name.');
        if (!selectedDate) return alert('Please select a date.');

        const dateStr = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2,'0')}-${String(selectedDate.getDate()).padStart(2,'0')}`;
        
        ddays.push({
            id: 'id_' + Date.now(),
            name: name,
            date: dateStr,
            theme: selectedTheme || 'purple'
        });

        saveData();
        renderMainView();
        showView(viewMain);
    });

    /* =========================================================
       Utilities
    ========================================================= */
    function calculateDdayInfo(targetDateStr) {
        const today = new Date();
        today.setHours(0,0,0,0);
        const target = new Date(targetDateStr);
        target.setHours(0,0,0,0);
        
        const diffTime = target.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays > 0) return { badge: `D-${diffDays}`, diffDays: diffDays, isPast: false };
        if (diffDays === 0) return { badge: 'D-Day', diffDays: 0, isPast: false };
        return { badge: `D+${Math.abs(diffDays)}`, diffDays: Math.abs(diffDays), isPast: true };
    }

    function formatDate(dateStr) {
        const d = new Date(dateStr);
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        return d.toLocaleDateString('en-US', options);
    }

    function saveData() {
        localStorage.setItem('ddays', JSON.stringify(ddays));
    }

    function ensureDataIntegrity() {
        let changed = false;
        ddays.forEach((item, idx) => {
            if(!item.id) { item.id = 'old_' + idx; changed = true; }
            if(!item.theme) { item.theme = 'purple'; changed = true; }
        });
        if(changed) saveData();
    }
});
