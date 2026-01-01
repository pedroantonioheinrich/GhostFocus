let timerInterval;
let timeLeft = 25 * 60;
let isRunning = false;
let currentMode = 'foco'; // Armazena se é foco ou pausa

// Função para dar refresh em todas as abas (exceto páginas internas do Chrome)
const refreshAllTabs = () => {
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach((tab) => {
      // Verifica se a aba tem uma URL válida e não é uma página protegida do sistema
      if (tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('about:')) {
        chrome.tabs.reload(tab.id);
      }
    });
  });
};

// Função para ativar/desativar as regras de bloqueio
const setBlockRules = async (enable) => {
  try {
    if (enable) {
      await chrome.declarativeNetRequest.updateEnabledRulesets({
        enableRulesetIds: ["block_rules"],
      });
      // Executa o refresh automático assim que o bloqueio é ativado
      refreshAllTabs();
    } else {
      await chrome.declarativeNetRequest.updateEnabledRulesets({
        disableRulesetIds: ["block_rules"],
      });
    }
  } catch (err) {
    console.error("Erro ao atualizar regras:", err);
  }
};

function startTimer(duration, mode) {
  clearInterval(timerInterval);
  timeLeft = duration;
  isRunning = true;
  currentMode = mode;

  // Lógica Pomodoro: Só bloqueia sites e faz refresh se o modo for 'foco'
  if (mode === 'foco') {
    setBlockRules(true);
  } else {
    setBlockRules(false);
  }

  timerInterval = setInterval(() => {
    timeLeft--;

    // Envia atualização para o popup
    chrome.runtime.sendMessage(
      { type: "TICK", timeLeft: timeLeft },
      () => {
        if (chrome.runtime.lastError) return;
      }
    );

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      isRunning = false;
      setBlockRules(false); // Libera os sites ao terminar

      // Notificação personalizada baseada no modo
      const notifTitle = mode === 'foco' ? "Foco Finalizado!" : "Pausa Terminada!";
      const notifMsg = mode === 'foco' ? "Hora de descansar um pouco." : "Vamos voltar ao trabalho?";

      chrome.notifications.create({
        type: "basic",
        iconUrl: chrome.runtime.getURL("GhostFocus.png"),
        title: notifTitle,
        message: notifMsg,
        priority: 2,
      });
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
  timeLeft = 25 * 60;
  isRunning = false;
  setBlockRules(false);
}

// Escutador de comandos
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.command === "START_TIMER") {
    startTimer(request.duration, request.mode);
    sendResponse({ status: "started" });
  } else if (request.command === "STOP_TIMER") {
    stopTimer();
    sendResponse({ status: "stopped" });
  } else if (request.command === "GET_STATUS") {
    sendResponse({
      timeLeft: timeLeft,
      isRunning: isRunning,
      mode: currentMode
    });
  }
  return true;
});