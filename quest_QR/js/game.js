class QuestRoomGame {
    constructor(config) {
        this.config = config;
        this.container = document.getElementById(config.containerId);
        this.data = config.data;
        this.tasks = [...this.data.tasks];
        this.totalTasks = this.tasks.length;
        this.onComplete = config.onComplete || function () { };

        // Состояние
        this.solvedTasks = new Set();
        this.mistakes = 0;
        this.startTime = null;
        this.isStarted = false;
        this.hasKey = false;
        this._timerInterval = null;

        // Генерация случайных цифр кода (по одной на задание)
        this.codeDigits = this.tasks.map(() => Math.floor(Math.random() * 9) + 1);
        this.exitCode = this.codeDigits.join('');

        this._render();
        this._renderStartScreen();
    }

    // ─── Рендеринг ───

    _render() {
        this.container.innerHTML = '';

        const wrapper = document.createElement('div');
        wrapper.className = 'glass-panel game-wrapper';

        // Заголовок
        const title = document.createElement('h2');
        title.className = 'text-center';
        title.textContent = this.data.title || 'Квест-комната';
        title.style.marginBottom = '0.5rem';
        wrapper.appendChild(title);

        // Статус-бар
        const bar = document.createElement('div');
        bar.className = 'quest-status-bar';
        bar.innerHTML = `
            <div class="quest-timer" id="quest-timer">⏱ 00:00</div>
            <div class="quest-code-display" id="quest-code-display">${this._renderCodeDisplay()}</div>
            <div class="quest-progress-text" id="quest-progress-text">Решено: <b>0</b> / ${this.totalTasks}</div>
        `;
        wrapper.appendChild(bar);

        // Прогресс-бар
        const pbar = document.createElement('div');
        pbar.className = 'quest-progress-bar';
        pbar.innerHTML = '<div class="quest-progress-fill" id="quest-progress-fill" style="width:0%"></div>';
        wrapper.appendChild(pbar);

        // SVG-комната
        const roomWrap = document.createElement('div');
        roomWrap.className = 'room-scene';
        roomWrap.id = 'room-scene';
        roomWrap.innerHTML = this._buildRoomSVG();
        wrapper.appendChild(roomWrap);

        this.container.style.maxWidth = '1000px';
        this.container.style.padding = '1rem';

        this.container.appendChild(wrapper);
        this.wrapper = wrapper;
        this.roomWrap = roomWrap;

        this._attachRoomEvents();
        this._initPanning();
    }

    // ─── Отображение кода ───

    _renderCodeDisplay() {
        let html = '<span class="code-label">Код: </span>';
        for (let i = 0; i < this.totalTasks; i++) {
            if (this.solvedTasks.has(i)) {
                html += `<span class="code-digit revealed">${this.codeDigits[i]}</span>`;
            } else {
                html += '<span class="code-digit hidden-digit">?</span>';
            }
        }
        return html;
    }

    _updateCodeDisplay() {
        const el = document.getElementById('quest-code-display');
        if (el) el.innerHTML = this._renderCodeDisplay();
    }

    // ─── SVG комнаты ───

    _buildRoomSVG() {
        const taskObjIds = new Set(this.tasks.map(t => t.objectId));

        return `
        <svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" id="room-svg">
            <defs>
                <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#3B4252"/>
                    <stop offset="100%" stop-color="#2E3440"/>
                </linearGradient>
                <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#4A3728"/>
                    <stop offset="100%" stop-color="#3A2A1C"/>
                </linearGradient>
                <linearGradient id="deskTopGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#5E5E6E"/>
                    <stop offset="100%" stop-color="#4E4E5E"/>
                </linearGradient>
                <linearGradient id="lampGlow" x1="0.5" y1="0" x2="0.5" y2="1">
                    <stop offset="0%" stop-color="#FBBF24" stop-opacity="0.35"/>
                    <stop offset="100%" stop-color="#FBBF24" stop-opacity="0"/>
                </linearGradient>
                <radialGradient id="lampSpot" cx="0.5" cy="0" r="0.85">
                    <stop offset="0%" stop-color="#FBBF24" stop-opacity="0.12"/>
                    <stop offset="100%" stop-color="#FBBF24" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="screenGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#88C0D0" stop-opacity="0.08"/>
                    <stop offset="100%" stop-color="#88C0D0" stop-opacity="0"/>
                </linearGradient>
            </defs>

            <!-- ===== СТЕНА ===== -->
            <rect x="0" y="0" width="800" height="320" fill="url(#wallGrad)"/>
            <!-- Верхний карниз -->
            <rect x="0" y="0" width="800" height="4" fill="#434C5E"/>
            <!-- Декоративная линия -->
            <rect x="0" y="195" width="800" height="2" fill="#434C5E" opacity="0.6"/>
            <!-- Нижняя панель стены (более тёмная) -->
            <rect x="0" y="197" width="800" height="118" fill="#353B48" opacity="0.6"/>

            <!-- ===== ПОЛ ===== -->
            <rect x="0" y="320" width="800" height="180" fill="url(#floorGrad)"/>
            <!-- Паркет «ёлочка» -->
            <g stroke="rgba(255,220,170,0.05)" stroke-width="1" fill="none">
                <line x1="50" y1="320" x2="90" y2="360"/>
                <line x1="90" y1="360" x2="50" y2="400"/>
                <line x1="150" y1="320" x2="190" y2="360"/>
                <line x1="190" y1="360" x2="150" y2="400"/>
                <line x1="250" y1="320" x2="290" y2="360"/>
                <line x1="290" y1="360" x2="250" y2="400"/>
                <line x1="350" y1="320" x2="390" y2="360"/>
                <line x1="390" y1="360" x2="350" y2="400"/>
                <line x1="450" y1="320" x2="490" y2="360"/>
                <line x1="490" y1="360" x2="450" y2="400"/>
                <line x1="550" y1="320" x2="590" y2="360"/>
                <line x1="590" y1="360" x2="550" y2="400"/>
                <line x1="650" y1="320" x2="690" y2="360"/>
                <line x1="690" y1="360" x2="650" y2="400"/>
                <line x1="750" y1="320" x2="790" y2="360"/>
                <line x1="790" y1="360" x2="750" y2="400"/>
            </g>

            <!-- Плинтус -->
            <rect x="0" y="314" width="800" height="8" fill="#2A2016" rx="1"/>

            <!-- LED подсветка под карнизом -->
            <rect x="0" y="4" width="800" height="2" fill="#88C0D0" opacity="0.3"/>

            <!-- ===== ДВЕРЬ (теперь СЛЕВА) ===== -->
            <!-- Пустота за дверью -->
            <rect x="10" y="48" width="90" height="264" fill="#0A0A12" id="door-void"/>
            <g class="room-obj door-obj" data-obj="door" id="door-group">
                <!-- Рамка двери -->
                <rect x="5" y="45" width="5" height="267" fill="#434C5E"/>
                <rect x="100" y="45" width="5" height="267" fill="#434C5E"/>
                <rect x="5" y="42" width="100" height="6" fill="#434C5E"/>
                <!-- Дверное полотно -->
                <g id="door-panel">
                    <rect x="10" y="48" width="90" height="264" fill="#5E6B7A" id="door-body"/>
                    <!-- Верхняя филёнка -->
                    <rect x="22" y="60" width="66" height="80" fill="#6B7B8E" stroke="#4C5C6E" stroke-width="1.5" rx="2"/>
                    <!-- Нижняя филёнка -->
                    <rect x="22" y="165" width="66" height="75" fill="#6B7B8E" stroke="#4C5C6E" stroke-width="1.5" rx="2"/>
                    <!-- Ручка -->
                    <circle cx="88" cy="185" r="6" fill="#D4A742" stroke="#B8922E" stroke-width="2"/>
                    <!-- Замочная скважина -->
                    <ellipse cx="88" cy="198" rx="2.5" ry="3.5" fill="#3A4252"/>
                </g>
            </g>

            <!-- ===== ОКНО (вид на город) ===== -->
            <g>
                <!-- Ночной город (фон) -->
                <rect x="160" y="25" width="130" height="150" fill="#1B1E2B" rx="2"/>
                <!-- Здания городского горизонта -->
                <rect x="162" y="90" width="18" height="83" fill="#2D3140"/>
                <rect x="182" y="70" width="14" height="103" fill="#252838"/>
                <rect x="198" y="95" width="20" height="78" fill="#2D3140"/>
                <rect x="220" y="55" width="12" height="118" fill="#252838"/>
                <rect x="234" y="80" width="16" height="93" fill="#2D3140"/>
                <rect x="252" y="60" width="18" height="113" fill="#252838"/>
                <rect x="272" y="85" width="14" height="88" fill="#2D3140"/>
                <!-- Огни (окошки) -->
                <g fill="#FBBF24" opacity="0.7">
                    <rect x="165" y="100" width="3" height="3" rx="0.5"/>
                    <rect x="170" y="110" width="3" height="3" rx="0.5"/>
                    <rect x="170" y="130" width="3" height="3" rx="0.5"/>
                    <rect x="185" y="80" width="3" height="3" rx="0.5"/>
                    <rect x="185" y="95" width="3" height="3" rx="0.5"/>
                    <rect x="190" y="130" width="3" height="3" rx="0.5"/>
                    <rect x="202" y="105" width="3" height="3" rx="0.5"/>
                    <rect x="208" y="120" width="3" height="3" rx="0.5"/>
                    <rect x="222" y="65" width="3" height="3" rx="0.5"/>
                    <rect x="222" y="85" width="3" height="3" rx="0.5"/>
                    <rect x="222" y="120" width="3" height="3" rx="0.5"/>
                    <rect x="237" y="90" width="3" height="3" rx="0.5"/>
                    <rect x="243" y="110" width="3" height="3" rx="0.5"/>
                    <rect x="256" y="70" width="3" height="3" rx="0.5"/>
                    <rect x="262" y="100" width="3" height="3" rx="0.5"/>
                    <rect x="262" y="130" width="3" height="3" rx="0.5"/>
                    <rect x="275" y="95" width="3" height="3" rx="0.5"/>
                </g>
                <!-- Луна -->
                <circle cx="270" cy="42" r="10" fill="#F0E68C" opacity="0.85"/>
                <circle cx="274" cy="39" r="9" fill="#1B1E2B"/>
                <!-- Звёзды -->
                <circle cx="175" cy="35" r="1" fill="#FFF" opacity="0.5"/>
                <circle cx="200" cy="40" r="0.8" fill="#FFF" opacity="0.4"/>
                <circle cx="245" cy="33" r="1.2" fill="#FFF" opacity="0.6"/>
                <!-- Рама окна -->
                <rect x="157" y="22" width="136" height="156" fill="none" stroke="#434C5E" stroke-width="5" rx="2"/>
                <line x1="225" y1="22" x2="225" y2="178" stroke="#434C5E" stroke-width="3"/>
                <line x1="157" y1="100" x2="293" y2="100" stroke="#434C5E" stroke-width="3"/>
                <!-- Подоконник -->
                <rect x="152" y="175" width="146" height="7" fill="#434C5E" rx="1"/>
            </g>

            <!-- ===== АБСТРАКТНАЯ КАРТИНА ===== -->
            <g class="room-obj ${taskObjIds.has('picture') ? 'interactive' : ''}" data-obj="picture">
                <!-- Холст -->
                <rect x="350" y="32" width="110" height="82" fill="#2A2E3A" rx="2" stroke="#434C5E" stroke-width="2"/>
                <!-- Абстрактная композиция -->
                <circle cx="385" cy="60" r="16" fill="#BF616A" opacity="0.8"/>
                <circle cx="410" cy="75" r="12" fill="#EBCB8B" opacity="0.7"/>
                <rect x="415" y="45" width="30" height="25" fill="#88C0D0" opacity="0.6" rx="3"/>
                <polygon points="370,90 395,65 420,90" fill="#A3BE8C" opacity="0.5"/>
                <rect x="380" y="85" width="50" height="3" fill="#D8DEE9" opacity="0.3" rx="1"/>
            </g>

            <!-- ===== ЧАСЫ (LED стиль) ===== -->
            <g class="room-obj ${taskObjIds.has('clock') ? 'interactive' : ''}" data-obj="clock">
                <!-- Корпус -->
                <rect x="510" y="48" width="70" height="32" fill="#2E3440" stroke="#434C5E" stroke-width="2" rx="4"/>
                <!-- Экран -->
                <rect x="515" y="53" width="60" height="22" fill="#1A1E27" rx="2"/>
                <!-- Цифры (10:25) -->
                <text x="545" y="70" font-family="'Courier New',monospace" font-size="16" fill="#88C0D0" text-anchor="middle" font-weight="bold">10:25</text>
                <!-- Индикатор -->
                <circle cx="575" cy="76" r="2" fill="#A3BE8C" opacity="0.8"/>
            </g>

            <!-- ===== СТОЛ (тёмный современный) ===== -->
            <g class="desk-group">
                <!-- Правая боковая грань (3D) -->
                <polygon points="540,258 546,244 546,306 540,318" fill="#3D3D4E"/>
                <!-- Верхняя поверхность (3D) -->
                <polygon points="130,258 540,258 546,244 136,244" fill="url(#deskTopGrad)" stroke="#3D3D4E" stroke-width="1"/>
                <!-- Передняя панель (левая часть) -->
                <rect x="130" y="258" width="290" height="60" fill="#4E4E5E" stroke="#3D3D4E" stroke-width="1.5"/>
                <!-- Ящики (правая часть) -->
                <rect x="420" y="258" width="120" height="60" fill="#4E4E5E" stroke="#3D3D4E" stroke-width="1.5"/>
                <rect x="424" y="262" width="112" height="17" fill="#555566" stroke="#3D3D4E" stroke-width="0.75" rx="1"/>
                <rect x="424" y="281" width="112" height="17" fill="#555566" stroke="#3D3D4E" stroke-width="0.75" rx="1"/>
                <rect x="424" y="300" width="112" height="14" fill="#555566" stroke="#3D3D4E" stroke-width="0.75" rx="1"/>
                <!-- Ручки ящиков -->
                <rect x="470" y="268" width="20" height="4" fill="#88C0D0" rx="2" opacity="0.6"/>
                <rect x="470" y="287" width="20" height="4" fill="#88C0D0" rx="2" opacity="0.6"/>
                <rect x="470" y="304" width="20" height="4" fill="#88C0D0" rx="2" opacity="0.6"/>
                <!-- Ножка левая -->
                <rect x="138" y="318" width="6" height="38" fill="#3D3D4E"/>
                <!-- Ножка правая -->
                <rect x="532" y="318" width="6" height="38" fill="#3D3D4E"/>

                <!-- СИСТЕМНЫЙ БЛОК под столом -->
                <rect x="150" y="270" width="28" height="72" fill="#1A1E27" rx="3"/>
                <circle cx="164" cy="280" r="3" fill="#BF616A"/>
                <rect x="154" y="310" width="20" height="2" fill="#434C5E" rx="1"/>

                <!-- ===== МОНИТОР ===== -->
                <g class="room-obj ${taskObjIds.has('monitor') ? 'interactive' : ''}" data-obj="monitor">
                    <!-- Экран (рамка) -->
                    <rect x="270" y="145" width="130" height="82" fill="#1A1E27" rx="4"/>
                    <!-- Безрамочный экран -->
                    <rect x="274" y="149" width="122" height="72" fill="#111318" rx="2"/>
                    <!-- Блик на экране -->
                    <rect x="274" y="149" width="122" height="28" fill="rgba(255,255,255,0.03)" rx="2"/>
                    <!-- Подставка -->
                    <rect x="326" y="227" width="18" height="14" fill="#1A1E27"/>
                    <!-- База -->
                    <rect x="310" y="239" width="50" height="5" fill="#1A1E27" rx="2"/>
                </g>

                <!-- Подсветка монитора на столе -->
                <ellipse cx="335" cy="245" rx="60" ry="4" fill="url(#screenGlow)"/>

                <!-- КЛАВИАТУРА -->
                <rect x="300" y="248" width="72" height="8" fill="#2E3440" stroke="#434C5E" stroke-width="1" rx="2"/>
                <g fill="#3B4252" stroke="#434C5E" stroke-width="0.3">
                    <rect x="302" y="249" width="5" height="3" rx="0.5"/>
                    <rect x="308" y="249" width="5" height="3" rx="0.5"/>
                    <rect x="314" y="249" width="5" height="3" rx="0.5"/>
                    <rect x="320" y="249" width="5" height="3" rx="0.5"/>
                    <rect x="326" y="249" width="5" height="3" rx="0.5"/>
                    <rect x="332" y="249" width="5" height="3" rx="0.5"/>
                    <rect x="338" y="249" width="5" height="3" rx="0.5"/>
                    <rect x="344" y="249" width="5" height="3" rx="0.5"/>
                    <rect x="350" y="249" width="5" height="3" rx="0.5"/>
                    <rect x="356" y="249" width="5" height="3" rx="0.5"/>
                    <rect x="362" y="249" width="5" height="3" rx="0.5"/>
                    <!-- Пробел -->
                    <rect x="318" y="253" width="36" height="2.5" rx="0.5"/>
                </g>

                <!-- МЫШЬ -->
                <ellipse cx="388" cy="252" rx="7" ry="5" fill="#2E3440" stroke="#434C5E" stroke-width="1"/>

                <!-- ===== НАСТОЛЬНАЯ ЛАМПА ===== -->
                <g>
                    <!-- Свечение лампы на столе -->
                    <ellipse cx="208" cy="245" rx="45" ry="5" fill="url(#lampSpot)"/>
                    <!-- Лучи света (треугольник, симметрично под абажуром) -->
                    <polygon points="208,200 178,244 238,244" fill="url(#lampGlow)"/>
                    <!-- Ножка -->
                    <rect x="206" y="200" width="4" height="44" fill="#434C5E"/>
                    <!-- Основание -->
                    <ellipse cx="208" cy="244" rx="14" ry="3" fill="#434C5E"/>
                    <!-- Абажур -->
                    <polygon points="192,187 224,187 218,200 198,200" fill="#EBCB8B" opacity="0.9"/>
                    <!-- Свечение под абажуром -->
                    <rect x="198" y="199" width="20" height="2" fill="#FBBF24" opacity="0.4" rx="1"/>
                </g>

                <!-- ===== ТЕЛЕФОН ===== -->
                <g class="room-obj ${taskObjIds.has('phone') ? 'interactive' : ''}" data-obj="phone">
                    <rect x="498" y="224" width="14" height="22" fill="#1A1E27" rx="2"/>
                    <rect x="500" y="227" width="10" height="14" fill="#5E81AC" rx="1"/>
                    <circle cx="505" cy="243" r="1.5" fill="#434C5E"/>
                </g>
            </g>

            <!-- ===== КНИЖНЫЙ ШКАФ (теперь СПРАВА) ===== -->
            <g class="room-obj ${taskObjIds.has('bookshelf') ? 'interactive' : ''}" data-obj="bookshelf">
                <!-- Корпус -->
                <rect x="620" y="95" width="130" height="217" fill="#3B4252" stroke="#434C5E" stroke-width="2" rx="3"/>
                <!-- Верхняя полка (козырёк) -->
                <rect x="618" y="93" width="134" height="6" fill="#434C5E" rx="1"/>
                <!-- Полка 1 -->
                <rect x="622" y="168" width="126" height="4" fill="#434C5E"/>
                <!-- Полка 2 -->
                <rect x="622" y="240" width="126" height="4" fill="#434C5E"/>
                <!-- Дно -->
                <rect x="622" y="305" width="126" height="5" fill="#434C5E"/>

                <!-- Книги ряд 1 -->
                <rect x="628" y="104" rx="1" width="14" height="60" fill="#BF616A"/>
                <rect x="644" y="108" rx="1" width="12" height="56" fill="#A3BE8C"/>
                <rect x="658" y="102" rx="1" width="16" height="62" fill="#5E81AC"/>
                <rect x="676" y="106" rx="1" width="11" height="58" fill="#EBCB8B"/>
                <rect x="689" y="104" rx="1" width="14" height="60" fill="#B48EAD"/>
                <rect x="705" y="110" rx="1" width="13" height="54" fill="#88C0D0"/>
                <rect x="720" y="107" rx="1" width="14" height="57" fill="#D08770"/>

                <!-- Книги ряд 2 -->
                <rect x="628" y="178" rx="1" width="16" height="58" fill="#5E81AC"/>
                <rect x="646" y="182" rx="1" width="12" height="54" fill="#BF616A"/>
                <rect x="660" y="176" rx="1" width="14" height="60" fill="#A3BE8C"/>
                <rect x="676" y="180" rx="1" width="13" height="56" fill="#D08770"/>
                <rect x="691" y="178" rx="1" width="15" height="58" fill="#B48EAD"/>

                <!-- Книги ряд 3 (лежачие + стоячие) -->
                <rect x="628" y="290" rx="1" width="50" height="12" fill="#BF616A" opacity="0.7"/>
                <rect x="628" y="275" rx="1" width="55" height="13" fill="#88C0D0" opacity="0.7"/>
                <rect x="712" y="250" rx="1" width="14" height="52" fill="#EBCB8B"/>
                <rect x="694" y="256" rx="1" width="15" height="46" fill="#5E81AC"/>

                <!-- Боковая грань -->
                <rect x="750" y="95" width="3" height="217" fill="#353B48"/>
            </g>

            <!-- ===== ТУМБОЧКА + СЕЙФ (центр-право) ===== -->
            <g>
                <!-- Тумбочка -->
                <rect x="560" y="268" width="52" height="44" fill="#3B4252" stroke="#434C5E" stroke-width="2" rx="3"/>
                <rect x="564" y="278" width="44" height="14" fill="#434C5E" stroke="#3D3D4E" stroke-width="0.75" rx="1"/>
                <rect x="564" y="296" width="44" height="12" fill="#434C5E" stroke="#3D3D4E" stroke-width="0.75" rx="1"/>
                <rect x="579" y="282" width="14" height="3" fill="#88C0D0" rx="2" opacity="0.6"/>
                <rect x="579" y="300" width="14" height="3" fill="#88C0D0" rx="2" opacity="0.6"/>
                <!-- Ножки -->
                <rect x="564" y="312" width="5" height="30" fill="#2E3440"/>
                <rect x="603" y="312" width="5" height="30" fill="#2E3440"/>
            </g>
            <!-- Сейф на тумбочке -->
            <g class="room-obj safe-obj" data-obj="safe">
                <rect x="562" y="228" width="48" height="40" fill="#2E3440" stroke="#434C5E" stroke-width="2" rx="4"/>
                <!-- Панель замка -->
                <rect x="570" y="234" width="32" height="12" fill="#1A1E27" rx="2"/>
                <!-- Точки на дисплее -->
                <circle cx="578" cy="240" r="1.5" fill="#BF616A" opacity="0.8"/>
                <circle cx="586" cy="240" r="1.5" fill="#BF616A" opacity="0.8"/>
                <circle cx="594" cy="240" r="1.5" fill="#BF616A" opacity="0.8"/>
                <!-- Индикатор -->
                <circle cx="598" cy="258" r="3.5" fill="#434C5E" stroke="#3D3D4E" stroke-width="1.5"/>
                <!-- Ручка -->
                <rect x="572" y="255" width="14" height="4" fill="#434C5E" rx="2"/>
                <!-- Замочная скважина -->
                <circle cx="586" cy="258" r="2" fill="#1A1E27"/>
            </g>
        </svg>
        `;
    }

    // ─── Привязка событий ───

    _attachRoomEvents() {
        this.roomWrap.querySelectorAll('.room-obj.interactive').forEach(el => {
            el.addEventListener('click', () => {
                if (!this.isStarted || this._isPanning) return;
                const objId = el.dataset.obj;
                const task = this.tasks.find(t => t.objectId === objId);
                if (task && !this.solvedTasks.has(task.id)) this._openTaskModal(task);
            });
        });

        // Сейф
        const safeEl = this.roomWrap.querySelector('.safe-obj');
        if (safeEl) {
            safeEl.addEventListener('click', () => {
                if (!this.isStarted || this._isPanning) return;
                if (this.hasKey) return this._showToast('Сейф уже открыт!');
                if (this.solvedTasks.size < this.totalTasks) return this._showToast('🔒 Решите все задания, чтобы узнать код.');
                this._openSafeModal();
            });
        }

        // Дверь
        const doorEl = this.roomWrap.querySelector('.door-obj');
        if (doorEl) {
            doorEl.addEventListener('click', (e) => {
                if (!this.isStarted || this._isPanning) return;
                if (!this.hasKey) return this._showToast('🔒 Дверь заперта. Найдите ключ в сейфе!');
                this._handleWin();
            });
        }
    }

    // ─── Старт ───

    _renderStartScreen() {
        const overlay = document.createElement('div');
        overlay.className = 'start-overlay';
        overlay.innerHTML = `
            <div style="display:flex;flex-direction:column;align-items:center;text-align:center;padding:2rem;">
                <div style="font-size:3rem;margin-bottom:0.75rem;">🔐</div>
                <h2 class="result-title">${this.data.title || 'Квест-комната'}</h2>
                <p style="max-width:340px;color:var(--text-secondary);margin-bottom:1.5rem;">
                    Исследуйте комнату и решайте задания. Каждое задание раскрывает цифру кода.
                    Соберите код, откройте сейф и найдите ключ от двери!
                </p>
                <p style="font-size:1.1rem;color:var(--primary-color);margin-bottom:1.5rem;">📝 Заданий: <b>${this.totalTasks}</b></p>
                <button class="btn btn-primary" id="start-btn" style="font-size:1.15rem;padding:0.9rem 2rem;">Начать квест</button>
            </div>
        `;
        this.wrapper.appendChild(overlay);
        document.getElementById('start-btn').addEventListener('click', () => { overlay.remove(); this._startGame(); });
    }

    _startGame() {
        this.isStarted = true;
        this.startTime = Date.now();
        this._timerInterval = setInterval(() => {
            const el = document.getElementById('quest-timer');
            if (el) el.textContent = '⏱ ' + QuestUtils.formatTime(Math.floor((Date.now() - this.startTime) / 1000));
        }, 1000);
    }

    // ─── Модалка задания ───

    _openTaskModal(task) {
        document.querySelectorAll('.task-modal-backdrop').forEach(m => m.remove());

        const backdrop = document.createElement('div');
        backdrop.className = 'task-modal-backdrop';

        const modal = document.createElement('div');
        modal.className = 'task-modal';

        const obj = QuestUtils.ROOM_OBJECTS.find(o => o.id === task.objectId);

        // Закрыть
        const closeBtn = document.createElement('button');
        closeBtn.className = 'task-modal-close';
        closeBtn.textContent = '✕';
        closeBtn.addEventListener('click', () => backdrop.remove());
        modal.appendChild(closeBtn);

        // Метка объекта
        const label = document.createElement('div');
        label.style.cssText = 'font-size:0.8rem;color:var(--text-secondary);margin-bottom:0.25rem;font-weight:600;';
        label.textContent = obj ? obj.label : '';
        modal.appendChild(label);

        // Вопрос
        const q = document.createElement('div');
        q.className = 'task-modal-question';
        q.textContent = task.question;
        modal.appendChild(q);

        // Картинка (если есть)
        if (task.image) {
            const img = document.createElement('img');
            img.src = task.image;
            img.alt = 'Изображение к заданию';
            img.className = 'task-modal-image';
            img.onerror = () => img.style.display = 'none';
            img.onload = () => {
                if (img.naturalWidth > img.naturalHeight) {
                    modal.classList.add('wide');
                }
            };
            modal.appendChild(img);
        }

        // Подсказка
        if (task.hint) {
            const h = document.createElement('div');
            h.className = 'task-modal-hint';
            h.textContent = task.hint;
            modal.appendChild(h);
        }

        // Фидбек
        const fb = document.createElement('div');
        fb.id = 'task-feedback';
        fb.style.display = 'none';
        modal.appendChild(fb);

        let selectedChoice = null;
        let matchingState = null;

        if (task.type === 'matching' && task.pairs) {
            // === MATCHING: соотнесение пар ===
            modal.classList.add('wide');
            const leftItems = task.pairs.map(p => p.left);
            const rightItems = QuestUtils.shuffleArray([...task.pairs.map(p => p.right)]);
            matchingState = { matched: {}, activeLeft: null };

            const matchWrap = document.createElement('div');
            matchWrap.className = 'matching-game';
            matchWrap.innerHTML = `
                <div class="matching-columns">
                    <div class="matching-col matching-col-left">
                        ${leftItems.map((l, i) => `<div class="matching-item matching-left-item" data-idx="${i}" data-val="${l}">${l}</div>`).join('')}
                    </div>
                    <div class="matching-col matching-col-right">
                        ${rightItems.map((r, i) => `<div class="matching-item matching-right-item" data-idx="${i}" data-val="${r}">${r}</div>`).join('')}
                    </div>
                </div>
            `;
            modal.appendChild(matchWrap);

            // Логика кликов
            matchWrap.querySelectorAll('.matching-left-item').forEach(el => {
                el.addEventListener('click', () => {
                    if (el.classList.contains('matched')) return;
                    matchWrap.querySelectorAll('.matching-left-item').forEach(e => e.classList.remove('active'));
                    el.classList.add('active');
                    matchingState.activeLeft = el.dataset.val;
                });
            });
            matchWrap.querySelectorAll('.matching-right-item').forEach(el => {
                el.addEventListener('click', () => {
                    if (el.classList.contains('matched') || !matchingState.activeLeft) return;
                    const leftVal = matchingState.activeLeft;
                    const rightVal = el.dataset.val;

                    // Проверяем пару
                    const correctPair = task.pairs.find(p => p.left === leftVal);
                    if (correctPair && correctPair.right === rightVal) {
                        // Правильно!
                        el.classList.add('matched');
                        const leftEl = matchWrap.querySelector(`.matching-left-item.active`);
                        if (leftEl) { leftEl.classList.add('matched'); leftEl.classList.remove('active'); }
                        matchingState.matched[leftVal] = rightVal;
                        matchingState.activeLeft = null;

                        // Все совпали?
                        if (Object.keys(matchingState.matched).length === task.pairs.length) {
                            this._handleCorrect(task, backdrop, submitBtn);
                        }
                    } else {
                        // Неправильно
                        el.classList.add('shake');
                        setTimeout(() => el.classList.remove('shake'), 400);
                        this._handleWrong(task);
                    }
                });
            });
        } else if (task.type === 'choice' && task.options) {
            const choices = document.createElement('div');
            choices.className = 'task-choices';
            QuestUtils.shuffleArray(task.options).forEach(option => {
                const ch = document.createElement('div');
                ch.className = 'task-choice';
                ch.innerHTML = `<div class="task-choice-radio"></div><span>${option}</span>`;
                ch.addEventListener('click', () => {
                    choices.querySelectorAll('.task-choice').forEach(c => c.classList.remove('selected'));
                    ch.classList.add('selected');
                    selectedChoice = option;
                });
                choices.appendChild(ch);
            });
            modal.appendChild(choices);
        } else {
            const input = document.createElement('input');
            input.type = 'text';
            input.className = 'task-answer-input';
            input.id = 'task-answer-input';
            input.placeholder = 'Введите ответ...';
            input.autocomplete = 'off';
            modal.appendChild(input);
            input.addEventListener('keypress', (e) => { if (e.key === 'Enter') submitBtn.click(); });
            setTimeout(() => input.focus(), 100);
        }

        const submitBtn = document.createElement('button');
        submitBtn.className = 'btn btn-primary';
        submitBtn.style.width = '100%';
        submitBtn.textContent = 'Проверить';

        // Для matching кнопка скрыта (ответ засчитывается автоматически)
        if (task.type === 'matching') {
            submitBtn.style.display = 'none';
        }

        submitBtn.addEventListener('click', () => {
            const answer = task.type === 'choice' ? selectedChoice : (document.getElementById('task-answer-input')?.value || '');
            if (!answer || !answer.trim()) return;
            if (QuestUtils.checkAnswer(answer, task.answer)) {
                this._handleCorrect(task, backdrop, submitBtn);
            } else {
                this._handleWrong(task);
            }
        });
        modal.appendChild(submitBtn);

        backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
        backdrop.appendChild(modal);
        document.body.appendChild(backdrop);
    }

    _handleCorrect(task, backdrop, submitBtn) {
        this.solvedTasks.add(task.id);
        submitBtn.disabled = true;

        const digit = this.codeDigits[task.id];
        const fb = document.getElementById('task-feedback');
        if (fb) {
            fb.className = 'task-feedback success';
            fb.innerHTML = `✅ Правильно! Цифра кода: <b style="font-size:1.3em;">${digit}</b>`;
            fb.style.display = 'block';
        }

        // Отметить объект
        const objEl = this.roomWrap.querySelector(`[data-obj="${task.objectId}"].interactive`);
        if (objEl) {
            objEl.classList.add('solved');
            objEl.classList.remove('interactive');
        }

        this._updateProgress();
        this._updateCodeDisplay();

        setTimeout(() => {
            backdrop.remove();
            if (this.solvedTasks.size >= this.totalTasks) {
                // Подсветить сейф
                const safe = this.roomWrap.querySelector('.safe-obj');
                if (safe) safe.classList.add('safe-ready');
                this._showToast('🔑 Все задания решены! Откройте сейф, чтобы получить ключ.');
            }
        }, 1200);
    }

    _handleWrong(task) {
        this.mistakes++;
        const fb = document.getElementById('task-feedback');
        if (fb) { fb.className = 'task-feedback error'; fb.textContent = '❌ Неверно, попробуйте ещё раз.'; fb.style.display = 'block'; }

        const input = document.getElementById('task-answer-input');
        if (input) {
            input.classList.add('wrong', 'shake');
            setTimeout(() => { input.classList.remove('wrong', 'shake'); input.value = ''; input.focus(); }, 500);
        }
    }

    _updateProgress() {
        const s = this.solvedTasks.size;
        const t = document.getElementById('quest-progress-text');
        if (t) t.innerHTML = `Решено: <b>${s}</b> / ${this.totalTasks}`;
        const f = document.getElementById('quest-progress-fill');
        if (f) f.style.width = `${(s / this.totalTasks) * 100}%`;
    }

    // ─── Модалка сейфа ───

    _openSafeModal() {
        document.querySelectorAll('.task-modal-backdrop').forEach(m => m.remove());

        const backdrop = document.createElement('div');
        backdrop.className = 'task-modal-backdrop';
        const modal = document.createElement('div');
        modal.className = 'task-modal';

        modal.innerHTML = `
            <button class="task-modal-close" id="safe-close">✕</button>
            <div style="text-align:center;margin-bottom:1rem;">
                <div style="font-size:2rem;margin-bottom:0.5rem;">🔒</div>
                <div class="task-modal-question" style="padding-right:0;">Введите код из ${this.totalTasks} цифр</div>
            </div>
            <input type="text" class="task-answer-input" id="safe-code-input"
                   placeholder="${'_ '.repeat(this.totalTasks).trim()}"
                   maxlength="${this.totalTasks}" autocomplete="off" inputmode="numeric"
                   style="font-size:1.5rem;letter-spacing:8px;">
            <div id="safe-feedback" style="display:none;"></div>
            <button class="btn btn-primary" style="width:100%;" id="safe-submit-btn">Открыть сейф</button>
        `;

        backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
        backdrop.appendChild(modal);
        document.body.appendChild(backdrop);

        document.getElementById('safe-close').addEventListener('click', () => backdrop.remove());

        const input = document.getElementById('safe-code-input');
        setTimeout(() => input.focus(), 100);
        input.addEventListener('keypress', (e) => { if (e.key === 'Enter') document.getElementById('safe-submit-btn').click(); });

        document.getElementById('safe-submit-btn').addEventListener('click', () => {
            const code = input.value.trim();
            if (code.length !== this.totalTasks) return;

            if (code === this.exitCode) {
                this.hasKey = true;

                const safeEl = this.roomWrap.querySelector('.safe-obj');
                if (safeEl) safeEl.classList.add('safe-opened');

                const doorEl = this.roomWrap.querySelector('.door-obj');
                if (doorEl) doorEl.classList.add('door-ready');

                const fb = document.getElementById('safe-feedback');
                if (fb) { fb.className = 'task-feedback success'; fb.innerHTML = '🔑 Сейф открыт! Вы нашли ключ!'; fb.style.display = 'block'; }

                document.getElementById('safe-submit-btn').disabled = true;
                input.disabled = true;
                input.classList.add('correct');

                setTimeout(() => {
                    backdrop.remove();
                    this._showToast('🚪 Теперь нажмите на дверь, чтобы выйти!');
                }, 1500);
            } else {
                this.mistakes++;
                const fb = document.getElementById('safe-feedback');
                if (fb) { fb.className = 'task-feedback error'; fb.textContent = '❌ Неверный код!'; fb.style.display = 'block'; }
                input.classList.add('wrong', 'shake');
                setTimeout(() => { input.classList.remove('wrong', 'shake'); input.value = ''; input.focus(); }, 500);
            }
        });
    }

    // ─── Победа ───

    _handleWin() {
        clearInterval(this._timerInterval);

        // Анимация открытия двери
        const doorPanel = this.roomWrap.querySelector('#door-panel');
        if (doorPanel) {
            doorPanel.style.transition = 'transform 1s ease';
            doorPanel.style.transformOrigin = '10px 180px';
            doorPanel.style.transform = 'scaleX(0.15)';
        }
        const doorGroup = this.roomWrap.querySelector('#door-group');
        if (doorGroup) doorGroup.classList.add('door-opened');

        const time = Math.floor((Date.now() - this.startTime) / 1000);
        setTimeout(() => this._showWinOverlay(time), 1500);
    }

    _showWinOverlay(time) {
        const m = String(Math.floor(time / 60)).padStart(2, '0');
        const s = String(time % 60).padStart(2, '0');

        const overlay = document.createElement('div');
        overlay.className = 'result-overlay';
        overlay.innerHTML = `
            <div style="display:flex;flex-direction:column;align-items:center;text-align:center;">
                <div class="result-emoji">🎉</div>
                <div class="result-title" style="color:var(--color-success);">Вы выбрались!</div>
                <div class="result-score" style="line-height:2;margin-top:0.5rem;">
                    Время: <b style="color:var(--text-primary)">${m}:${s}</b><br>
                    Ошибок: <b style="color:var(--text-primary)">${this.mistakes}</b>
                </div>
            </div>
        `;
        this.wrapper.appendChild(overlay);
        if (typeof this.onComplete === 'function') this.onComplete({ time, mistakes: this.mistakes, completed: true });
    }

    // ─── Панорамирование комнаты ───

    _initPanning() {
        const svg = this.roomWrap.querySelector('#room-svg');
        if (!svg) return;

        this._svg = svg;
        this._isPanning = false;
        this._vx = 150;

        this._updateDims = () => {
            if (!this.roomWrap) return;
            const rect = this.roomWrap.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return;

            const FULL_W = 800, FULL_H = 500;
            const ROOM_RATIO = FULL_W / FULL_H;
            const containerRatio = rect.width / rect.height;

            if (containerRatio >= ROOM_RATIO) {
                this._viewW = FULL_W;
                this._viewH = FULL_H;
                this._vx = 0;
            } else {
                this._viewH = FULL_H;
                this._viewW = FULL_H * containerRatio;
            }

            this._clampViewBox();
            this._updateViewBox();
        };

        this._updateDims();
        window.addEventListener('resize', this._updateDims);

        let startX, startVx;
        let pointerDown = false;
        const DRAG_THRESHOLD = 6;

        const onStart = (x) => {
            pointerDown = true;
            startX = x;
            startVx = this._vx;
            this._isPanning = false;
            this.roomWrap.classList.add('panning');
        };

        const onMove = (x) => {
            if (!pointerDown) return;
            const dx = x - startX;

            if (Math.abs(dx) > DRAG_THRESHOLD) {
                this._isPanning = true;
                const rect = svg.getBoundingClientRect();
                const scaleX = this._viewW / rect.width;
                this._vx = startVx - dx * scaleX;
                this._clampViewBox();
                this._updateViewBox();
            }
        };

        const onEnd = () => {
            pointerDown = false;
            this.roomWrap.classList.remove('panning');
            setTimeout(() => { this._isPanning = false; }, 60);
        };

        // Мышь
        svg.addEventListener('mousedown', (e) => {
            onStart(e.clientX);
            e.preventDefault();
        });
        window.addEventListener('mousemove', (e) => onMove(e.clientX));
        window.addEventListener('mouseup', onEnd);

        // Тач
        svg.addEventListener('touchstart', (e) => {
            if (e.touches.length === 1) onStart(e.touches[0].clientX);
        }, { passive: true });
        svg.addEventListener('touchmove', (e) => {
            if (e.touches.length === 1) {
                onMove(e.touches[0].clientX);
                e.preventDefault();
            }
        }, { passive: false });
        svg.addEventListener('touchend', onEnd);
    }

    _updateViewBox() {
        if (this._svg) {
            this._svg.setAttribute('viewBox',
                `${this._vx.toFixed(1)} 0 ${this._viewW.toFixed(1)} ${this._viewH.toFixed(1)}`);
        }
    }

    _clampViewBox() {
        this._vx = Math.max(0, Math.min(800 - this._viewW, this._vx));
    }

    _showToast(msg) {
        const t = document.createElement('div');
        t.className = 'quest-toast';
        t.textContent = msg;
        document.body.appendChild(t);
        requestAnimationFrame(() => t.classList.add('visible'));
        setTimeout(() => { t.classList.remove('visible'); setTimeout(() => t.remove(), 300); }, 3500);
    }
}

window.QuestRoomGame = QuestRoomGame;
