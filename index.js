(() => {
  // Ожидание готовности DOM перед инициализацией
  function setupGame() {
    function initializeGame() {
      // Запуск игры в IIFE
      (function () {
        // === КОНСТАНТЫ ===
        const CARD_SYMBOLS = [
          { symbol: '♠', color: 'black' },
          { symbol: '♥', color: 'red' },
          { symbol: '♦', color: 'red' },
          { symbol: '♣', color: 'black' },
          { symbol: '★', color: 'black' },
          { symbol: '●', color: 'red' },
          { symbol: '▲', color: 'black' },
          { symbol: '■', color: 'red' },
          { symbol: '☀', color: 'red' },
          { symbol: '☁', color: 'black' },
          { symbol: '♪', color: 'red' },
          { symbol: '⚡', color: 'black' },
          { symbol: '✿', color: 'red' },
          { symbol: '⚓', color: 'black' },
          { symbol: '✈', color: 'red' }
        ];

        const GRID_SIZES = {
          '4x3': { cols: 4, rows: 3, pairs: 6 },
          '4x4': { cols: 4, rows: 4, pairs: 8 },
          '6x4': { cols: 6, rows: 4, pairs: 12 },
          '6x5': { cols: 6, rows: 5, pairs: 15 }
        };

        // Определение типа устройства
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|OperaMini/i.test(navigator.userAgent);
        const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

        // === СОСТОЯНИЕ ИГРЫ ===
        let gameState = {
          cards: [],
          flippedCards: [],
          matchedPairs: 0,
          totalPairs: 0,
          moves: 0,
          timer: 0,
          timerInterval: null,
          isLocked: false,
          isGameWon: false,
          startTime: null,
          currentSize: '4x3',
          hintsUsed: 0
        };

        // === DOM ЭЛЕМЕНТЫ ===
        const widget = document.getElementById('memory-widget');
        const boardEl = widget.querySelector('#game-board');
        const movesEl = widget.querySelector('#moves-count');
        const timerEl = widget.querySelector('#timer-display');
        const pairsEl = widget.querySelector('#pairs-count');
        const newGameBtn = widget.querySelector('#new-game-btn');
        const hintBtn = widget.querySelector('#hint-btn');
        const shuffleBtn = widget.querySelector('#shuffle-btn');
        const winMessage = widget.querySelector('#win-message');
        const playAgainBtn = widget.querySelector('#play-again-btn');
        const startScreen = widget.querySelector('#start-screen');
        const startGameBtn = widget.querySelector('#start-game-btn');
        const winTimeEl = widget.querySelector('#win-time');
        const winMovesEl = widget.querySelector('#win-moves');
        const winRatingEl = widget.querySelector('#win-rating');
        const diffBtns = widget.querySelectorAll('.diff-btn');

        // === КЛАСС КАРТОЧКИ ===
        class MemoryCard {
          constructor(id, symbolData) {
            this.id = id;
            this.symbol = symbolData.symbol;
            this.color = symbolData.color;
            this.isFlipped = false;
            this.isMatched = false;
            this.element = this.createElement();
          }

          createElement() {
            const card = document.createElement('div');
            card.className = 'memory-card';
            card.dataset.id = this.id;

            const back = document.createElement('div');
            back.className = 'card-face card-back';

            const front = document.createElement('div');
            front.className = `card-face card-front ${this.color}`;
            front.textContent = this.symbol;

            card.appendChild(back);
            card.appendChild(front);

            return card;
          }

          flip() {
            if (this.isFlipped || this.isMatched) return;
            this.isFlipped = true;
            this.element.classList.add('flipped');
          }

          unflip() {
            if (this.isMatched) return;
            this.isFlipped = false;
            this.element.classList.remove('flipped');
          }

          match() {
            this.isMatched = true;
            this.element.classList.add('matched', 'match-anim');
          }

          showWrong() {
            this.element.classList.add('wrong');
            setTimeout(() => {
              this.element.classList.remove('wrong');
            }, 300);
          }
        }

        // === УТИЛИТЫ ===

        // Перемешивание массива (Fisher-Yates)
        function shuffle(array) {
          const arr = [...array];
          for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
          }
          return arr;
        }

        // Форматирование времени
        function formatTime(seconds) {
          const minutes = Math.floor(seconds / 60);
          const secs = seconds % 60;
          return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }

        // Вычисление рейтинга
        function calculateRating(moves, totalPairs) {
          const perfectMoves = totalPairs;
          const ratio = moves / perfectMoves;
          if (ratio <= 1.5) return '⭐⭐⭐';
          if (ratio <= 2.5) return '⭐⭐';
          return '⭐';
        }

        // === ИНИЦИАЛИЗАЦИЯ ИГРЫ ===
        function initGame() {
          // Очистка предыдущего состояния
          if (gameState.timerInterval) {
            clearInterval(gameState.timerInterval);
            gameState.timerInterval = null;
          }

          const sizeConfig = GRID_SIZES[gameState.currentSize];

          gameState = {
            cards: [],
            flippedCards: [],
            matchedPairs: 0,
            totalPairs: sizeConfig.pairs,
            moves: 0,
            timer: 0,
            timerInterval: null,
            isLocked: false,
            isGameWon: false,
            startTime: null,
            currentSize: gameState.currentSize,
            hintsUsed: 0
          };

          // Создание пар карточек
          createCards(sizeConfig.pairs);

          // Обновление UI
          updateStats();
          updateTimer();
          startTimer();
          renderBoard();

          // Скрытие оверлеев
          winMessage.classList.add('hidden');
          startScreen.classList.add('hidden');
        }

        // Создание карточек
        function createCards(numPairs) {
          const symbols = CARD_SYMBOLS.slice(0, numPairs);
          const cardPairs = [];

          // Создаём по 2 карточки на каждый символ
          symbols.forEach((symbolData, index) => {
            cardPairs.push(new MemoryCard(index, symbolData));
            cardPairs.push(new MemoryCard(index, symbolData));
          });

          // Перемешиваем
          gameState.cards = shuffle(cardPairs);
        }

        // === ОТРИСОВКА ===

        // Отрисовка игрового поля
        function renderBoard() {
          boardEl.innerHTML = '';
          boardEl.className = `game-board size-${gameState.currentSize}`;

          gameState.cards.forEach((card, index) => {
            boardEl.appendChild(card.element);
            card.element.addEventListener('click', () => handleCardClick(card));
          });
        }

        // Обновление статистики
        function updateStats() {
          movesEl.textContent = gameState.moves;
          pairsEl.textContent = `${gameState.matchedPairs}/${gameState.totalPairs}`;
        }

        // === ТАЙМЕР ===
        let timerStartTime = null;
        let lastTimerValue = 0;

        function startTimer() {
          if (gameState.timerInterval) {
            clearInterval(gameState.timerInterval);
            gameState.timerInterval = null;
          }
          timerStartTime = Date.now();
          gameState.startTime = timerStartTime;
          gameState.timer = 0;
          lastTimerValue = 0;

          gameState.timerInterval = setInterval(() => {
            if (!gameState.isGameWon && timerStartTime) {
              const elapsed = Math.floor((Date.now() - timerStartTime) / 1000);
              if (elapsed !== lastTimerValue) {
                lastTimerValue = elapsed;
                gameState.timer = elapsed;
                updateTimer();
              }
            }
          }, 100);
        }

        function stopTimer() {
          if (gameState.timerInterval) {
            clearInterval(gameState.timerInterval);
            gameState.timerInterval = null;
          }
          timerStartTime = null;
        }

        function updateTimer() {
          timerEl.textContent = formatTime(gameState.timer);
        }

        // === ЛОГИКА ИГРЫ ===

        // Обработка клика по карточке
        function handleCardClick(card) {
          // Игнорируем если заблокировано или карта уже открыта/совпала
          if (gameState.isLocked) return;
          if (card.isFlipped || card.isMatched) return;

          // Переворачиваем карту
          card.flip();
          gameState.flippedCards.push(card);

          // Если открыты 2 карты — проверяем пару
          if (gameState.flippedCards.length === 2) {
            gameState.moves++;
            updateStats();
            checkForMatch();
          }
        }

        // Проверка на совпадение
        function checkForMatch() {
          const [card1, card2] = gameState.flippedCards;

          if (card1.id === card2.id) {
            // Пара найдена!
            gameState.isLocked = true;
            setTimeout(() => {
              card1.match();
              card2.match();
              gameState.matchedPairs++;
              gameState.flippedCards = [];
              gameState.isLocked = false;
              updateStats();

              // Проверка победы
              if (gameState.matchedPairs === gameState.totalPairs) {
                handleWin();
              }
            }, 300);
          } else {
            // Не совпали — переворачиваем обратно
            gameState.isLocked = true;
            setTimeout(() => {
              card1.showWrong();
              card2.showWrong();
            }, 300);
            setTimeout(() => {
              card1.unflip();
              card2.unflip();
              gameState.flippedCards = [];
              gameState.isLocked = false;
            }, 1000);
          }
        }

        // Обработка победы
        function handleWin() {
          gameState.isGameWon = true;
          stopTimer();

          // Обновляем окно победы
          winTimeEl.textContent = formatTime(gameState.timer);
          winMovesEl.textContent = gameState.moves;
          winRatingEl.textContent = calculateRating(gameState.moves, gameState.totalPairs);

          // Показываем с задержкой
          setTimeout(() => {
            winMessage.classList.remove('hidden');
          }, 500);

          // Вибрация на мобильных
          if (navigator.vibrate) {
            navigator.vibrate([100, 50, 100, 50, 200]);
          }
        }

        // === ПОДСКАЗКА ===
        function showHint() {
          if (gameState.isLocked || gameState.isGameWon) return;

          // Находим пару неоткрытых совпадающих карт
          const unmatchedCards = gameState.cards.filter(c => !c.isMatched && !c.isFlipped);
          if (unmatchedCards.length < 2) return;

          // Ищем пару
          for (let i = 0; i < unmatchedCards.length; i++) {
            for (let j = i + 1; j < unmatchedCards.length; j++) {
              if (unmatchedCards[i].id === unmatchedCards[j].id) {
                // Показываем подсказку
                gameState.isLocked = true;
                unmatchedCards[i].flip();
                unmatchedCards[j].flip();
                gameState.hintsUsed++;

                // Через 1 секунду убираем
                setTimeout(() => {
                  unmatchedCards[i].unflip();
                  unmatchedCards[j].unflip();
                  gameState.isLocked = false;
                }, 1000);

                // Подсказка стоит 1 ход
                gameState.moves++;
                updateStats();
                return;
              }
            }
          }
        }

        // === ПЕРЕМЕШИВАНИЕ ===
        function reshuffleCards() {
          if (gameState.isGameWon) return;

          // Собираем неоткрытые карты
          const unmatchedCards = gameState.cards.filter(c => !c.isMatched);

          // Перемешиваем только неоткрытые
          const shuffledUnmatched = shuffle(unmatchedCards);

          // Обновляем позиции
          const newCards = [];
          let unmatchedIdx = 0;

          // Сохраняем позиции совпавших карт
          const originalCards = boardEl.children;
          for (let i = 0; i < originalCards.length; i++) {
            const cardObj = gameState.cards.find(c => c.element === originalCards[i]);
            if (cardObj && cardObj.isMatched) {
              newCards.push(cardObj);
            } else if (unmatchedIdx < shuffledUnmatched.length) {
              newCards.push(shuffledUnmatched[unmatchedIdx++]);
            }
          }

          // Если что-то потерялось — добавляем оставшиеся
          while (unmatchedIdx < shuffledUnmatched.length) {
            newCards.push(shuffledUnmatched[unmatchedIdx++]);
          }

          gameState.cards = newCards;

          // Перерисовываем
          renderBoard();

          // Считаем за ход
          gameState.moves++;
          updateStats();
        }

        // === ОБРАБОТЧИКИ КНОПОК ===
        newGameBtn.addEventListener('click', initGame);
        playAgainBtn.addEventListener('click', initGame);
        hintBtn.addEventListener('click', showHint);
        shuffleBtn.addEventListener('click', reshuffleCards);
        startGameBtn.addEventListener('click', initGame);

        // Переключение сложности
        diffBtns.forEach(btn => {
          btn.addEventListener('click', () => {
            diffBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            gameState.currentSize = btn.dataset.size;
            initGame();
          });
        });

        // Обработчик клавиши Space для новой игры
        document.addEventListener('keydown', function (e) {
          if (!(e.code === 'Space' || e.keyCode === 32)) return;
          if (!widget || !widget.contains(e.target)) return;
          e.preventDefault();
          initGame();
        });

        // Предотвращение зума на мобильных
        if (hasTouch) {
          document.addEventListener('gesturestart', function (e) {
            e.preventDefault();
          });
          let lastTouchEnd = 0;
          document.addEventListener('touchend', function (e) {
            const now = Date.now();
            if (now - lastTouchEnd <= 300) {
              e.preventDefault();
            }
            lastTouchEnd = now;
          }, false);
        }

        // ==========================================
        // АВТОМАТИЧЕСКАЯ ОЧИСТКА ПАМЯТИ
        // ==========================================
        let cleanupExecuted = false;
        let containerChecker = null;

        function performCleanup() {
          if (cleanupExecuted) return;
          cleanupExecuted = true;
          console.log('Memory cleanup started...');

          if (containerChecker) clearInterval(containerChecker);
          if (gameState.timerInterval) clearInterval(gameState.timerInterval);

          // Удаляем обработчики
          if (newGameBtn) newGameBtn.removeEventListener('click', initGame);
          if (playAgainBtn) playAgainBtn.removeEventListener('click', initGame);
          if (hintBtn) hintBtn.removeEventListener('click', showHint);
          if (shuffleBtn) shuffleBtn.removeEventListener('click', reshuffleCards);
          if (startGameBtn) startGameBtn.removeEventListener('click', initGame);

          // Удаляем виджет
          const widgetEl = document.getElementById('memory-widget');
          if (widgetEl) {
            widgetEl.remove();
          }

          if (window.destroyMemory) {
            delete window.destroyMemory;
          }

          console.log('Memory cleanup completed');
        }

        // Проверка наличия контейнера в DOM
        containerChecker = setInterval(() => {
          const widgetEl = document.getElementById('memory-widget');
          if (!widgetEl || !document.body.contains(widgetEl)) {
            performCleanup();
          }
        }, 1000);

        // Экспортируем функцию для ручной очистки
        window.destroyMemory = performCleanup;

        // Показываем стартовый экран
        startScreen.classList.remove('hidden');

      })(); // End of game IIFE
    } // End of initializeGame function

    initializeGame();
  } // End of setupGame function

  // Проверка готовности DOM
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupGame);
  } else {
    setupGame();
  }

})();