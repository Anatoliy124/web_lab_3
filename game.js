// Игровое состояние
const GameState = {
    board: [],
    score: 0,
    gameOver: false,
    history: [],
    previousBoard: []
};

const BOARD_SIZE = 4;

// Инициализация игры
function initGame() {
    createBoard();
    loadGameState();
    if (GameState.board.length === 0 || GameState.board.every(row => row.every(cell => cell === 0))) {
        startNewGame();
    } else {
        renderBoard();
    }
    setupEventListeners();
    updateScore();
}

// Создание игрового поля динамически
function createBoard() {
    const gameBoard = document.getElementById('gameBoard');
    
    // Очистка поля
    while (gameBoard.firstChild) {
        gameBoard.removeChild(gameBoard.firstChild);
    }
    
    // Создание ячеек (16 штук для поля 4x4)
    for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        gameBoard.appendChild(cell);
    }
    
    // Инициализация пустого состояния доски
    if (GameState.board.length === 0) {
        GameState.board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(0));
    }
}

// Начало новой игры
function startNewGame() {
    GameState.board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(0));
    GameState.score = 0;
    GameState.gameOver = false;
    GameState.history = [];
    
    // Добавляем 1-3 случайные плитки в начале игры
    const initialTiles = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < initialTiles; i++) {
        addRandomTile();
    }
    
    renderBoard();
    updateScore();
    saveGameState();
    hideGameOverModal();
    
    // Показываем мобильные кнопки если нужно
    if (window.innerWidth <= 768) {
        showMobileControls();
    }
}

// Добавление случайной плитки (2 или 4)
function addRandomTile() {
    const emptyCells = [];
    
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (GameState.board[row][col] === 0) {
                emptyCells.push({ row, col });
            }
        }
    }
    
    if (emptyCells.length > 0) {
        const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        // 90% вероятность получить 2, 10% - 4
        GameState.board[randomCell.row][randomCell.col] = Math.random() < 0.9 ? 2 : 4;
    }
}

// Отрисовка игрового поля с анимацией
function renderBoardWithAnimation(previousBoard) {
    const gameBoard = document.getElementById('gameBoard');
    const cells = gameBoard.querySelectorAll('.cell');
    
    // Сохраняем текущие плитки
    const existingTiles = Array.from(gameBoard.querySelectorAll('.tile'));
    const tileMap = new Map();
    
    existingTiles.forEach(tile => {
        const row = parseInt(tile.dataset.row);
        const col = parseInt(tile.dataset.col);
        const key = `${row}-${col}`;
        tileMap.set(key, tile);
    });
    
    // Находим позиции плиток на предыдущей доске
    const previousPositions = new Map();
    if (previousBoard) {
        for (let row = 0; row < BOARD_SIZE; row++) {
            for (let col = 0; col < BOARD_SIZE; col++) {
                if (previousBoard[row][col] !== 0) {
                    const key = `${previousBoard[row][col]}-${row}-${col}`;
                    previousPositions.set(key, { row, col });
                }
            }
        }
    }
    
    // Удаляем плитки, которых больше нет
    existingTiles.forEach(tile => {
        const row = parseInt(tile.dataset.row);
        const col = parseInt(tile.dataset.col);
        if (GameState.board[row][col] === 0) {
            tile.classList.add('tile-removing');
            setTimeout(() => tile.remove(), 150);
        }
    });
    
    // Создаем или обновляем плитки
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            const value = GameState.board[row][col];
            if (value !== 0) {
                const key = `${row}-${col}`;
                let tile = tileMap.get(key);
                
                // Позиционирование плитки
                const cellIndex = row * BOARD_SIZE + col;
                const cell = cells[cellIndex];
                const rect = cell.getBoundingClientRect();
                const boardRect = gameBoard.getBoundingClientRect();
                const newLeft = rect.left - boardRect.left;
                const newTop = rect.top - boardRect.top;
                
                if (!tile || parseInt(tile.textContent) !== value) {
                    // Создаем новую плитку
                    if (tile) {
                        tile.remove();
                    }
                    
                    tile = document.createElement('div');
                    tile.className = `tile tile-${value}`;
                    tile.textContent = value;
                    tile.dataset.row = row;
                    tile.dataset.col = col;
                    
                    // Если это новая плитка (не было на предыдущей доске)
                    const wasNew = !previousBoard || previousBoard[row][col] === 0;
                    
                    if (wasNew) {
                        // Анимация появления новой плитки
                        tile.style.left = `${newLeft}px`;
                        tile.style.top = `${newTop}px`;
                        tile.classList.add('tile-new');
                        setTimeout(() => {
                            tile.classList.remove('tile-new');
                        }, 200);
                    } else {
                        // Анимация слияния
                        tile.style.left = `${newLeft}px`;
                        tile.style.top = `${newTop}px`;
                        tile.classList.add('tile-merged');
                        setTimeout(() => {
                            tile.classList.remove('tile-merged');
                        }, 200);
                    }
                    
                    gameBoard.appendChild(tile);
                } else {
                    // Плитка переместилась - анимируем движение
                    const oldLeft = parseFloat(tile.style.left) || 0;
                    const oldTop = parseFloat(tile.style.top) || 0;
                    
                    if (oldLeft !== newLeft || oldTop !== newTop) {
                        tile.style.transition = 'all 0.15s ease-in-out';
                        tile.style.left = `${newLeft}px`;
                        tile.style.top = `${newTop}px`;
                        
                        // Обновляем значение если изменилось
                        if (parseInt(tile.textContent) !== value) {
                            tile.className = `tile tile-${value}`;
                            tile.textContent = value;
                            tile.classList.add('tile-merged');
                            setTimeout(() => {
                                tile.classList.remove('tile-merged');
                            }, 200);
                        }
                    } else if (parseInt(tile.textContent) !== value) {
                        // Только значение изменилось (слияние на месте)
                        tile.className = `tile tile-${value}`;
                        tile.textContent = value;
                        tile.classList.add('tile-merged');
                        setTimeout(() => {
                            tile.classList.remove('tile-merged');
                        }, 200);
                    }
                    
                    tile.dataset.row = row;
                    tile.dataset.col = col;
                }
            }
        }
    }
    
    // Сохраняем текущее состояние для следующего рендера
    GameState.previousBoard = GameState.board.map(row => [...row]);
}

