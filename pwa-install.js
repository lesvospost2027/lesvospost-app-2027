(() => {
  const $ = id => document.getElementById(id);
  const btn = $('installAppBtn');
  const strip = $('installStrip');
  const status = $('installStatus');
  const modal = $('installModal');
  const instructions = $('installInstructions');
  if (!btn || !strip || !status || !modal || !instructions) return;

  let deferredPrompt = null;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
  const isAndroid = /android/i.test(navigator.userAgent);

  function showStatus(message, visible = true) {
    status.textContent = message;
    status.hidden = !visible;
  }
  function showModal(html) {
    instructions.innerHTML = html;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  if (isStandalone()) {
    strip.hidden = true;
    showStatus('Το LesvosPost είναι ήδη εγκατεστημένο στη συσκευή σας.', true);
  } else {
    strip.hidden = false;
    btn.textContent = 'Εγκατάσταση';
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
    if (!isStandalone()) {
      strip.hidden = false;
      btn.textContent = 'Εγκατάσταση';
      showStatus('Η εγκατάσταση είναι διαθέσιμη σε αυτή τη συσκευή.', true);
    }
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    strip.hidden = true;
    showStatus('Η εφαρμογή LesvosPost εγκαταστάθηκε επιτυχώς.', true);
  });

  btn.addEventListener('click', async () => {
    if (isStandalone()) {
      showStatus('Η εφαρμογή LesvosPost είναι ήδη εγκατεστημένη.', true);
      return;
    }
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice.catch(() => null);
      if (choice && choice.outcome === 'accepted') {
        showStatus('Η εγκατάσταση ξεκίνησε. Ακολουθήστε το μήνυμα του browser.', true);
      } else {
        showStatus('Η εγκατάσταση δεν ολοκληρώθηκε. Μπορείτε να δοκιμάσετε ξανά από εδώ.', true);
      }
      deferredPrompt = null;
      return;
    }
    if (isIOS) {
      showModal('<p>Για να εγκαταστήσετε το LesvosPost στο iPhone ή iPad:</p><ol><li>Ανοίξτε τη σελίδα από το <strong>Safari</strong>.</li><li>Πατήστε το κουμπί <strong>Κοινή χρήση</strong> (τετράγωνο με βέλος).</li><li>Επιλέξτε <strong>Προσθήκη στην οθόνη Αφετηρίας</strong>.</li><li>Πατήστε <strong>Προσθήκη</strong>.</li></ol><p>Οι ειδοποιήσεις Web Push σε iPhone/iPad απαιτούν iOS/iPadOS 16.4 ή νεότερο και εγκατάσταση στην οθόνη Αφετηρίας.</p>');
    } else if (isAndroid) {
      showModal('<p>Για να εγκαταστήσετε το LesvosPost:</p><ol><li>Πατήστε το μενού <strong>⋮</strong> του Chrome.</li><li>Επιλέξτε <strong>Εγκατάσταση εφαρμογής</strong> ή <strong>Προσθήκη στην αρχική οθόνη</strong>.</li><li>Επιβεβαιώστε την εγκατάσταση.</li></ol><p>Αν δεν εμφανίζεται η επιλογή, ανοίξτε ξανά τη σελίδα στο Chrome και περιμένετε να ολοκληρωθεί η φόρτωσή της.</p>');
    } else {
      showModal('<p>Ανοίξτε το μενού του browser και επιλέξτε <strong>Install LesvosPost</strong> ή <strong>Εγκατάσταση εφαρμογής</strong>, εφόσον υποστηρίζεται από τη συσκευή σας.</p><p>Σε browser που δεν υποστηρίζει εγκατάσταση PWA, μπορείτε να χρησιμοποιείτε κανονικά το LesvosPost από αυτή τη σελίδα.</p>');
    }
  });

  $('closeInstallModal').addEventListener('click', closeModal);
  modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
  window.addEventListener('pageshow', () => {
    if (isStandalone()) { strip.hidden = true; showStatus('Το LesvosPost είναι ήδη εγκατεστημένο στη συσκευή σας.', true); }
  });
})();
