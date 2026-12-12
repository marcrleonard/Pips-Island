if ('serviceWorker' in navigator && window.isSecureContext) {
  const offlineButton = document.getElementById('offline');
  navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'})
    .then(() => navigator.serviceWorker.ready)
    .then(registration => {
      function request(action){
        const channel = new MessageChannel();
        offlineButton.disabled = true;
        if (action === 'save') offlineButton.textContent = 'Saving for offline play…';
        channel.port1.onmessage = ({data}) => {
          if (data.total) {
            offlineButton.textContent = 'Saving for offline play… ' + Math.floor(data.done * 100 / data.total) + '%';
            return;
          }
          channel.port1.close();
          offlineButton.hidden = false;
          offlineButton.disabled = data.ready === true;
          if (data.ready) offlineButton.textContent = 'Ready to play offline';
          else if (data.error) offlineButton.textContent = 'Couldn’t save. Tap to retry';
          else offlineButton.textContent = 'Save for offline play · GAME_SIZE MB';
        };
        registration.active.postMessage(action, [channel.port2]);
      }
      offlineButton.onclick = () => request('save');
      request('status');
    }).catch(console.warn);
}