// Отрисовка игрового поля (без анимации, для начальной загрузки)
function renderBoard() {
    const gameBoard = document.getElementById('gameBoard');
    const cells = gameBoard.querySelectorAll('.cell');
    
    // Удаляем все существующие плитки
    const tiles = gameBoard.querySelectorAll('.tile');
    tiles.forEach(tile => tile.remove());
    
    // Создаем плитки для ненулевых значений
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            const value = GameState.board[row][col];
            if (value !== 0) {
                const tile = document.createElement('div');
                tile.className = `tile tile-${value}`;
                tile.textContent = value;
                tile.dataset.row = row;
                tile.dataset.col = col;
                
                // Позиционирование плитки
                const cellIndex = row * BOARD_SIZE + col;
                const cell = cells[cellIndex];
                const rect = cell.getBoundingClientRect();
                const boardRect = gameBoard.getBoundingClientRect();
                
                tile.style.left = `${rect.left - boardRect.left}px`;
                tile.style.top = `${rect.top - boardRect.top}px`;
                
                gameBoard.appendChild(tile);
            }
        }
    }
}

// Обновление счета
function updateScore() {
    const scoreElement = document.getElementById('score');
    scoreElement.textContent = GameState.score;
}

// Сохранение состояния игры
function saveGameState() {
    const state = {
        board: GameState.board,
        score: GameState.score,
        history: GameState.history.slice(-10) // Сохраняем последние 10 состояний для undo
    };
    localStorage.setItem('2048_game_state', JSON.stringify(state));
}

// Загрузка состояния игры
function loadGameState() {
    const saved = localStorage.getItem('2048_game_state');
    if (saved) {
        try {
            const state = JSON.parse(saved);
            GameState.board = state.board || [];
            GameState.score = state.score || 0;
            GameState.history = state.history || [];
        } catch (e) {
            console.error('Ошибка загрузки состояния игры:', e);
        }
    }
}

