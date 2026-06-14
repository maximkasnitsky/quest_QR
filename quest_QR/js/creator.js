/**
 * Режим создания: форма для ввода заданий (с поддержкой картинок) и сохранения шаблона.
 */

class QuestRoomCreator {
    constructor(config) {
        this.config = config;
        this.container = document.getElementById(config.containerId);
        this.tasks = [];
        this._taskCounter = 0;
        this._render();
    }

    _render() {
        this.container.innerHTML = `
            <div class="glass-panel creator-form">
                <h2 class="text-center">Создание Квест-комнаты</h2>

                <div class="form-group">
                    <label class="form-label" for="quest-title">Название квеста</label>
                    <input type="text" id="quest-title" class="form-input" placeholder="Например: Загадки математики" value="Квест-комната">
                </div>

                <hr style="border:none;border-top:1px solid #e2e8f0;margin:1.5rem 0;">
                <h3 style="font-size:1rem;margin-bottom:0.5rem;">
                    Задания <span id="task-count-label" style="color:var(--text-secondary);font-weight:400;">(0 из 5)</span>
                </h3>
                <p style="font-size:0.8rem;color:var(--text-secondary);margin-bottom:1rem;">
                    Каждое задание привязывается к объекту в комнате. Добавьте от 1 до 5 заданий.
                </p>

                <div id="tasks-container"></div>

                <button id="add-task-btn" class="btn btn-secondary" style="width:100%;margin-bottom:1.5rem;">+ Добавить задание</button>

                <p id="creator-error" style="color:var(--color-error);font-size:0.875rem;display:none;"></p>

                <div style="display:flex;justify-content:center;margin-top:1rem;">
                    <button id="save-btn" class="btn btn-primary" disabled>💾 Сохранить задание</button>
                </div>
            </div>
        `;
        document.getElementById('add-task-btn').addEventListener('click', () => {
            if (this.tasks.length >= 5) return this._showError('Максимум 5 заданий.');
            this._addTask();
        });
        document.getElementById('save-btn').addEventListener('click', () => this._saveConfig());
    }

    _addTask() {
        this._hideError();
        const id = this._taskCounter++;
        const task = { id, type: 'text', question: '', answer: '', hint: '', image: '', options: [], pairs: [] };
        this.tasks.push(task);
        this._renderTaskCard(task);
        this._updateUI();
    }

    _removeTask(id) {
        this.tasks = this.tasks.filter(t => t.id !== id);
        const card = document.getElementById(`task-card-${id}`);
        if (card) card.remove();
        this._renumberCards();
        this._updateUI();
    }

    _renderTaskCard(task) {
        const container = document.getElementById('tasks-container');
        const card = document.createElement('div');
        card.className = 'task-card';
        card.id = `task-card-${task.id}`;
        const idx = this.tasks.indexOf(task);
        const obj = QuestUtils.ROOM_OBJECTS[idx] || { label: '?' };

        card.innerHTML = `
            <div class="task-card-header">
                <div style="display:flex;align-items:center;gap:0.5rem;">
                    <span class="task-card-num">${idx + 1}</span>
                    <b style="font-size:0.85rem;">${obj.label}</b>
                </div>
                <button class="btn btn-danger remove-task-btn" data-id="${task.id}">Удалить</button>
            </div>

            <div class="form-group">
                <label class="form-label">Тип ответа</label>
                <select class="form-select task-type-select" data-id="${task.id}">
                    <option value="text"${task.type === 'text' ? ' selected' : ''}>Текстовый ввод</option>
                    <option value="choice"${task.type === 'choice' ? ' selected' : ''}>Выбор из вариантов</option>
                    <option value="matching"${task.type === 'matching' ? ' selected' : ''}>Соотнесение пар</option>
                </select>
            </div>

            <div class="form-group">
                <label class="form-label">Вопрос</label>
                <textarea class="form-textarea task-question" data-id="${task.id}" placeholder="Введите вопрос...">${task.question}</textarea>
            </div>

            <div class="form-group">
                <label class="form-label">Изображение к вопросу (необязательно)</label>
                <input type="file" accept="image/*" class="form-input task-image-file" data-id="${task.id}" style="padding:0.4rem 0.6rem;">
                <div class="task-image-preview" id="img-preview-${task.id}"></div>
            </div>

            <div class="task-answer-section" id="answer-section-${task.id}">${this._renderAnswerSection(task)}</div>

            <div class="form-group">
                <label class="form-label">Подсказка (необязательно)</label>
                <input type="text" class="form-input task-hint" data-id="${task.id}" placeholder="Текст подсказки" value="${task.hint}">
            </div>
        `;

        container.appendChild(card);
        this._attachCardEvents(card, task);
    }

