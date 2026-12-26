# LESVOSPOST APP 2027 — ZERO COST STARTER

Πρώτο λειτουργικό PWA prototype για Android και iPhone, με ζωντανή ανάγνωση των δημόσιων αναρτήσεων Blogger.

## Τι περιλαμβάνει τώρα
- Mobile-first αρχική σελίδα με την επίσημη χρωματική ταυτότητα LesvosPost.
- Φόρτωση τελευταίων άρθρων από το δημόσιο Blogger feed.
- Φίλτρα κατηγοριών και αναζήτηση.
- Προβολή σύντομης προεπισκόπησης και σύνδεσμος προς το πλήρες άρθρο.
- Αποθήκευση αγαπημένων στη συσκευή.
- PWA manifest, εικονίδια και βασικό service worker για cache/offline shell.

## Σημαντικά όρια της πρώτης έκδοσης
- Αυτό είναι PWA, όχι ακόμη native APK/IPA ούτε δημοσιευμένη εφαρμογή στα stores.
- Η ακρόαση άρθρων, push notifications, analytics διαφημίσεων και ασφαλής αποστολή καταγγελιών δεν ενεργοποιούνται σε αυτή την πρώτη έκδοση.
- Το Blogger JSON-in-script feed πρέπει να δοκιμαστεί από το τελικό hosting και να επιβεβαιωθεί ότι είναι διαθέσιμο.
- Το service worker χρειάζεται HTTPS. Για μηδενικό κόστος μπορεί να φιλοξενηθεί σε δωρεάν static hosting, π.χ. GitHub Pages.
- Μην ανεβάσεις το αρχείο σε production πριν ολοκληρωθεί δοκιμή σε πραγματικά Android/iPhone.

## Δοκιμή
1. Ανέβασε ΟΛΟ τον φάκελο σε HTTPS static hosting.
2. Άνοιξε τη διεύθυνση από Android Chrome ή iPhone Safari.
3. Android: μενού ⋮ → Install app / Add to Home screen.
4. iPhone: Share → Add to Home Screen.
5. Έλεγξε ότι φορτώνονται τίτλοι, φωτογραφίες, ημερομηνίες και σύνδεσμοι.

## Επόμενα τεχνικά βήματα
1. Έλεγχος πραγματικής απόκρισης του Blogger feed.
2. Εμπλουτισμός με τις ακριβείς κατηγορίες/labels του LesvosPost.
3. Βελτίωση άρθρου με πλήρες κείμενο ή webview.
4. Προσθήκη προσβασιμότητας, πολιτικής απορρήτου και analytics χωρίς cookies όπου γίνεται.
5. Push notifications μόνο αφού επιλεγεί δωρεάν πάροχος και στηθεί ασφαλές backend.
6. Native wrappers Android/iOS μόνο όταν αποφασιστεί η μετάβαση στα stores.

## Αρχεία
- `index.html`: UI
- `app.js`: Blogger feed, αναζήτηση, κατηγορίες, αγαπημένα
- `manifest.webmanifest`: PWA manifest
- `sw.js`: offline shell/cache
- `assets/`: αυθεντικό λογότυπο και app icons
