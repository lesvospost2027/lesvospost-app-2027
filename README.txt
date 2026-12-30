LESVOSPOST APP V29 – INSTALL REPAIR + AD MANAGER + ONESIGNAL WEB PUSH

ΒΑΣΗ
- Διατηρεί τη V28: V26 Editorial Archive, V27.1 ad-slot routing και OneSignal Web SDK v16.
- Προσθέτει πλήρες manifest, εικονίδια, service worker precache και ορατό κουμπί εγκατάστασης με browser-aware οδηγίες.
- Δεν αλλάζει το περιεχόμενο των στηλών, το feed, το Web TV ή την ανάγνωση άρθρων.

ΤΙ ΠΕΡΙΕΧΕΙ ΤΟ ZIP
- index.html, app.js, sw.js, ads-config.js, pwa-install.js, manifest.webmanifest
- assets/icon-192.png, assets/icon-512.png, assets/lesvospost-app-header.webp
- push/onesignal/OneSignalSDKWorker.js

GITHUB PAGES DEPLOY
1. Αποσυμπιέστε το ZIP. Τα αρχεία βρίσκονται στον φάκελο LESVOSPOST_APP_V29_INSTALL_REPAIR_COMPLETE.
2. Ανεβάστε/αντικαταστήστε στη ρίζα του repository τα index.html, app.js, sw.js, ads-config.js, pwa-install.js, manifest.webmanifest.
3. Ανεβάστε/αντικαταστήστε τα assets/icon-192.png, assets/icon-512.png και assets/lesvospost-app-header.webp. Διατηρήστε τυχόν άλλα assets του repository.
4. Ανεβάστε το push/onesignal/OneSignalSDKWorker.js στην ίδια διαδρομή.
5. Commit στο main.

ONESIGNAL – TYPICAL SITE
- Στο dashboard πρέπει να είναι ρυθμισμένα τα service worker paths ώστε να αντιστοιχούν ακριβώς στο public path: /lesvospost-app-2027/push/onesignal/ και filename OneSignalSDKWorker.js.
- Μην ορίσετε επιπλέον serviceWorkerPath στο JS όταν χρησιμοποιείται Typical Site integration. Το dashboard path είναι η πηγή ρύθμισης.
- Το App ID είναι δημόσιο και βρίσκεται στο index.html. Μην ανεβάζετε REST API key.

ΕΓΚΑΤΑΣΤΑΣΗ ΣΕ ΣΥΣΚΕΥΕΣ
Android Chrome: το κουμπί εμφανίζει το native install prompt όταν ο browser το διαθέσει. Αν όχι, εμφανίζει οδηγίες για Μενού > Εγκατάσταση εφαρμογής / Προσθήκη στην αρχική.
iPhone/iPad: ανοίξτε στο Safari > Κοινή χρήση > Προσθήκη στην οθόνη Αφετηρίας > Προσθήκη. Δεν υπάρχει web API που να επιβάλλει την εγκατάσταση από κουμπί.
Desktop: Chrome/Edge εμφανίζουν install prompt όταν πληρούνται τα κριτήρια.

ΣΗΜΑΝΤΙΚΟ ΓΙΑ ΤΟ «ΑΝΟΙΓΜΑ ΕΦΑΡΜΟΓΗΣ»
- Το manifest δεν μπορεί να εξαναγκάσει αυτόματη εγκατάσταση. Ο browser ελέγχει την επιλεξιμότητα και ο χρήστης επιβεβαιώνει.
- Αν το κουμπί του browser γράφει «Άνοιγμα εφαρμογής», μπορεί να σημαίνει ότι η PWA έχει ήδη εγκατασταθεί/συσχετιστεί στη συσκευή. Ελέγξτε την οθόνη εφαρμογών και το display-mode standalone.
- Το iOS δεν υποστηρίζει beforeinstallprompt. Η εγκατάσταση γίνεται χειροκίνητα από το Safari Share menu.

VALIDATION
- JavaScript syntax check app.js, pwa-install.js, ads-config.js, sw.js.
- JSON parse manifest.webmanifest.
- Έλεγχος ύπαρξης όλων των precache αρχείων και OneSignal worker.
- Δεν έχει γίνει live deployment check ή end-to-end test σε πραγματικές συσκευές. Μετά το deploy απαιτείται έλεγχος Chrome Android και Safari iOS.