    _renderAnswerSection(task) {
        if (task.type === 'text') {
            return `<div class="form-group">
                <label class="form-label">Правильный ответ</label>
                <input type="text" class="form-input task-answer-text" data-id="${task.id}" placeholder="Введите ответ" value="${task.answer}">
            </div>`;
        }

        // === CHOICE ===
        if (task.type === 'choice') {
            let html = '';
            task.options.forEach((opt, i) => {
                html += `<div class="option-row">
                    <input type="radio" name="correct-${task.id}" class="option-correct-radio" data-id="${task.id}" data-idx="${i}" ${opt === task.answer ? 'checked' : ''} title="Правильный">
                    <input type="text" class="form-input option-text" data-id="${task.id}" data-idx="${i}" placeholder="Вариант ${i + 1}" value="${opt}">
                    <button class="option-remove-btn" data-id="${task.id}" data-idx="${i}">✕</button>
                </div>`;
            });
            return `<div class="form-group">
                <label class="form-label">Варианты ответа</label>
                <div id="options-list-${task.id}">${html}</div>
                <button class="btn btn-secondary add-option-btn" data-id="${task.id}" style="font-size:0.8rem;padding:0.4rem 0.75rem;margin-top:0.5rem;">+ Добавить вариант</button>
                <p style="font-size:0.75rem;color:var(--text-secondary);margin-top:0.25rem;">Выберите правильный радиокнопкой.</p>
            </div>`;
        }

        // === MATCHING ===
        if (task.type === 'matching') {
            let pairsHtml = '';
            task.pairs.forEach((pair, i) => {
                pairsHtml += `<div class="option-row" style="gap:0.3rem;">
                    <input type="text" class="form-input matching-left" data-id="${task.id}" data-idx="${i}" placeholder="Элемент ${i + 1}" value="${pair.left}" style="flex:1;">
                    <span style="font-weight:700;color:var(--text-secondary);padding:0 0.2rem;">→</span>
                    <input type="text" class="form-input matching-right" data-id="${task.id}" data-idx="${i}" placeholder="Пара ${i + 1}" value="${pair.right}" style="flex:1;">
                    <button class="option-remove-btn matching-remove" data-id="${task.id}" data-idx="${i}">✕</button>
                </div>`;
            });
            return `<div class="form-group">
                <label class="form-label">Пары для соотнесения</label>
                <div id="pairs-list-${task.id}">${pairsHtml}</div>
                <button class="btn btn-secondary add-pair-btn" data-id="${task.id}" style="font-size:0.8rem;padding:0.4rem 0.75rem;margin-top:0.5rem;">+ Добавить пару</button>
                <p style="font-size:0.75rem;color:var(--text-secondary);margin-top:0.25rem;">Пользователь увидит элементы слева и перемешанные элементы справа.</p>
            </div>`;
        }

        return '';
    }

