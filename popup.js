const timerDisplay = document.getElementById("timer");
const focusBtn = document.getElementById("focusBtn");
const breakBtn = document.getElementById("breakBtn");
const stopBtn = document.getElementById("stopBtn");
const statusDisplay = document.getElementById("status");

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

// Função para buscar o estado atual do background e atualizar o visual
function updatePopup() {
  chrome.runtime.sendMessage({ command: "GET_STATUS" }, (response) => {
    if (chrome.runtime.lastError) {
      return; // Evita erros de conexão se o background estiver reiniciando
    }

    if (response) {
      timerDisplay.textContent = formatTime(response.timeLeft);
      const badge = statusDisplay;

      if (response.isRunning) {
        if (response.mode === 'foco') {
          statusDisplay.textContent = "FOCO ATIVO";
          badge.style.color = "#00ff88"; // Verde Neon
          badge.parentElement.style.background = "rgba(0, 255, 136, 0.1)";
        } else {
          statusDisplay.textContent = "EM PAUSA";
          badge.style.color = "#ffaa00"; // Laranja Pausa
          badge.parentElement.style.background = "rgba(255, 170, 0, 0.1)";
        }
      } else {
        statusDisplay.textContent = "SISTEMA PRONTO";
        badge.style.color = "#94a3b8"; // Cinza
        badge.parentElement.style.background = "rgba(148, 163, 184, 0.1)";
      }
    }
  });
}

// Escuta atualizações enviadas em tempo real (TICK)
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "TICK") {
    timerDisplay.textContent = formatTime(message.timeLeft);
  }
});

// Botão Iniciar Foco (25 min)
focusBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage(
    {
      command: "START_TIMER",
      duration: 25 * 60,
      mode: 'foco'
    },
    () => updatePopup()
  );
});

// Botão Iniciar Pausa (5 min)
breakBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage(
    {
      command: "START_TIMER",
      duration: 5 * 60,
      mode: 'pausa'
    },
    () => updatePopup()
  );
});

// Botão Parar / Desativar
stopBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ command: "STOP_TIMER" }, () => {
    timerDisplay.textContent = "25:00";
    updatePopup();
  });
});

// Sincroniza o estado ao abrir e mantém atualização constante
updatePopup();
setInterval(updatePopup, 1000);