// Настройка обработчиков событий
function setupEventListeners() {
    // Кнопка новой игры
    document.getElementById('newGameBtn').addEventListener('click', startNewGame);
    
    // Кнопка отмены
    document.getElementById('undoBtn').addEventListener('click', undoMove);
    
    // Кнопка лидеров
    document.getElementById('leadersBtn').addEventListener('click', showLeadersModal);
    document.getElementById('closeLeadersBtn').addEventListener('click', hideLeadersModal);
    
    // Модальное окно завершения игры
    document.getElementById('saveScoreBtn').addEventListener('click', saveScore);
    document.getElementById('restartBtn').addEventListener('click', startNewGame);
    
    // Управление клавиатурой
    document.addEventListener('keydown', handleKeyPress);
    
    // Мобильные кнопки управления
    document.getElementById('btnUp').addEventListener('click', () => move('up'));
    document.getElementById('btnDown').addEventListener('click', () => move('down'));
    document.getElementById('btnLeft').addEventListener('click', () => move('left'));
    document.getElementById('btnRight').addEventListener('click', () => move('right'));
    
    // Закрытие модальных окон при клике вне их
    document.getElementById('gameOverModal').addEventListener('click', (e) => {
        if (e.target.id === 'gameOverModal') {
            hideGameOverModal();
        }
    });
    
    document.getElementById('leadersModal').addEventListener('click', (e) => {
        if (e.target.id === 'leadersModal') {
            hideLeadersModal();
        }
    });
}

// Обработка нажатий клавиш
function handleKeyPress(e) {
    if (GameState.gameOver) return;
    
    const keyMap = {
        'ArrowUp': 'up',
        'ArrowDown': 'down',
        'ArrowLeft': 'left',
        'ArrowRight': 'right'
    };
    
    const direction = keyMap[e.key];
    if (direction) {
        e.preventDefault();
        move(direction);
    }
}

// Основная функция движения
function move(direction) {
    if (GameState.gameOver) return;
    
    // Сохраняем текущее состояние для undo и анимации
    const previousBoard = GameState.board.map(row => [...row]);
    saveStateForUndo();
    
    let moved = false;
    let scoreIncrease = 0;
    
    switch (direction) {
        case 'left':
            ({ moved, scoreIncrease } = moveLeft());
            break;
        case 'right':
            ({ moved, scoreIncrease } = moveRight());
            break;
        case 'up':
            ({ moved, scoreIncrease } = moveUp());
            break;
        case 'down':
            ({ moved, scoreIncrease } = moveDown());
            break;
    }
    
    if (moved) {
        GameState.score += scoreIncrease;
        // Добавляем 1-2 случайные плитки
        const tilesToAdd = Math.random() < 0.5 ? 1 : 2;
        for (let i = 0; i < tilesToAdd; i++) {
            addRandomTile();
        }
        renderBoardWithAnimation(previousBoard);
        updateScore();
        saveGameState();
        
        // Проверка окончания игры
        if (isGameOver()) {
            endGame();
        }
    }
}

// Сохранение состояния для undo
function saveStateForUndo() {
    const state = {
        board: GameState.board.map(row => [...row]),
        score: GameState.score
    };
    GameState.history.push(state);
    
    // Ограничиваем историю последними 10 состояниями
    if (GameState.history.length > 10) {
        GameState.history.shift();
    }
}

// Отмена хода
function undoMove() {
    if (GameState.gameOver) return;
    if (GameState.history.length === 0) return;
    
    const previousState = GameState.history.pop();
    GameState.board = previousState.board;
    GameState.score = previousState.score;
    
    renderBoard();
    updateScore();
    saveGameState();
}

// Движение влево
function moveLeft() {
    let moved = false;
    let scoreIncrease = 0;
    
    for (let row = 0; row < BOARD_SIZE; row++) {
        const originalRow = [...GameState.board[row]];
        const newRow = [];
        
        // Сдвигаем все ненулевые элементы влево
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (GameState.board[row][col] !== 0) {
                newRow.push(GameState.board[row][col]);
            }
        }
        
        // Множественное слияние: продолжаем объединять, пока есть пары
        let changed = true;
        while (changed && newRow.length > 1) {
            changed = false;
            for (let i = 0; i < newRow.length - 1; i++) {
                if (newRow[i] === newRow[i + 1]) {
                    newRow[i] *= 2;
                    scoreIncrease += newRow[i];
                    newRow.splice(i + 1, 1);
                    changed = true;
                    break; // Начинаем заново после слияния
                }
            }
        }
        
        // Заполняем нулями справа
        while (newRow.length < BOARD_SIZE) {
            newRow.push(0);
        }
        
        // Проверяем, было ли движение
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (originalRow[col] !== newRow[col]) {
                moved = true;
            }
        }
        
        GameState.board[row] = newRow;
    }
    
    return { moved, scoreIncrease };
}