    _attachCardEvents(card, task) {
        card.querySelector('.remove-task-btn').addEventListener('click', () => this._removeTask(task.id));
        card.querySelector('.task-type-select').addEventListener('change', (e) => {
            task.type = e.target.value; task.answer = '';
            if (task.type === 'choice' && task.options.length === 0) task.options = ['', ''];
            if (task.type === 'matching' && task.pairs.length === 0) task.pairs = [{ left: '', right: '' }, { left: '', right: '' }];
            document.getElementById(`answer-section-${task.id}`).innerHTML = this._renderAnswerSection(task);
            this._reattachAnswerEvents(task);
            this._updateUI();
        });
        card.querySelector('.task-question').addEventListener('input', (e) => { task.question = e.target.value; this._updateUI(); });
        card.querySelector('.task-hint').addEventListener('input', (e) => { task.hint = e.target.value; });

        // Картинка (файл)
        const imgInput = card.querySelector('.task-image-file');
        imgInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                task.image = ev.target.result; // base64
                this._updateImagePreview(task);
            };
            reader.readAsDataURL(file);
        });
        this._updateImagePreview(task);

        this._reattachAnswerEvents(task);
    }

    _updateImagePreview(task) {
        const preview = document.getElementById(`img-preview-${task.id}`);
        if (!preview) return;
        if (task.image) {
            preview.innerHTML = `<img src="${task.image}" alt="Превью" style="max-width:100%;max-height:120px;border-radius:6px;margin-top:0.5rem;border:1px solid #e2e8f0;">`;
        } else {
            preview.innerHTML = '';
        }
    }

    _reattachAnswerEvents(task) {
        const section = document.getElementById(`answer-section-${task.id}`);
        if (!section) return;
        if (task.type === 'text') {
            const inp = section.querySelector('.task-answer-text');
            if (inp) inp.addEventListener('input', (e) => { task.answer = e.target.value; this._updateUI(); });
        } else if (task.type === 'choice') {
            section.querySelectorAll('.option-text').forEach(inp => {
                inp.addEventListener('input', (e) => {
                    const idx = parseInt(e.target.dataset.idx, 10);
                    const old = task.options[idx]; task.options[idx] = e.target.value;
                    if (task.answer === old) task.answer = e.target.value;
                    this._updateUI();
                });
            });
            section.querySelectorAll('.option-correct-radio').forEach(r => {
                r.addEventListener('change', (e) => { task.answer = task.options[parseInt(e.target.dataset.idx, 10)]; this._updateUI(); });
            });
            section.querySelectorAll('.option-remove-btn').forEach(b => {
                b.addEventListener('click', (e) => {
                    const idx = parseInt(e.target.dataset.idx, 10);
                    const removed = task.options.splice(idx, 1)[0];
                    if (task.answer === removed) task.answer = '';
                    section.innerHTML = this._renderAnswerSection(task);
                    this._reattachAnswerEvents(task); this._updateUI();
                });
            });
            const addBtn = section.querySelector('.add-option-btn');
            if (addBtn) addBtn.addEventListener('click', () => {
                if (task.options.length >= 6) return;
                task.options.push('');
                section.innerHTML = this._renderAnswerSection(task);
                this._reattachAnswerEvents(task); this._updateUI();
            });
        } else if (task.type === 'matching') {
            section.querySelectorAll('.matching-left').forEach(inp => {
                inp.addEventListener('input', (e) => {
                    const idx = parseInt(e.target.dataset.idx, 10);
                    task.pairs[idx].left = e.target.value;
                    this._updateUI();
                });
            });
            section.querySelectorAll('.matching-right').forEach(inp => {
                inp.addEventListener('input', (e) => {
                    const idx = parseInt(e.target.dataset.idx, 10);
                    task.pairs[idx].right = e.target.value;
                    this._updateUI();
                });
            });
            section.querySelectorAll('.matching-remove').forEach(b => {
                b.addEventListener('click', (e) => {
                    const idx = parseInt(e.target.dataset.idx, 10);
                    task.pairs.splice(idx, 1);
                    section.innerHTML = this._renderAnswerSection(task);
                    this._reattachAnswerEvents(task); this._updateUI();
                });
            });
            const addPairBtn = section.querySelector('.add-pair-btn');
            if (addPairBtn) addPairBtn.addEventListener('click', () => {
                if (task.pairs.length >= 6) return;
                task.pairs.push({ left: '', right: '' });
                section.innerHTML = this._renderAnswerSection(task);
                this._reattachAnswerEvents(task); this._updateUI();
            });
        }
    }

    _renumberCards() {
        this.tasks.forEach((task, i) => {
            const card = document.getElementById(`task-card-${task.id}`);
            if (!card) return;
            const num = card.querySelector('.task-card-num');
            if (num) num.textContent = i + 1;
            const lbl = card.querySelector('.task-card-header b');
            const obj = QuestUtils.ROOM_OBJECTS[i] || { label: '?' };
            if (lbl) lbl.textContent = obj.label;
        });
    }

    _updateUI() {
        const el = document.getElementById('task-count-label');
        if (el) el.textContent = `(${this.tasks.length} из 5)`;
        const btn = document.getElementById('add-task-btn');
        if (btn) btn.disabled = this.tasks.length >= 5;
        const save = document.getElementById('save-btn');
        if (save) save.disabled = !this._isValid();
    }

    _isValid() {
        if (this.tasks.length === 0) return false;
        return this.tasks.every(t => {
            if (!t.question.trim()) return false;
            if (t.type === 'text') {
                return !!t.answer.trim();
            }
            if (t.type === 'choice') {
                const filled = t.options.filter(o => o.trim());
                return filled.length >= 2 && !!t.answer.trim() && filled.includes(t.answer.trim());
            }
            if (t.type === 'matching') {
                const validPairs = t.pairs.filter(p => p.left.trim() && p.right.trim());
                return validPairs.length >= 2;
            }
            return true;
        });
    }

    _showError(msg) { const el = document.getElementById('creator-error'); if (el) { el.textContent = msg; el.style.display = 'block'; } }
    _hideError() { const el = document.getElementById('creator-error'); if (el) el.style.display = 'none'; }

    _saveConfig() {
        if (!this._isValid()) return this._showError('Заполните все обязательные поля.');
        const config = {
            title: (document.getElementById('quest-title').value.trim()) || 'Квест-комната',
            tasks: this.tasks.map((t, i) => ({
                id: i,
                objectId: QuestUtils.ROOM_OBJECTS[i].id,
                question: t.question.trim(),
                type: t.type,
                answer: t.type === 'matching' ? null : t.answer.trim(),
                hint: t.hint.trim() || null,
                image: t.image || null,
                options: t.type === 'choice' ? t.options.filter(o => o.trim()).map(o => o.trim()) : null,
                pairs: t.type === 'matching' ? t.pairs.filter(p => p.left.trim() && p.right.trim()).map(p => ({ left: p.left.trim(), right: p.right.trim() })) : null
            }))
        };
        if (typeof this.config.onConfigGenerated === 'function') this.config.onConfigGenerated(config);
    }
}

window.QuestRoomCreator = QuestRoomCreator;
