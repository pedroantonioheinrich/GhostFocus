function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

function updateTimer() {
  chrome.runtime.sendMessage({ command: "GET_STATUS" }, (response) => {
    // Tratamento de erro de conexão silencioso
    if (chrome.runtime.lastError) return;

    if (response) {
      const timerDisplay = document.getElementById("timer");
      timerDisplay.textContent = formatTime(response.timeLeft);

      // Lógica de Liberação:
      // Se o modo mudar para pausa, ou o timer zerar, ou o sistema for parado
      if (response.mode === "pausa" || !response.isRunning || response.timeLeft <= 0) {
        // Tenta voltar para a página que o usuário queria acessar
        if (window.history.length > 1) {
          window.history.back();
        } else {
          // Caso não haja histórico (abriu o link direto bloqueado), fecha a aba ou limpa o aviso
          window.close();
        }
      }
    }
  });
}

// Escuta atualizações diretas do background para o timer ficar fluido
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "TICK") {
    document.getElementById("timer").textContent = formatTime(message.timeLeft);
  }
});

// Atualiza o estado ao carregar e mantém o polling de segurança
updateTimer();
setInterval(updateTimer, 1000);