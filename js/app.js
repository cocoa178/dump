document.addEventListener('DOMContentLoaded', function() {
    lucide.createIcons();

    // --- State ---
    var state = {
        currentScreen: 'list',
        memos: [
            { id: 1, title: "회의 내용 정리", body: "다음주까지 시안 1차\n클라이언트 피드백 반영", folder: "업무", time: "오늘 16:58", mood: null, type: "memo" },
            { id: 2, title: "오늘 좀 괜찮았다", body: "점심에 라멘 먹었는데 10점 만점에 10점.", folder: "메모", time: "오늘 16:58", mood: 3, type: "realtime" },
            { id: 3, title: null, body: null, folder: "Realtime", time: "오늘 03:22", mood: 2, type: "realtime" },
            { id: 4, title: "How to focus deeply", body: "youtube.com", folder: "링크", time: "어제 14:30", mood: null, type: "link" },
            { id: 5, title: "운동 루틴 정리", body: "월: 상체\n수: 하체\n금: 유산소", folder: "메모", time: "어제 09:15", mood: null, type: "memo" },
            { id: 6, title: "장 볼 것", body: "우유, 계란, 양파, 두부", folder: "할 일", time: "3일 전", mood: null, type: "todo" },
            { id: 7, title: "클라이언트 미팅 준비", body: "포트폴리오 업데이트\n견적서 재발송", folder: "업무", time: "3일 전", mood: null, type: "memo" },
            { id: 8, title: "맛집 리스트", body: "라멘 도쿄, 스시 오마카세, 파스타", folder: "메모", time: "이전 7일", mood: 4, type: "realtime" }
        ],
        folders: ["업무", "Realtime", "할 일", "링크", "메모"],
        currentFolder: 'all',
        listView: 'group',
        collectView: 'media',
        currentMemo: null,
        tempMood: 3
    };

    // --- DOM ---
    var screens = {
        list: document.getElementById('screen-list'),
        collect: document.getElementById('screen-collect')
    };
    var memoEditor = document.getElementById('memo-editor');
    var moodBadge = document.getElementById('memo-mood-badge');
    var memoDate = document.getElementById('memo-date');
    var moodSlider = document.getElementById('mood-slider');
    var moodLabel = document.getElementById('mood-label');
    var moodModal = document.getElementById('modal-mood');
    var listGroups = document.getElementById('list-groups');
    var listTimeline = document.getElementById('list-timeline');
    var memoCountLabel = document.getElementById('memo-count');
    var collectMedia = document.getElementById('collect-media');
    var collectReport = document.getElementById('collect-report');

    // --- Set current time ---
    function updateDate() {
        var now = new Date();
        var y = now.getFullYear();
        var m = now.getMonth() + 1;
        var d = now.getDate();
        var h = String(now.getHours()).padStart(2, '0');
        var min = String(now.getMinutes()).padStart(2, '0');
        memoDate.textContent = y + '년 ' + m + '월 ' + d + '일 ' + h + ':' + min;
    }
    updateDate();

    // --- Navigation ---
    function navigateTo(name) {
        state.currentScreen = name;
        var mainScreens = document.querySelectorAll('.main-content .screen');
        mainScreens.forEach(function(s) { s.classList.remove('screen--active'); });
        
        if (name === 'list' || name === 'memo') {
            document.getElementById('screen-list').classList.add('screen--active');
        } else if (name === 'collect') {
            document.getElementById('screen-collect').classList.add('screen--active');
        }
        
        if (name === 'list') renderList();
        if (name === 'collect') renderCollect();
    }

    // --- Sidebar Folder Selection ---
    document.querySelectorAll('.sidebar__item').forEach(function(item) {
        item.addEventListener('click', function() {
            document.querySelectorAll('.sidebar__item').forEach(function(el) { el.classList.remove('sidebar__item--active'); });
            this.classList.add('sidebar__item--active');
            
            var folder = this.getAttribute('data-folder');
            state.currentFolder = folder;
            
            // On desktop, clicking a folder always shows the list
            navigateTo('list');
            renderList();
        });
    });

    var btnGotoList = document.getElementById('btn-goto-list');
    if (btnGotoList) btnGotoList.addEventListener('click', function() { navigateTo('list'); });
    document.getElementById('btn-tab-list').addEventListener('click', function() { navigateTo('list'); });
    document.getElementById('btn-tab-list-back').addEventListener('click', function() { navigateTo('list'); });
    document.getElementById('btn-tab-collect').addEventListener('click', function() { navigateTo('collect'); });
    document.getElementById('btn-new-memo').addEventListener('click', function() {
        state.currentMemo = null;
        memoEditor.value = '';
        moodBadge.classList.add('memo__badge--hidden');
        document.getElementById('memo-checklist').style.display = 'none';
        updateDate();

        // Open memo modal on desktop
        if (window.innerWidth >= 768) {
            document.getElementById('memo-modal').classList.add('memo-modal--active');
        }
    });

    // --- Mood Modal ---
    var btnOpenMood = document.getElementById('btn-open-mood');
    if (btnOpenMood) {
        btnOpenMood.addEventListener('click', function() {
            moodModal.classList.add('mood-modal--active');
        });
    }
    document.getElementById('btn-mood-cancel').addEventListener('click', function() {
        moodModal.classList.remove('mood-modal--active');
    });
    document.getElementById('modal-mood-overlay').addEventListener('click', function() {
        moodModal.classList.remove('mood-modal--active');
    });

    var labels = { 1: "최악", 2: "나쁨", 3: "보통", 4: "좋음", 5: "최상" };

    function updateSliderTrack() {
        var val = parseInt(moodSlider.value);
        var pct = ((val - 1) / 4) * 100;
        moodSlider.style.background = 'linear-gradient(to right, #000000 ' + pct + '%, #E5E5EA ' + pct + '%)';
        moodLabel.textContent = labels[val];
    }

    moodSlider.addEventListener('input', function() {
        state.tempMood = parseInt(moodSlider.value);
        updateSliderTrack();
    });
    updateSliderTrack();

    document.getElementById('btn-mood-confirm').addEventListener('click', function() {
        moodBadge.textContent = state.tempMood;
        moodBadge.classList.remove('memo__badge--hidden');
        moodModal.classList.remove('mood-modal--active');
    });

    // --- List Sort ---
    document.getElementById('btn-sort-group').addEventListener('click', function() {
        state.listView = 'group';
        document.querySelectorAll('.list__sort-btn').forEach(function(b) { b.classList.remove('list__sort-btn--active'); });
        this.classList.add('list__sort-btn--active');
        renderList();
    });
    document.getElementById('btn-sort-date').addEventListener('click', function() {
        state.listView = 'date';
        document.querySelectorAll('.list__sort-btn').forEach(function(b) { b.classList.remove('list__sort-btn--active'); });
        this.classList.add('list__sort-btn--active');
        renderList();
    });

    // --- Group toggle ---
    listGroups.addEventListener('click', function(e) {
        var header = e.target.closest('.list__group-header');
        if (!header) return;
        var card = header.parentElement.querySelector('.list__group-card');
        var toggle = header.querySelector('.list__group-toggle');
        var hidden = card.style.display === 'none';
        card.style.display = hidden ? 'block' : 'none';
        toggle.setAttribute('data-lucide', hidden ? 'chevron-down' : 'chevron-right');
        lucide.createIcons();
    });

    // --- Collect tabs ---
    document.getElementById('btn-collect-media').addEventListener('click', function() {
        state.collectView = 'media';
        document.querySelectorAll('.collect__tab-btn').forEach(function(b) { b.classList.remove('collect__tab-btn--active'); });
        this.classList.add('collect__tab-btn--active');
        renderCollect();
    });
    document.getElementById('btn-collect-report').addEventListener('click', function() {
        state.collectView = 'report';
        document.querySelectorAll('.collect__tab-btn').forEach(function(b) { b.classList.remove('collect__tab-btn--active'); });
        this.classList.add('collect__tab-btn--active');
        renderCollect();
        setTimeout(initChart, 100);
    });

    // --- Report segment ---
    document.querySelectorAll('.report__segment-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.report__segment-btn').forEach(function(b) { b.classList.remove('report__segment-btn--active'); });
            btn.classList.add('report__segment-btn--active');
        });
    });

    // --- Memo click → detail modal ---
    var memoModal2 = document.getElementById('memo-modal');

    function openMemo(id) {
        var memo = state.memos.find(function(m) { return m.id === id; });
        if (!memo) return;
        state.currentMemo = memo;
        memoEditor.value = memo.body || '';

        var checklist = document.getElementById('memo-checklist');
        if (memo.type === 'todo') {
            checklist.style.display = 'block';
            checklist.innerHTML =
                '<div class="memo__check-item"><input type="checkbox"><span>우유 사기</span></div>' +
                '<div class="memo__check-item memo__check-item--done"><input type="checkbox" checked><span>계란 사기</span></div>' +
                '<div class="memo__check-item"><input type="checkbox"><span>양파</span></div>';
        } else {
            checklist.style.display = 'none';
        }

        if (memo.mood) {
            moodBadge.textContent = memo.mood;
            moodBadge.classList.remove('memo__badge--hidden');
        } else {
            moodBadge.classList.add('memo__badge--hidden');
        }

        updateDate();

        // Highlight active memo in list
        document.querySelectorAll('.list__memo').forEach(function(el) { el.classList.remove('list__memo--active'); });
        var activeEl = document.querySelector('.list__memo[data-id="' + id + '"]');
        if (activeEl) activeEl.classList.add('list__memo--active');

        // Open modal on desktop
        if (window.innerWidth >= 768) {
            memoModal2.classList.add('memo-modal--active');
        }
    }
    window.openMemo = openMemo;

    // Close memo modal
    var closeMemoBtn = document.getElementById('btn-close-memo');
    var memoModalOverlay = document.getElementById('memo-modal-overlay');
    if (closeMemoBtn) {
        closeMemoBtn.addEventListener('click', function() {
            memoModal2.classList.remove('memo-modal--active');
        });
    }
    if (memoModalOverlay) {
        memoModalOverlay.addEventListener('click', function() {
            memoModal2.classList.remove('memo-modal--active');
        });
    }

    // Desktop mood from memo modal
    var btnDesktopMood2 = document.getElementById('btn-desktop-mood');
    if (btnDesktopMood2) {
        btnDesktopMood2.addEventListener('click', function() {
            moodModal.classList.add('mood-modal--active');
        });
    }

    // --- Render ---
    function renderList() {
        memoCountLabel.textContent = state.memos.length + '개의 메모';
        if (state.listView === 'group') {
            listGroups.style.display = 'block';
            listTimeline.style.display = 'none';
            renderGroups();
        } else {
            listGroups.style.display = 'none';
            listTimeline.style.display = 'block';
            renderTimelineView();
        }
    }

    function renderGroups() {
        listGroups.innerHTML = '';
        var foldersToRender = state.currentFolder && state.currentFolder !== 'all' 
            ? [state.currentFolder] 
            : state.folders;

        foldersToRender.forEach(function(folder) {
            var folderMemos = state.memos.filter(function(m) { return m.folder === folder; });
            if (folderMemos.length === 0 && foldersToRender.length > 1) return;
            
            var group = document.createElement('div');
            group.className = 'list__group';
            group.innerHTML =
                '<div class="list__group-header">' +
                    '<div class="list__group-title">' + folder +
                        (folder === 'Realtime' ? '<span class="list__realtime-dot"></span>' : '') +
                    '</div>' +
                    '<i data-lucide="chevron-down" class="list__group-toggle"></i>' +
                '</div>' +
                '<div class="list__group-card">' +
                    (folderMemos.length > 0 ? folderMemos.map(memoItem).join('') : '<div style="padding:20px; text-align:center; color:#8E8E93;">메모가 없습니다</div>') +
                '</div>';
            listGroups.appendChild(group);
        });
        lucide.createIcons();
    }

    function renderTimelineView() {
        listTimeline.innerHTML = '';
        var filteredMemos = state.currentFolder && state.currentFolder !== 'all'
            ? state.memos.filter(function(m) { return m.folder === state.currentFolder; })
            : state.memos;

        var sections = [
            { title: "오늘", memos: filteredMemos.filter(function(m) { return m.time.indexOf("오늘") >= 0; }) },
            { title: "어제", memos: filteredMemos.filter(function(m) { return m.time.indexOf("어제") >= 0; }) },
            { title: "이전 7일", memos: filteredMemos.filter(function(m) { return m.time.indexOf("일 전") >= 0 || m.time.indexOf("이전") >= 0; }) }
        ];
        sections.forEach(function(sec) {
            if (sec.memos.length === 0) return;
            var el = document.createElement('div');
            el.className = 'list__timeline-section';
            el.innerHTML =
                '<h2 class="list__timeline-header">' + sec.title + '</h2>' +
                '<div class="list__group-card">' +
                    sec.memos.map(memoItem).join('') +
                '</div>';
            listTimeline.appendChild(el);
        });
        if (filteredMemos.length === 0) {
            listTimeline.innerHTML = '<div style="padding:40px; text-align:center; color:#8E8E93;">메모가 없습니다</div>';
        }
        lucide.createIcons();
    }

    function memoItem(memo) {
        var isRt = memo.folder === 'Realtime';
        var isActive = state.currentMemo && state.currentMemo.id === memo.id;
        var preview = isRt && memo.mood
            ? memo.mood + '점 · ' + memo.time.split(' ').pop()
            : (memo.body ? memo.body.replace(/\n/g, ' ') : '내용 없음');
            
        return '<div class="list__memo' + (isActive ? ' list__memo--active' : '') + '" data-id="' + memo.id + '" onclick="openMemo(' + memo.id + ')">' +
            '<div class="list__memo-row1">' +
                (memo.mood ? '<div class="list__memo-badge"></div>' : '') +
                '<div class="list__memo-title">' + (memo.title || "기분 기록") + '</div>' +
            '</div>' +
            '<div class="list__memo-row2">' +
                (!isRt ? '<span>' + memo.time + '</span>' : '') +
                '<span class="list__memo-body">' + preview + '</span>' +
            '</div>' +
            '<div class="list__memo-row3">' +
                '<i data-lucide="folder" style="width:12px;height:12px;margin-right:4px;"></i>' +
                memo.folder +
            '</div>' +
        '</div>';
    }

    function renderCollect() {
        if (state.collectView === 'media') {
            collectMedia.style.display = 'grid';
            collectReport.style.display = 'none';
            collectMedia.innerHTML = '';
            for (var i = 0; i < 12; i++) {
                var cell = document.createElement('div');
                cell.className = 'media-cell';
                collectMedia.appendChild(cell);
            }
        } else {
            collectMedia.style.display = 'none';
            collectReport.style.display = 'block';
            var rt = document.getElementById('report-timeline');
            rt.innerHTML = '';
            var reportMemos = [
                { title: "회의 내용 정리", time: "16:58", folder: "업무", mood: null },
                { title: "오늘 좀 괜찮았다", time: "16:58", folder: "메모", mood: 3 },
                { title: "기분 기록", time: "03:22", folder: "Realtime", mood: 2 },
                { title: "점심 라멘 후기", time: "12:30", folder: "메모", mood: 4 },
                { title: "프로젝트 피드백 정리", time: "10:15", folder: "업무", mood: null },
                { title: "운동 30분 완료", time: "07:00", folder: "메모", mood: null },
            ];
            reportMemos.forEach(function(memo) {
                var item = document.createElement('div');
                item.className = 'report__item';
                var moodTag = memo.mood ? '<span style="color:var(--color-accent);font-size:12px;margin-left:4px;">' + memo.mood + '점</span>' : '';
                item.innerHTML =
                    '<div class="report__item-check"></div>' +
                    '<div class="report__item-main">' + memo.title + moodTag + '</div>' +
                    '<div class="report__item-time">' + memo.time + ' · ' + memo.folder + '</div>';
                rt.appendChild(item);
            });
        }
    }

    // --- Chart: 7-day layered mood graph ---
    var myChart = null;
    function initChart() {
        var ctx = document.getElementById('moodChart').getContext('2d');
        if (myChart) myChart.destroy();

        var hours = [];
        for (var h = 0; h <= 23; h++) hours.push(String(h));

        // 7 days of dummy mood data (1~5 scale, 3=default)
        var dayData = [
            { label: '3/15 (오늘)', data: [3,3,2,3,3,3,3,4,3,3,3,3,4,3,3,3,3,3,3,3,3,3,3,3], opacity: 1.0 },
            { label: '3/14', data: [3,3,3,3,3,3,3,3,4,4,3,3,3,2,2,3,3,4,3,3,3,3,3,3], opacity: 0.6 },
            { label: '3/13', data: [3,3,3,3,3,3,3,3,3,3,5,4,3,3,3,2,2,1,2,3,3,3,3,3], opacity: 0.45 },
            { label: '3/12', data: [3,3,3,3,3,3,3,3,3,3,3,3,3,3,4,4,5,4,3,3,3,3,3,3], opacity: 0.3 },
            { label: '3/11', data: [3,1,1,2,3,3,3,3,3,3,3,3,3,3,3,3,3,3,4,4,3,3,3,3], opacity: 0.2 },
            { label: '3/10', data: [3,3,3,3,3,3,4,4,3,3,3,2,1,2,3,3,3,3,3,3,3,3,3,3], opacity: 0.15 },
            { label: '3/9', data: [3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,2,2,3,4,5,4,3,3,3], opacity: 0.1 },
        ];

        var datasets = dayData.map(function(day) {
            var r = Math.round(200 * day.opacity + 0 * (1 - day.opacity));
            var g = Math.round(0 * day.opacity + 0 * (1 - day.opacity));
            var b = Math.round(0 * day.opacity + 0 * (1 - day.opacity));
            var color = day.opacity === 1.0
                ? 'rgba(200, 60, 60, 1)'
                : 'rgba(200, 60, 60, ' + day.opacity + ')';
            return {
                label: day.label,
                data: day.data,
                borderColor: color,
                borderWidth: day.opacity === 1.0 ? 2.5 : 1.5,
                tension: 0,
                pointRadius: 0,
                fill: false
            };
        });

        myChart = new Chart(ctx, {
            type: 'line',
            data: { labels: hours, datasets: datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        min: 1,
                        max: 5,
                        ticks: { stepSize: 1, color: '#8E8E93', font: { size: 11 } },
                        grid: { color: '#F2F2F7' }
                    },
                    x: {
                        ticks: {
                            color: '#8E8E93',
                            font: { size: 10 },
                            maxTicksLimit: 8
                        },
                        grid: { display: false }
                    }
                }
            }
        });
    }

    renderList();
});