// Движение вправо
function moveRight() {
    let moved = false;
    let scoreIncrease = 0;
    
    for (let row = 0; row < BOARD_SIZE; row++) {
        const originalRow = [...GameState.board[row]];
        const newRow = [];
        
        // Сдвигаем все ненулевые элементы вправо
        for (let col = BOARD_SIZE - 1; col >= 0; col--) {
            if (GameState.board[row][col] !== 0) {
                newRow.unshift(GameState.board[row][col]);
            }
        }
        
        // Множественное слияние: продолжаем объединять, пока есть пары
        let changed = true;
        while (changed && newRow.length > 1) {
            changed = false;
            for (let i = newRow.length - 1; i > 0; i--) {
                if (newRow[i] === newRow[i - 1]) {
                    newRow[i] *= 2;
                    scoreIncrease += newRow[i];
                    newRow.splice(i - 1, 1);
                    changed = true;
                    break; // Начинаем заново после слияния
                }
            }
        }
        
        // Заполняем нулями слева
        while (newRow.length < BOARD_SIZE) {
            newRow.unshift(0);
        }
        
        // Проверяем, было ли движение
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (originalRow[col] !== newRow[col]) {
                moved = true;
            }
        }
        
        GameState.board[row] = newRow;
    }
    
    return { moved, scoreIncrease };
}

// Движение вверх
function moveUp() {
    let moved = false;
    let scoreIncrease = 0;
    
    for (let col = 0; col < BOARD_SIZE; col++) {
        const originalCol = [];
        for (let row = 0; row < BOARD_SIZE; row++) {
            originalCol.push(GameState.board[row][col]);
        }
        
        const newCol = [];
        
        // Сдвигаем все ненулевые элементы вверх
        for (let row = 0; row < BOARD_SIZE; row++) {
            if (GameState.board[row][col] !== 0) {
                newCol.push(GameState.board[row][col]);
            }
        }
        
        // Множественное слияние: продолжаем объединять, пока есть пары
        let changed = true;
        while (changed && newCol.length > 1) {
            changed = false;
            for (let i = 0; i < newCol.length - 1; i++) {
                if (newCol[i] === newCol[i + 1]) {
                    newCol[i] *= 2;
                    scoreIncrease += newCol[i];
                    newCol.splice(i + 1, 1);
                    changed = true;
                    break; // Начинаем заново после слияния
                }
            }
        }
        
        // Заполняем нулями снизу
        while (newCol.length < BOARD_SIZE) {
            newCol.push(0);
        }
        
        // Проверяем, было ли движение
        for (let row = 0; row < BOARD_SIZE; row++) {
            if (originalCol[row] !== newCol[row]) {
                moved = true;
            }
            GameState.board[row][col] = newCol[row];
        }
    }
    
    return { moved, scoreIncrease };
}

// Движение вниз
function moveDown() {
    let moved = false;
    let scoreIncrease = 0;
    
    for (let col = 0; col < BOARD_SIZE; col++) {
        const originalCol = [];
        for (let row = 0; row < BOARD_SIZE; row++) {
            originalCol.push(GameState.board[row][col]);
        }
        
        const newCol = [];
        
        // Сдвигаем все ненулевые элементы вниз
        for (let row = BOARD_SIZE - 1; row >= 0; row--) {
            if (GameState.board[row][col] !== 0) {
                newCol.unshift(GameState.board[row][col]);
            }
        }
        
        // Множественное слияние: продолжаем объединять, пока есть пары
        let changed = true;
        while (changed && newCol.length > 1) {
            changed = false;
            for (let i = newCol.length - 1; i > 0; i--) {
                if (newCol[i] === newCol[i - 1]) {
                    newCol[i] *= 2;
                    scoreIncrease += newCol[i];
                    newCol.splice(i - 1, 1);
                    changed = true;
                    break; // Начинаем заново после слияния
                }
            }
        }
        
        // Заполняем нулями сверху
        while (newCol.length < BOARD_SIZE) {
            newCol.unshift(0);
        }
        
        // Проверяем, было ли движение
        for (let row = 0; row < BOARD_SIZE; row++) {
            if (originalCol[row] !== newCol[row]) {
                moved = true;
            }
            GameState.board[row][col] = newCol[row];
        }
    }
    
    return { moved, scoreIncrease };
}

// Проверка окончания игры
function isGameOver() {
    // Проверяем наличие пустых клеток
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (GameState.board[row][col] === 0) {
                return false;
            }
        }
    }
    
    // Проверяем возможность слияния
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            const current = GameState.board[row][col];
            
            // Проверяем соседей
            if (row < BOARD_SIZE - 1 && GameState.board[row + 1][col] === current) {
                return false;
            }
            if (col < BOARD_SIZE - 1 && GameState.board[row][col + 1] === current) {
                return false;
            }
        }
    }
    
    return true;
}

