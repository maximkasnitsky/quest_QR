/**
 * Вспомогательные утилиты для квест-комнаты.
 */

const QuestUtils = {
    /** Очистка ответа */
    cleanAnswer(str) {
        return str.trim().toLowerCase().replace(/\s+/g, ' ');
    },

    /** Сравнение ответов */
    checkAnswer(userAnswer, correctAnswer) {
        return this.cleanAnswer(userAnswer) === this.cleanAnswer(correctAnswer);
    },

    /** Перемешивание массива (Фишер–Йетс) */
    shuffleArray(array) {
        const arr = [...array];
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    },

    /** Интерактивные объекты комнаты (до 5 заданий) */
    ROOM_OBJECTS: [
        { id: 'bookshelf', label: 'Книжный шкаф' },
        { id: 'monitor',   label: 'Компьютер' },
        { id: 'phone',     label: 'Телефон' },
        { id: 'picture',   label: 'Картина' },
        { id: 'clock',     label: 'Часы' }
    ],

    /** Форматирование времени */
    formatTime(seconds) {
        const s = Math.max(0, seconds);
        return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    }
};

window.QuestUtils = QuestUtils;
