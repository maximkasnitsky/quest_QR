/**
 * Точка входа — API для интеграции.
 */

const QuestRoom = {
    init(config) {
        const container = document.getElementById(config.containerId);
        if (!container) {
            console.error(`Контейнер #${config.containerId} не найден.`);
            return;
        }
        container.classList.add('quest-container');

        if (config.mode === 'create') {
            new QuestRoomCreator(config);
        } else if (config.mode === 'play') {
            if (!config.data || !config.data.tasks || config.data.tasks.length === 0) {
                container.innerHTML = '<p style="text-align:center;color:var(--color-error)">Ошибка загрузки задания.</p>';
                return;
            }
            new QuestRoomGame(config);
        }
    }
};

window.QuestRoom = QuestRoom;