// Завершение игры
function endGame() {
    GameState.gameOver = true;
    showGameOverModal();
    hideMobileControls();
    saveGameState();
}

// Показ модального окна завершения игры
function showGameOverModal() {
    const modal = document.getElementById('gameOverModal');
    const finalScore = document.getElementById('finalScore');
    const nameInputContainer = document.getElementById('nameInputContainer');
    const savedMessage = document.getElementById('savedMessage');
    
    finalScore.textContent = GameState.score;
    modal.classList.add('active');
    nameInputContainer.style.display = 'block';
    savedMessage.style.display = 'none';
    document.getElementById('playerName').value = '';
}

// Скрытие модального окна завершения игры
function hideGameOverModal() {
    const modal = document.getElementById('gameOverModal');
    modal.classList.remove('active');
}

// Сохранение результата в лидерборд
function saveScore() {
    const playerName = document.getElementById('playerName').value.trim();
    
    if (!playerName) {
        alert('Пожалуйста, введите ваше имя');
        return;
    }
    
    const nameInputContainer = document.getElementById('nameInputContainer');
    const savedMessage = document.getElementById('savedMessage');
    
    // Сохраняем в лидерборд
    const leaderboard = getLeaderboard();
    leaderboard.push({
        name: playerName,
        score: GameState.score,
        date: new Date().toLocaleString('ru-RU')
    });
    
    // Сортируем по очкам (по убыванию) и берем топ-10
    leaderboard.sort((a, b) => b.score - a.score);
    const top10 = leaderboard.slice(0, 10);
    
    localStorage.setItem('2048_leaderboard', JSON.stringify(top10));
    
    // Скрываем инпут и показываем сообщение
    nameInputContainer.style.display = 'none';
    savedMessage.style.display = 'block';
}

// Получение лидерборда
function getLeaderboard() {
    const saved = localStorage.getItem('2048_leaderboard');
    return saved ? JSON.parse(saved) : [];
}

// Показ модального окна лидеров
function showLeadersModal() {
    const modal = document.getElementById('leadersModal');
    const tbody = document.getElementById('leadersTableBody');
    
    // Очищаем таблицу
    while (tbody.firstChild) {
        tbody.removeChild(tbody.firstChild);
    }
    
    const leaderboard = getLeaderboard();
    
    if (leaderboard.length === 0) {
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.setAttribute('colspan', '4');
        cell.textContent = 'Пока нет рекордов';
        cell.style.textAlign = 'center';
        cell.style.padding = '20px';
        row.appendChild(cell);
        tbody.appendChild(row);
    } else {
        leaderboard.forEach((entry, index) => {
            const row = document.createElement('tr');
            
            const placeCell = document.createElement('td');
            placeCell.textContent = index + 1;
            row.appendChild(placeCell);
            
            const nameCell = document.createElement('td');
            nameCell.textContent = entry.name;
            row.appendChild(nameCell);
            
            const scoreCell = document.createElement('td');
            scoreCell.textContent = entry.score;
            row.appendChild(scoreCell);
            
            const dateCell = document.createElement('td');
            dateCell.textContent = entry.date;
            row.appendChild(dateCell);
            
            tbody.appendChild(row);
        });
    }
    
    modal.classList.add('active');
    hideMobileControls();
}

// Скрытие модального окна лидеров
function hideLeadersModal() {
    const modal = document.getElementById('leadersModal');
    modal.classList.remove('active');
    if (!GameState.gameOver) {
        showMobileControls();
    }
}

// Показ/скрытие мобильных кнопок управления
function showMobileControls() {
    const mobileControls = document.getElementById('mobileControls');
    if (window.innerWidth <= 768 && !GameState.gameOver) {
        mobileControls.style.display = 'flex';
    }
}

function hideMobileControls() {
    const mobileControls = document.getElementById('mobileControls');
    mobileControls.style.display = 'none';
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    initGame();
    if (!GameState.gameOver && window.innerWidth <= 768) {
        showMobileControls();
    }
});

// Обработка изменения размера окна
window.addEventListener('resize', () => {
    if (!GameState.gameOver && window.innerWidth <= 768) {
        showMobileControls();
    } else {
        hideMobileControls();
    }
});

